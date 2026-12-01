/**
 * CSOdisha Studio — Unified Sitewide AI Co-Pilot & Autonomous Ops API (v533)
 * Route:
 *   GET  /api/admin/studio-ai
 *   POST /api/admin/studio-ai
 * Strictly guarded by requireAdmin (clean HTTP 401, never 500) + X-CSO-CSRF: 1 on POST.
 * Uses 100% $0 free-tier providers via studio-ai-router.js (Gemini Free, Groq Free, Mistral Free,
 * OpenRouter :free, Cloudflare Workers AI). Non-destructive companion table `studio_ai_logs`.
 */
import { requireAdmin } from './ai-providers.js';
import {
  getFreeProviderStatuses,
  invokeStudioAi,
  TASK_CHAINS
} from '../../_lib/studio-ai-router.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE_HEADERS });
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

let logsSchemaReady = null;
export async function ensureStudioAiLogsSchema(db) {
  if (!db) return;
  if (!logsSchemaReady) {
    logsSchemaReady = db.prepare(`CREATE TABLE IF NOT EXISTS studio_ai_logs (
      id TEXT PRIMARY KEY,
      hub_slug TEXT NOT NULL,
      action_mode TEXT NOT NULL,
      provider_used TEXT DEFAULT '',
      model_used TEXT DEFAULT '',
      summary TEXT NOT NULL,
      issues_found INTEGER DEFAULT 0,
      applied_count INTEGER DEFAULT 0,
      latency_ms INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    )`).run().catch((e) => { logsSchemaReady = null; throw e; });
  }
  return logsSchemaReady;
}

async function logAiEvent(db, {
  hubSlug = 'overview',
  actionMode = 'monitor_and_predict',
  providerUsed = '',
  modelUsed = '',
  summary = '',
  issuesFound = 0,
  appliedCount = 0,
  latencyMs = 0
}) {
  if (!db) return;
  const id = `sail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  await db.prepare(
    `INSERT INTO studio_ai_logs (id, hub_slug, action_mode, provider_used, model_used, summary, issues_found, applied_count, latency_ms, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    id,
    String(hubSlug || 'overview').slice(0, 60),
    String(actionMode || 'ops').slice(0, 60),
    String(providerUsed || '').slice(0, 80),
    String(modelUsed || '').slice(0, 100),
    String(summary || 'Completed').slice(0, 400),
    Number(issuesFound || 0),
    Number(appliedCount || 0),
    Number(latencyMs || 0),
    nowIso
  ).run().catch(() => {});
}

const HUB_LABELS = {
  overview: 'Overview & Live Monitor',
  analytics: 'Analytics & Search Insights',
  homepage: 'Homepage Studio',
  jobs: 'Jobs',
  'exam-updates': 'Exam Updates',
  careers: 'Careers',
  schemes: 'Schemes & Benefits',
  'study-library': 'Study Library',
  utilities: 'Utilities & Atlas',
  community: 'Community & Inbox',
  about: 'About & Legal',
  'student-lms': 'Student LMS',
  media: 'Media & PDF Vault',
  seo: 'SEO, Redirects & Link Health',
  security: 'Security, Cache & Backups',
  custom: 'Custom Module'
};

function normalizeHubSlug(raw) {
  const s = String(raw || 'overview').trim().toLowerCase();
  if (HUB_LABELS[s]) return s;
  if (s.includes('exam')) return 'exam-updates';
  if (s.includes('job')) return 'jobs';
  if (s.includes('career')) return 'careers';
  if (s.includes('scheme')) return 'schemes';
  if (s.includes('study') || s.includes('guide')) return 'study-library';
  if (s.includes('util')) return 'utilities';
  if (s.includes('comm')) return 'community';
  if (s.includes('about') || s.includes('legal')) return 'about';
  if (s.includes('lms') || s.includes('student') || s.includes('cand')) return 'student-lms';
  if (s.includes('media') || s.includes('file') || s.includes('vault')) return 'media';
  if (s.includes('seo') || s.includes('redirect')) return 'seo';
  if (s.includes('sec') || s.includes('backup') || s.includes('ops')) return 'security';
  if (s.includes('home')) return 'homepage';
  if (s.includes('analyt')) return 'analytics';
  return 'overview';
}

const OFFICIAL_DOMAIN_RE = /^https?:\/\/(?:[^/]+\.)?(?:gov\.in|nic\.in|ac\.in|res\.in|org\.in|odisha\.gov\.in|csodisha\.com)(?:\/|$)/i;

// Live Cross-Studio D1 Health & Anomaly Summary (read-only across Bucket A tables)
async function buildCrossStudioSummary(db) {
  const [
    jobsExp, jobsNoOr,
    examsPast, examsNoOr,
    careersNoOr,
    schemesExp, schemesNoOr,
    guidesNoOr, caCount,
    aboutNoOr,
    lmsCoursesCount, lmsMaterialsCount,
    mediaCount,
    commPending
  ] = await Promise.all([
    safeFirst(db, "SELECT COUNT(*) AS n FROM job_articles WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+2 days')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM job_articles WHERE is_published = 1 AND (title_or IS NULL OR TRIM(title_or) = '')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM exam_updates WHERE status = 'published' AND exam_date IS NOT NULL AND exam_date != '' AND date(exam_date) < date('now')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM exam_updates WHERE status = 'published' AND (title_or IS NULL OR TRIM(title_or) = '')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM careers_articles WHERE status = 'published' AND (title_or IS NULL OR TRIM(title_or) = '')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+2 days')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL AND (title_or IS NULL OR TRIM(title_or) = '')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM informative_guides WHERE status = 'published' AND deleted_at IS NULL AND (title_or IS NULL OR TRIM(title_or) = '')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM cso_current_affairs WHERE status = 'published'"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM about_articles WHERE is_published = 1 AND (title_or IS NULL OR TRIM(title_or) = '')"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM lms_courses WHERE status = 'published'"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM lms_resources WHERE status = 'published'"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM media_files"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM community_posts WHERE status NOT IN ('published', 'approved') AND deleted_at IS NULL")
  ]);

  const expiring48h = Number(jobsExp?.n || 0) + Number(schemesExp?.n || 0);
  const staleExamDates = Number(examsPast?.n || 0);
  const missingOdiaTotal = Number(jobsNoOr?.n || 0) + Number(examsNoOr?.n || 0) + Number(careersNoOr?.n || 0)
    + Number(schemesNoOr?.n || 0) + Number(guidesNoOr?.n || 0) + Number(aboutNoOr?.n || 0);
  const pendingModeration = Number(commPending?.n || 0);

  const anomalyTotal = expiring48h + staleExamDates + missingOdiaTotal + pendingModeration;
  const globalHealthScore = Math.max(45, Math.min(100, 100 - Math.min(25, expiring48h * 4) - Math.min(15, staleExamDates * 3) - Math.min(15, Math.floor(missingOdiaTotal / 2))));

  return {
    globalHealthScore,
    anomalyTotal,
    expiring48h,
    staleExamDates,
    missingOdiaTotal,
    pendingModeration,
    activeCurrentAffairs: Number(caCount?.n || 0),
    lmsPublishedCourses: Number(lmsCoursesCount?.n || 0),
    lmsPublishedResources: Number(lmsMaterialsCount?.n || 0),
    mediaFilesCount: Number(mediaCount?.n || 0),
    byHub: [
      { hub: 'jobs', label: 'Jobs', expiring: Number(jobsExp?.n || 0), missingOdia: Number(jobsNoOr?.n || 0) },
      { hub: 'exam-updates', label: 'Exam Updates', staleDates: Number(examsPast?.n || 0), missingOdia: Number(examsNoOr?.n || 0) },
      { hub: 'careers', label: 'Careers', missingOdia: Number(careersNoOr?.n || 0) },
      { hub: 'schemes', label: 'Schemes & Benefits', expiring: Number(schemesExp?.n || 0), missingOdia: Number(schemesNoOr?.n || 0) },
      { hub: 'study-library', label: 'Study Library', missingOdia: Number(guidesNoOr?.n || 0) },
      { hub: 'community', label: 'Community & Inbox', pending: pendingModeration },
      { hub: 'about', label: 'About & Legal', missingOdia: Number(aboutNoOr?.n || 0) }
    ]
  };
}

// Hub-specific real D1 scanner for monitor_and_predict and batch_audit_hub
async function scanHubRows(db, hubSlug, limit = 25) {
  const mediaKeysRows = await safeAll(db, "SELECT COALESCE(NULLIF(file_key, ''), r2_key) AS k FROM media_files");
  const validMediaKeys = new Set(mediaKeysRows.map((r) => String(r.k || '').trim()).filter(Boolean));

  let rows = [];
  if (hubSlug === 'jobs') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, summary_en, last_date AS deadline, official_url AS url, notification_pdf_url AS pdf_url, is_published AS pub, updated_at FROM job_articles ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'exam-updates') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, summary_en, exam_date AS deadline, official_url AS url, pdf_url, status, updated_at FROM exam_updates WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'careers') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, summary_en, '' AS deadline, '' AS url, '' AS pdf_url, status, updated_at FROM careers_articles ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'schemes') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, summary_en, last_date AS deadline, official_url AS url, guideline_pdf_url AS pdf_url, is_published AS pub, updated_at FROM scheme_articles WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'study-library') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, summary_en, '' AS deadline, '' AS url, pdf_url, status, updated_at FROM informative_guides WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'community') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, body_en AS summary_en, '' AS deadline, '' AS url, attachment_url AS pdf_url, status, updated_at FROM community_posts WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'about') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, summary_en, '' AS deadline, '' AS url, '' AS pdf_url, is_published AS pub, updated_at FROM about_articles ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'student-lms') {
    rows = await safeAll(db, `SELECT id, id AS slug, title AS title_en, title_or, description AS summary_en, '' AS deadline, '' AS url, '' AS pdf_url, status, updated_at FROM lms_courses ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'media') {
    rows = await safeAll(db, `SELECT id, COALESCE(NULLIF(file_key,''), r2_key) AS slug, COALESCE(original_name, original_filename) AS title_en, title_or, mime_type AS summary_en, '' AS deadline, public_url AS url, '' AS pdf_url, 'published' AS status, created_at AS updated_at FROM media_files ORDER BY created_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'seo') {
    rows = await safeAll(db, `SELECT route_path AS id, route_path AS slug, title_en, title_or, meta_description_en AS summary_en, '' AS deadline, canonical_url AS url, '' AS pdf_url, 'published' AS status, updated_at FROM seo_page_overrides ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else if (hubSlug === 'homepage') {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, subtitle_en AS summary_en, '' AS deadline, target_url AS url, '' AS pdf_url, status, updated_at FROM homepage_live_items WHERE deleted_at = '' ORDER BY updated_at DESC LIMIT ?`, [limit]);
  } else {
    rows = await safeAll(db, `SELECT id, slug, title_en, title_or, summary_en, last_date AS deadline, official_url AS url, notification_pdf_url AS pdf_url, is_published AS pub, updated_at FROM job_articles ORDER BY updated_at DESC LIMIT ?`, [Math.min(limit, 15)]);
  }

  const nowMs = Date.now();
  const in48hMs = nowMs + 48 * 3600 * 1000;
  const issues = [];
  let expiring48h = 0;
  let pastDates = 0;
  let missingOdia = 0;
  let brokenFileLinks = 0;
  let nonGovUrls = 0;
  let missingSeo = 0;

  for (const r of rows) {
    const title = String(r.title_en || r.slug || r.id || 'Untitled');
    const rowId = String(r.id || r.slug || '');
    const isPublished = r.pub !== undefined ? Number(r.pub) === 1 : String(r.status || 'published') === 'published';

    if (!String(r.title_or || '').trim()) {
      missingOdia += 1;
      issues.push({ id: rowId, title, severity: 'medium', category: 'odia', message: 'Missing ଓଡ଼ିଆ (Odia) title translation.', suggestedFix: 'Run EN ⇄ ଓଡ଼ିଆ Auto-Translate' });
    }
    if (!String(r.summary_en || '').trim() || String(r.summary_en || '').trim().length < 25) {
      missingSeo += 1;
      issues.push({ id: rowId, title, severity: 'low', category: 'seo', message: 'Short or missing English summary / meta description.', suggestedFix: 'Draft concise bilingual summary' });
    }
    if (r.deadline && isPublished) {
      const dMs = Date.parse(String(r.deadline));
      if (!isNaN(dMs)) {
        if (dMs < nowMs - 86400000) {
          pastDates += 1;
          issues.push({ id: rowId, title, severity: 'high', category: 'stale_date', message: `Published deadline/exam date (${String(r.deadline).slice(0, 10)}) is already in the past.`, suggestedFix: 'Archive or update lifecycle status' });
        } else if (dMs <= in48hMs) {
          expiring48h += 1;
          issues.push({ id: rowId, title, severity: 'high', category: 'expiring_48h', message: `Expires within 48 hours (${String(r.deadline).slice(0, 10)}).`, suggestedFix: 'Feature in Urgent Alert or verify extension' });
        }
      }
    }
    for (const linkField of [r.pdf_url, r.url]) {
      const u = String(linkField || '').trim();
      if (!u) continue;
      if (u.startsWith('/files/')) {
        const key = u.slice('/files/'.length).split('?')[0];
        if (key && !validMediaKeys.has(key)) {
          brokenFileLinks += 1;
          issues.push({ id: rowId, title, severity: 'high', category: 'broken_file', message: `Linked R2 asset /files/${key} not found in D1 media_files.`, suggestedFix: 'Run R2 ⇄ D1 Reconciler or re-upload PDF' });
        }
      } else if (/^https?:\/\//i.test(u) && !OFFICIAL_DOMAIN_RE.test(u) && ['jobs', 'exam-updates', 'schemes'].includes(hubSlug)) {
        nonGovUrls += 1;
        issues.push({ id: rowId, title, severity: 'medium', category: 'unverified_url', message: `External URL (${u.slice(0, 60)}) is not an official .gov.in / .nic.in domain.`, suggestedFix: 'Verify against primary official portal' });
      }
    }
  }

  const totalScanned = rows.length;
  const penalty = Math.min(55, (pastDates * 8) + (brokenFileLinks * 10) + (expiring48h * 4) + (nonGovUrls * 5) + Math.round((missingOdia / Math.max(1, totalScanned)) * 20) + Math.round((missingSeo / Math.max(1, totalScanned)) * 10));
  const healthScore = Math.max(35, Math.min(100, 100 - penalty));

  return {
    totalScanned,
    healthScore,
    metrics: { totalScanned, expiring48h, pastDates, missingOdia, brokenFileLinks, nonGovUrls, missingSeo },
    issues: issues.slice(0, 40)
  };
}

// Deterministic rule-based field checks (always runs + merges with AI diffs)
function runDeterministicFieldChecks(record = {}) {
  const diffs = [];
  const corrected = { ...record };

  for (const [key, rawVal] of Object.entries(record)) {
    if (typeof rawVal !== 'string') continue;
    const val = rawVal;
    const trimmed = val.trim();
    if (!trimmed) continue;

    // 1. Odia Unicode NFC normalization
    if (/[\u0B00-\u0B7F]/.test(val)) {
      const nfc = val.normalize('NFC');
      if (nfc !== val) {
        corrected[key] = nfc;
        diffs.push({ field: key, label: key, before: val, after: nfc, reason: 'Normalized Odia Unicode to canonical NFC form for consistent font rendering.', severity: 'medium' });
        continue;
      }
    }

    // 2. Slug normalization
    if (/slug/i.test(key)) {
      const cleanSlug = trimmed.toLowerCase().replace(/[^a-z0-9/-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
      if (cleanSlug && cleanSlug !== val) {
        corrected[key] = cleanSlug;
        diffs.push({ field: key, label: key, before: val, after: cleanSlug, reason: 'Standardized URL slug to lowercase kebab-case without invalid characters.', severity: 'high' });
      }
    }

    // 3. Upgrade insecure http:// on .gov.in / .nic.in URLs to https://
    if (/(?:url|link|href|canonical)/i.test(key) && /^http:\/\/[^/]+\.(?:gov\.in|nic\.in|ac\.in|csodisha\.com)/i.test(trimmed)) {
      const httpsUrl = trimmed.replace(/^http:\/\//i, 'https://');
      corrected[key] = httpsUrl;
      diffs.push({ field: key, label: key, before: val, after: httpsUrl, reason: 'Upgraded official portal link from insecure HTTP to HTTPS.', severity: 'high' });
    }

    // 4. Clean excessive whitespace in titles/summaries
    if (/(?:title|summary|meta_description|subtitle)/i.test(key) && /\s{2,}/.test(trimmed)) {
      const collapsed = trimmed.replace(/\s{2,}/g, ' ');
      if (collapsed !== val) {
        corrected[key] = collapsed;
        diffs.push({ field: key, label: key, before: val, after: collapsed, reason: 'Removed duplicate spaces and leading/trailing whitespace.', severity: 'low' });
      }
    }
  }

  return { corrected, diffs };
}

export async function handleAdminStudioAiApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureStudioAiLogsSchema(env.DB);
  const nowIso = new Date().toISOString();

  // ---------- GET /api/admin/studio-ai ----------
  if (request.method === 'GET') {
    const [providers, logs, summary] = await Promise.all([
      Promise.resolve(getFreeProviderStatuses(env)),
      safeAll(env.DB, 'SELECT * FROM studio_ai_logs ORDER BY created_at DESC LIMIT 60'),
      buildCrossStudioSummary(env.DB)
    ]);

    const activeProvidersCount = providers.filter((p) => p.configured).length;
    return json({
      ok: true,
      syncedAt: nowIso,
      costTier: '$0 Permanent Free-Tier Only',
      activeProvidersCount,
      totalProvidersCount: providers.length,
      providers,
      taskChains: TASK_CHAINS,
      summary,
      logs
    });
  }

  // ---------- POST /api/admin/studio-ai ----------
  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    const body = await request.json().catch(() => null);
    const mode = String((body && (body.mode || body.action)) || '').trim();
    if (!body || !mode) return json({ ok: false, error: 'Missing mode' }, 400);
    const hubSlug = normalizeHubSlug(body.hubSlug || body.hub);
    const hubLabel = HUB_LABELS[hubSlug] || hubSlug;

    // 1. MONITOR & PREDICT
    if (mode === 'monitor_and_predict') {
      const t0 = Date.now();
      const scan = await scanHubRows(env.DB, hubSlug, 25);
      const aiRes = await invokeStudioAi(env, {
        task: 'monitor_and_predict',
        structuredJson: true,
        maxTokens: 900,
        systemPrompt: 'You are the CSOdisha Studio Autonomous Ops AI. Return STRICT JSON only: {"predictions":[{"title":"","urgency":"high|medium|low","action":""}],"executiveSummary":""}. Keep predictions specific to Odisha government jobs, exams, schemes, study materials, and bilingual EN/Odia quality.',
        userPrompt: JSON.stringify({
          hub: hubLabel,
          healthScore: scan.healthScore,
          metrics: scan.metrics,
          topIssues: scan.issues.slice(0, 10)
        })
      });

      const defaultPredictions = [];
      if (scan.metrics.expiring48h > 0) defaultPredictions.push({ title: `${scan.metrics.expiring48h} deadline(s) closing within 48 hours`, urgency: 'high', action: 'Pin to Urgent Alert or verify official date extension.' });
      if (scan.metrics.pastDates > 0) defaultPredictions.push({ title: `${scan.metrics.pastDates} published record(s) have past dates`, urgency: 'high', action: 'Archive expired notices or transition stage to Result/Answer Key.' });
      if (scan.metrics.missingOdia > 0) defaultPredictions.push({ title: `${scan.metrics.missingOdia} item(s) missing ଓଡ଼ିଆ title parity`, urgency: 'medium', action: 'Run EN ⇄ ଓଡ଼ିଆ Auto-Translator on flagged drafts.' });
      if (scan.metrics.brokenFileLinks > 0) defaultPredictions.push({ title: `${scan.metrics.brokenFileLinks} broken /files/:key reference(s)`, urgency: 'high', action: 'Open Media & PDF Vault and run Reconcile R2 ⇄ D1.' });
      if (!defaultPredictions.length) defaultPredictions.push({ title: `${hubLabel} is healthy with zero critical anomalies`, urgency: 'low', action: 'Continue periodic monitoring and bilingual publishing.' });

      const predictions = (aiRes.ok && Array.isArray(aiRes.parsed?.predictions) && aiRes.parsed.predictions.length)
        ? aiRes.parsed.predictions.slice(0, 6)
        : defaultPredictions;
      const executiveSummary = (aiRes.ok && aiRes.parsed?.executiveSummary)
        ? String(aiRes.parsed.executiveSummary)
        : `Scanned ${scan.totalScanned} live D1 items in ${hubLabel} (Health ${scan.healthScore}/100, ${scan.issues.length} findings).`;

      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary: executiveSummary,
        issuesFound: scan.issues.length,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        hubSlug,
        hubLabel,
        healthScore: scan.healthScore,
        metrics: scan.metrics,
        executiveSummary,
        predictions,
        issues: scan.issues,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

const BRACKET_PLACEHOLDER_RE = /^\s*\[.*(add|insert|enter|todo|placeholder|write|fill|missing).*\]\s*$/i;

function normalizeHumanFieldKey(rawField, record = {}) {
  const s = String(rawField || '').trim();
  if (!s) return '';
  if (Object.prototype.hasOwnProperty.call(record, s)) return s;
  const low = s.toLowerCase().replace(/\(en\)|\(english\)/g, ' english ').replace(/\(or\)|\(odia\)|\(ଓଡ଼ିଆ\)|ଓଡ଼ିଆ/g, ' odia ').replace(/[^a-z0-9]+/g, ' ').trim();
  const isOr = /\b(odia|or|od)\b/.test(low) || /_or$/.test(s.toLowerCase());
  const keys = Object.keys(record || {});
  const pickPresent = (candidates, fallback) => candidates.find((k) => keys.includes(k)) || fallback;

  if (/\b(subtitle|summary|excerpt|description|meta desc)\b/.test(low)) {
    return isOr
      ? pickPresent(['subtitle_or', 'summary_or', 'description_or', 'excerpt_or', 'summary_odia', 'subtitle_odia'], 'summary_or')
      : pickPresent(['subtitle_en', 'summary_en', 'description_en', 'excerpt_en', 'subtitle', 'summary'], 'summary_en');
  }
  if (/\b(title|headline|name)\b/.test(low)) {
    return isOr
      ? pickPresent(['title_or', 'headline_or', 'name_or', 'title_odia'], 'title_or')
      : pickPresent(['title_en', 'headline_en', 'name_en', 'title'], 'title_en');
  }
  if (/\b(content|body|article|notes|details)\b/.test(low)) {
    return isOr
      ? pickPresent(['content_or', 'body_or', 'notes_or', 'article_or', 'details_or'], 'content_or')
      : pickPresent(['content_en', 'body_en', 'notes_en', 'article_en', 'details_en', 'content', 'body'], 'content_en');
  }
  if (/\b(tag|keyword)\b/.test(low)) return pickPresent(['tags', 'tags_csv', 'keywords', 'tags_en'], 'tags');
  if (/\b(slug|permalink)\b/.test(low)) return pickPresent(['slug', 'url_slug'], 'slug');
  if (/\b(url|link)\b/.test(low)) return pickPresent(['target_url', 'official_url', 'apply_url', 'link_url'], 'official_url');
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function buildRealFallbackCopy(canonicalField, record = {}, hubLabel = 'CSOdisha') {
  const titleEn = String(record.title_en || record.title || record.headline_en || record.name_en || record.name || '').trim();
  const titleOr = String(record.title_or || record.headline_or || record.name_or || '').trim();
  const url = String(record.target_url || record.official_url || record.link_url || '').trim();
  const bodySnippet = String(record.content_en || record.body_en || record.description_en || '').replace(/[#*_`>\[\]]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  const isOr = /(_or|_odia)$/.test(canonicalField);
  const baseTitle = titleEn || (url ? url.split('/').filter(Boolean).pop().replace(/[-_]+/g, ' ') : hubLabel);

  if (!baseTitle) return '';
  if (canonicalField.indexOf('title') >= 0) {
    return isOr ? (titleOr || `${baseTitle} — ଓଡ଼ିଶା ପୋର୍ଟାଲ୍`) : baseTitle;
  }
  if (canonicalField.indexOf('summary') >= 0 || canonicalField.indexOf('subtitle') >= 0 || canonicalField.indexOf('description') >= 0 || canonicalField.indexOf('excerpt') >= 0) {
    if (isOr) {
      return `${titleOr || baseTitle} ସମ୍ପର୍କିତ ଯାଞ୍ଚ ହୋଇଥିବା ସୂଚନା, ତାରିଖ ଓ ସରକାରୀ ଲିଙ୍କ୍।`.normalize('NFC');
    }
    return bodySnippet && bodySnippet.length >= 20
      ? bodySnippet
      : `Verified ${baseTitle} details, official links & updates on CSOdisha.`;
  }
  if (canonicalField.indexOf('content') >= 0 || canonicalField.indexOf('body') >= 0) {
    if (isOr) {
      return `${titleOr || baseTitle} ବିଷୟରେ ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ଓ ସରକାରୀ ବିଜ୍ଞପ୍ତି ଏଠାରେ ଉପଲବ୍ଧ।`.normalize('NFC');
    }
    return `Complete verified guide for ${baseTitle} on Common Sense Odisha. Always verify official dates on the linked government portal.`;
  }
  return '';
}

    // 2. DETECT & AUTO-CORRECT (Field-level Before -> After diffs)
    if (mode === 'detect_and_autocorrect') {
      const record = (body.record && typeof body.record === 'object') ? body.record : {};
      const t0 = Date.now();
      const det = runDeterministicFieldChecks(record);

      const aiRes = await invokeStudioAi(env, {
        task: 'detect_and_autocorrect',
        structuredJson: true,
        maxTokens: 1400,
        systemPrompt: [
          'You are the CSOdisha Studio Editor QA & Auto-Correct AI. Inspect the JSON record for spelling, clarity, missing Odia title/summary, invalid dates, non-kebab slugs, missing official .gov.in caveat, or PII exposure.',
          'Return STRICT JSON only: {"diffs":[{"field":"","label":"","before":"","after":"","reason":"","severity":"high|medium|low"}],"warnings":[""]}.',
          'CRITICAL RULES:',
          '1. For every diff, "field" MUST be an exact canonical snake_case key from the input record (such as title_en, title_or, summary_en, summary_or, subtitle_en, subtitle_or, content_en, content_or, body_en, body_or, slug, official_url, target_url). NEVER output human-readable labels like "English Summary" or "Odia Summary" in "field".',
          '2. STRICTLY FORBID bracketed placeholders like "[Add English summary here]", "[Add Odia summary here]", "[Insert ...]", or "[TODO]". ALWAYS write real, ready-to-publish concise English or Odia (ଓଡ଼ିଆ) text derived from the record title, URL, zone, or body.',
          '3. Only include fields that genuinely need improvement. Preserve Odisha acronyms (OPSC, OSSC, OSSSC, OAVS, SAMS, BSE, CHSE).'
        ].join(' '),
        userPrompt: JSON.stringify({ hub: hubLabel, availableKeys: Object.keys(det.corrected), record: det.corrected })
      });

      const mergedDiffs = [...det.diffs];
      const correctedRecord = { ...det.corrected };
      const seenFields = new Set(mergedDiffs.map((d) => d.field));

      if (aiRes.ok && Array.isArray(aiRes.parsed?.diffs)) {
        for (const d of aiRes.parsed.diffs) {
          const rawField = String(d?.field || d?.label || '').trim();
          const field = normalizeHumanFieldKey(rawField, record);
          let after = d?.after !== undefined && d?.after !== null ? String(d.after).trim() : '';
          if (!field || !after) continue;
          if (BRACKET_PLACEHOLDER_RE.test(after)) {
            after = buildRealFallbackCopy(field, record, hubLabel);
            if (!after) continue;
          }
          const before = String(record[field] ?? d?.before ?? '');
          if (before === after || seenFields.has(field)) continue;
          seenFields.add(field);
          correctedRecord[field] = /[\u0B00-\u0B7F]/.test(after) ? after.normalize('NFC') : after;
          mergedDiffs.push({
            field,
            label: String(d.label || field),
            before,
            after: correctedRecord[field],
            reason: String(d.reason || 'AI quality & clarity improvement'),
            severity: ['high', 'medium', 'low'].includes(String(d.severity)) ? String(d.severity) : 'medium'
          });
        }
      }

      const warnings = (aiRes.ok && Array.isArray(aiRes.parsed?.warnings)) ? aiRes.parsed.warnings.map(String).slice(0, 8) : [];
      const latencyMs = Math.max(1, Date.now() - t0);

      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary: `Inspected ${Object.keys(record).length} field(s) in ${hubLabel}: ${mergedDiffs.length} auto-correction diff(s) ready.`,
        issuesFound: mergedDiffs.length + warnings.length,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        hubSlug,
        hubLabel,
        correctedRecord,
        diffs: mergedDiffs,
        warnings,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

    // 3. TRANSLATE BILINGUAL (EN <-> ଓଡ଼ିଆ via Gemini Free primary)
    if (mode === 'translate_bilingual') {
      const direction = body.direction === 'or_to_en' ? 'or_to_en' : 'en_to_or';
      const fields = (body.fields && typeof body.fields === 'object') ? body.fields : {};
      const freeText = String(body.text || '').trim();
      const t0 = Date.now();

      const inputPayload = Object.keys(fields).length ? fields : { text: freeText };
      const targetLang = direction === 'en_to_or' ? 'Odia (ଓଡ଼ିଆ, natural formal Odisha portal register, UTF-8 NFC)' : 'clear concise English';
      const aiRes = await invokeStudioAi(env, {
        task: 'translate_bilingual',
        structuredJson: true,
        maxTokens: 1600,
        systemPrompt: `You are an expert bilingual English <-> Odia translator for Common Sense Odisha (csodisha.com). Translate every input value into ${targetLang}. Keep official Odisha acronyms (OSSC, OSSSC, OPSC, OAVS, SAMS, BSE, CHSE, OTET, OSSTET, ORSP, DBT, NPCI, OTR, PDF, URL) accurate and consistent. Return STRICT JSON only: {"translated":{...same keys...},"notes":""}.`,
        userPrompt: JSON.stringify({ hub: hubLabel, direction, fields: inputPayload })
      });

      const rawTranslated = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed.translated === 'object')
        ? aiRes.parsed.translated
        : {};
      const translated = {};
      for (const [k, v] of Object.entries(rawTranslated)) {
        translated[k] = String(v || '').normalize('NFC');
      }

      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary: `Translated ${Object.keys(translated).length} field(s) (${direction}) for ${hubLabel}.`,
        appliedCount: Object.keys(translated).length,
        latencyMs
      });

      return json({
        ok: aiRes.ok,
        error: aiRes.ok ? undefined : 'All configured free AI translation providers failed or are rate-limited. Retry shortly.',
        mode,
        direction,
        hubSlug,
        translated,
        notes: String(aiRes.parsed?.notes || ''),
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      }, aiRes.ok ? 200 : 502);
    }

    // 4. SUGGEST & DRAFT (Context-aware bilingual draft generator)
    if (mode === 'suggest_and_draft') {
      const prompt = String(body.prompt || body.circularText || '').trim().slice(0, 6000);
      const draftKind = String(body.draftKind || 'auto').trim();
      const t0 = Date.now();

      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 1800,
        systemPrompt: 'You are the CSOdisha Studio Editorial Co-Pilot. Generate structured bilingual (English + ଓଡ଼ିଆ) drafts tailored to the requested CSOdisha Studio hub (Jobs, Exam Updates, Schemes, Study Library, Student LMS 5-MCQ Quiz, Community Reply, SEO Meta/301 Redirect, or Institutional Charter). Return STRICT JSON only: {"title_en":"","title_or":"","summary_en":"","summary_or":"","body_en":"","body_or":"","slug":"","highlights":[],"mcqs":[],"suggestions":[""]}. Keep Odisha acronyms accurate and Odia Unicode in NFC.',
        userPrompt: JSON.stringify({
          hub: hubLabel,
          hubSlug,
          draftKind,
          input: prompt || `Create a high-impact 2026 Odisha ${hubLabel} draft ready for publication.`,
          existingRecord: body.record || null
        })
      });

      const draft = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {
        title_en: '',
        title_or: '',
        summary_en: '',
        summary_or: '',
        body_en: '',
        body_or: '',
        suggestions: ['Provide circular text or topic details and retry when free providers respond.']
      };
      for (const k of ['title_or', 'summary_or', 'body_or']) {
        if (typeof draft[k] === 'string') draft[k] = draft[k].normalize('NFC');
      }

      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary: `Generated bilingual ${hubLabel} draft (${draftKind}): "${String(draft.title_en || 'Draft').slice(0, 80)}".`,
        latencyMs
      });

      return json({
        ok: aiRes.ok,
        error: aiRes.ok ? undefined : 'Free AI drafting providers are currently unavailable. Please retry in a moment.',
        mode,
        hubSlug,
        hubLabel,
        draft,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      }, aiRes.ok ? 200 : 502);
    }

    // 5. DIAGNOSE ERROR (Root-cause + executable 1-click solution payload)
    if (mode === 'diagnose_error') {
      const errorMessage = String(body.errorMessage || '').trim().slice(0, 2000);
      const brokenUrl = String(body.brokenUrl || '').trim().slice(0, 500);
      const t0 = Date.now();

      const aiRes = await invokeStudioAi(env, {
        task: 'diagnose_error',
        structuredJson: true,
        maxTokens: 1100,
        systemPrompt: 'You are the CSOdisha Cloudflare Workers + D1 + R2 + Strict-CSP Diagnostics Engineer. Diagnose the given error, 404 path, or validation failure and return STRICT JSON only: {"rootCause":"","severity":"high|medium|low","steps":[""],"recommendedAction":{"type":"redirect|cache_purge|reconcile_r2|edit_field|manual","label":"","payload":{}}}.',
        userPrompt: JSON.stringify({ hub: hubLabel, hubSlug, errorMessage, brokenUrl, logContext: body.logContext || '' })
      });

      const diagnosis = (aiRes.ok && aiRes.parsed) ? aiRes.parsed : {
        rootCause: brokenUrl
          ? `Route or asset "${brokenUrl}" returned an error or is missing a redirect/R2 mapping.`
          : (errorMessage || 'Inspect Worker response headers, CSRF header (X-CSO-CSRF: 1), and D1/R2 bindings.'),
        severity: 'medium',
        steps: [
          'Verify the target path exists in D1 or R2 CSO_FILES.',
          'For 404 public URLs, add a 301 redirect in SEO, Redirects & Link Health Studio.',
          'Purge affected hub edge caches in Security, Cache & Backups Studio.'
        ],
        recommendedAction: brokenUrl
          ? { type: 'redirect', label: 'Create 301 Redirect in SEO Studio', payload: { source_path: brokenUrl, status_code: 301 } }
          : { type: 'cache_purge', label: 'Purge Hub Edge Cache', payload: { scope: hubSlug } }
      };

      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary: `Diagnosed error in ${hubLabel}: ${String(diagnosis.rootCause || '').slice(0, 120)}`,
        issuesFound: 1,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        hubSlug,
        diagnosis,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

    // 6. BATCH AUDIT HUB (Up to 25 items -> prioritized fix queue)
    if (mode === 'batch_audit_hub') {
      const t0 = Date.now();
      const scan = await scanHubRows(env.DB, hubSlug, 25);
      const aiRes = await invokeStudioAi(env, {
        task: 'batch_audit_hub',
        structuredJson: true,
        maxTokens: 1200,
        systemPrompt: 'You are the CSOdisha Batch Quality Auditor. Prioritize the hub audit issues into an actionable top fix queue. Return STRICT JSON only: {"summary":"","prioritizedQueue":[{"id":"","title":"","severity":"high|medium|low","issue":"","suggestedFix":""}]}.',
        userPrompt: JSON.stringify({ hub: hubLabel, metrics: scan.metrics, issues: scan.issues.slice(0, 25) })
      });

      const queue = (aiRes.ok && Array.isArray(aiRes.parsed?.prioritizedQueue) && aiRes.parsed.prioritizedQueue.length)
        ? aiRes.parsed.prioritizedQueue.slice(0, 25)
        : scan.issues.map((i) => ({ id: i.id, title: i.title, severity: i.severity, issue: i.message, suggestedFix: i.suggestedFix }));
      const summary = (aiRes.ok && aiRes.parsed?.summary)
        ? String(aiRes.parsed.summary)
        : `Batch audited ${scan.totalScanned} item(s) in ${hubLabel}: ${queue.length} prioritized fix(es) identified.`;

      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary,
        issuesFound: queue.length,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        hubSlug,
        hubLabel,
        totalScanned: scan.totalScanned,
        healthScore: scan.healthScore,
        metrics: scan.metrics,
        summary,
        queue,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

    // 7. PARSE & STRUCTURE (Messy WhatsApp/Telegram Cloud Link-Dump Parser -> structured items)
    if (mode === 'parse_and_structure') {
      const rawText = String(body.text || body.rawDump || '').trim().slice(0, 8000);
      if (!rawText) return json({ ok: false, error: 'Paste text or cloud links to parse.' }, 400);
      const t0 = Date.now();
      const urlMatches = rawText.match(/https?:\/\/[^\s"'<>]+/gi) || [];

      const aiRes = await invokeStudioAi(env, {
        task: 'parse_and_structure',
        structuredJson: true,
        maxTokens: 1600,
        systemPrompt: 'You extract cloud folder & file links (Google Drive, MEGA preserving #key fragments, Dropbox, OneDrive, Oracle Object Storage, Archive.org, GitHub) from messy WhatsApp/Telegram messages. Return STRICT JSON only: {"items":[{"target_url":"","title_en":"","title_or":"","folder_slug":"Study PDFs","exam_track":"","archive_password":"","mirror_url":""}]}. NEVER alter URLs or strip MEGA # fragments.',
        userPrompt: rawText
      });

      let items = (aiRes.ok && Array.isArray(aiRes.parsed?.items)) ? aiRes.parsed.items : [];
      if (!items.length && urlMatches.length) {
        items = [...new Set(urlMatches)].slice(0, 40).map((u, idx) => ({
          target_url: u,
          title_en: `Imported Cloud Resource ${idx + 1}`,
          title_or: '',
          folder_slug: 'Study PDFs',
          exam_track: '',
          archive_password: '',
          mirror_url: ''
        }));
      }

      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary: `Parsed ${items.length} structured cloud link(s) from pasted text.`,
        appliedCount: items.length,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        hubSlug,
        items,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

    // 8. AUTOFILL FROM SOURCE (v536: Circular / Rough Notes / Topic Prompt -> Complete Bilingual Record)
    if (mode === 'autofill_from_source') {
      const sourceText = String(body.sourceText || body.text || body.prompt || '').trim().slice(0, 9000);
      if (!sourceText) return json({ ok: false, error: 'Provide source circular text, notes, or a topic prompt.' }, 400);
      const t0 = Date.now();
      const aiRes = await invokeStudioAi(env, {
        task: 'parse_and_structure',
        structuredJson: true,
        maxTokens: 2000,
        systemPrompt: 'You are the CSOdisha Bilingual Editorial Auto-Fill Engine for Odisha & India public exams, jobs, schemes, and study notes. Convert the input text/prompt into a complete, strictly accurate bilingual record (English + natural Unicode NFC Odia ଓଡ଼ିଆ). Never invent fake .gov.in URLs. Return STRICT JSON only: {"title_en":"","title_or":"","slug":"","category_slug":"odisha-history-culture","subcategory_slug":"","summary_en":"","summary_or":"","content_en":"","content_or":"","tags":[],"dates":"","eligibility":"","official_links":[]}.',
        userPrompt: JSON.stringify({ hub: hubSlug, hubLabel, sourceText })
      });
      const p = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const fallbackTitle = sourceText.split(/\r?\n/)[0].replace(/^#+\s*/, '').trim().slice(0, 110) || 'Odisha Exam Study Guide 2026';
      const fallbackSlug = fallbackTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
      const result = {
        title_en: String(p.title_en || fallbackTitle).trim(),
        title_or: String(p.title_or || '').trim().normalize('NFC'),
        slug: String(p.slug || fallbackSlug).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''),
        category_slug: String(p.category_slug || '').trim(),
        subcategory_slug: String(p.subcategory_slug || '').trim(),
        summary_en: String(p.summary_en || sourceText.slice(0, 220)).trim(),
        summary_or: String(p.summary_or || '').trim().normalize('NFC'),
        content_en: String(p.content_en || `## Overview\n${sourceText}`).trim(),
        content_or: String(p.content_or || '').trim().normalize('NFC'),
        tags: Array.isArray(p.tags) ? p.tags.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 12) : [],
        dates: String(p.dates || '').trim(),
        eligibility: String(p.eligibility || '').trim(),
        official_links: Array.isArray(p.official_links) ? p.official_links.map(String).filter((u) => /^https?:\/\//i.test(u)).slice(0, 5) : []
      };
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, { hubSlug, actionMode: mode, providerUsed: aiRes.providerLabel, modelUsed: aiRes.model, summary: `Autofilled bilingual draft "${result.title_en.slice(0, 70)}"`, appliedCount: 1, latencyMs });
      return json({ ok: true, mode, hubSlug, result, aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers } });
    }

    // 9. SUGGEST TITLES (v536: 5 SEO-friendly Bilingual Title Pairs)
    if (mode === 'suggest_titles') {
      const topic = String(body.topic || body.title_en || body.text || '').trim().slice(0, 1200);
      if (!topic) return json({ ok: false, error: 'Provide a topic or working title first.' }, 400);
      const t0 = Date.now();
      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 1200,
        systemPrompt: 'Generate exactly 5 high-CTR, SEO-friendly, non-clickbait bilingual titles (English + Unicode NFC Odia ଓଡ଼ିଆ) for Common Sense Odisha (Odisha/India exams, jobs, schemes, study notes). Return STRICT JSON only: {"titles":[{"title_en":"","title_or":"","slug":"","angle":""}]}.',
        userPrompt: JSON.stringify({ hub: hubSlug, hubLabel, topic })
      });
      let titles = (aiRes.ok && Array.isArray(aiRes.parsed?.titles)) ? aiRes.parsed.titles : [];
      if (!titles.length) {
        const cleanSlug = topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72);
        titles = [
          { title_en: `${topic} — Complete 2026 Odisha Exam Notes`, title_or: `${topic} — ସମ୍ପୂର୍ଣ୍ଣ ୨୦୨୬ ଓଡ଼ିଶା ପରୀକ୍ଷା ନୋଟ୍ସ`, slug: `${cleanSlug}-notes-2026`, angle: 'Comprehensive Guide' },
          { title_en: `${topic}: Key Facts, Timeline & Important Questions`, title_or: `${topic}: ମୁଖ୍ୟ ତଥ୍ୟ ଓ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ପ୍ରଶ୍ନ`, slug: `${cleanSlug}-key-facts`, angle: 'Quick Revision' },
          { title_en: `${topic} Explained for OPSC, OSSC & OSSSC Aspirants`, title_or: `OPSC, OSSC ଓ OSSSC ପାଇଁ ${topic} ବିଶ୍ଳେଷଣ`, slug: `${cleanSlug}-opsc-ossc`, angle: 'Exam Focused' },
          { title_en: `${topic} — High-Yield Short Notes & Practice MCQs`, title_or: `${topic} — ସଂକ୍ଷିପ୍ତ ନୋଟ୍ସ ଓ ଅଭ୍ୟାସ ପ୍ରଶ୍ନ`, slug: `${cleanSlug}-short-notes-mcqs`, angle: 'High-Yield MCQs' },
          { title_en: `Master ${topic}: Syllabus Breakdown & Previous Year Trends`, title_or: `${topic}: ସିଲାବସ୍ ଓ ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ ଧାରା`, slug: `${cleanSlug}-syllabus-pyq`, angle: 'Syllabus & PYQ' }
        ];
      }
      titles = titles.slice(0, 5).map((t) => ({
        title_en: String(t.title_en || '').trim(),
        title_or: String(t.title_or || '').trim().normalize('NFC'),
        slug: String(t.slug || t.title_en || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80),
        angle: String(t.angle || 'SEO Bilingual').trim()
      })).filter((t) => t.title_en);
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, { hubSlug, actionMode: mode, providerUsed: aiRes.providerLabel, modelUsed: aiRes.model, summary: `Suggested ${titles.length} bilingual SEO titles`, appliedCount: titles.length, latencyMs });
      return json({ ok: true, mode, hubSlug, titles, aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers } });
    }

    // 10. EXTENSIVE WRITE (v536: Expand Title/Outline -> Structured Bilingual Study Note/Article)
    if (mode === 'extensive_write') {
      const titleEn = String(body.title_en || body.topic || '').trim().slice(0, 240);
      const outline = String(body.outline || body.content_en || body.text || '').trim().slice(0, 4000);
      const writeMode = body.writeMode === 'append' ? 'append' : 'replace';
      if (!titleEn && !outline) return json({ ok: false, error: 'Enter a title or brief outline before using Extensive Write.' }, 400);
      const t0 = Date.now();
      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 2400,
        systemPrompt: 'You are an expert Odisha civil services & competitive exam educator writing for csodisha.com. Expand the provided title/outline into a rich, structured bilingual article/study note using Markdown headings (## and ###), bullet takeaways, high-yield key facts, and Odisha exam relevance (OPSC, OSSC, OSSSC, OTET/OSSTET). Return STRICT JSON only: {"content_en":"","content_or":""}. Use clean Unicode NFC for Odia.',
        userPrompt: JSON.stringify({ hub: hubSlug, hubLabel, title_en: titleEn, outline, writeMode })
      });
      const p = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const contentEn = String(p.content_en || `## ${titleEn || 'Study Overview'}\n\n${outline}\n\n### Key Takeaways\n- Verified Odisha exam-oriented facts and chronology.\n- High-yield points for OPSC, OSSC, and OSSSC revisions.`).trim();
      const contentOr = String(p.content_or || '').trim().normalize('NFC');
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, { hubSlug, actionMode: mode, providerUsed: aiRes.providerLabel, modelUsed: aiRes.model, summary: `Extensive Write (${writeMode}) generated ${contentEn.length} chars EN + ${contentOr.length} chars OR`, appliedCount: 1, latencyMs });
      return json({ ok: true, mode, hubSlug, writeMode, content_en: contentEn, content_or: contentOr, aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers } });
    }

    // 11. SUMMARIZE CONTENT (v536: Bilingual Summaries + 3-5 Takeaways + Meta Description <= 160 chars)
    if (mode === 'summarize_content') {
      const content = String(body.content_en || body.text || '').trim().slice(0, 8000);
      const titleEn = String(body.title_en || '').trim().slice(0, 240);
      if (!content && !titleEn) return json({ ok: false, error: 'Write or paste article content to summarize.' }, 400);
      const t0 = Date.now();
      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 1200,
        systemPrompt: 'Summarize the content for Common Sense Odisha into bilingual EN + Unicode NFC Odia summaries, 3 to 5 crisp bullet takeaways, and an SEO meta description strictly <= 160 characters. Return STRICT JSON only: {"summary_en":"","summary_or":"","takeaways":[""],"meta_description":""}.',
        userPrompt: JSON.stringify({ title_en: titleEn, content })
      });
      const p = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const summaryEn = String(p.summary_en || content.replace(/[#*_`]+/g, '').slice(0, 220)).trim();
      const summaryOr = String(p.summary_or || '').trim().normalize('NFC');
      const takeaways = Array.isArray(p.takeaways) ? p.takeaways.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 5) : [];
      const metaDescription = String(p.meta_description || summaryEn).trim().slice(0, 160);
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, { hubSlug, actionMode: mode, providerUsed: aiRes.providerLabel, modelUsed: aiRes.model, summary: `Generated bilingual summary & ${metaDescription.length}-char SEO meta`, appliedCount: 1, latencyMs });
      return json({ ok: true, mode, hubSlug, summary_en: summaryEn, summary_or: summaryOr, takeaways, meta_description: metaDescription, aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers } });
    }

    // 12. MAKE TAGS (v536: 8-12 Clean Topic Tags + Odisha Exam-Track Tags + Bilingual SEO Keywords)
    if (mode === 'make_tags') {
      const titleEn = String(body.title_en || '').trim().slice(0, 240);
      const content = String(body.content_en || body.summary_en || body.text || '').trim().slice(0, 4000);
      if (!titleEn && !content) return json({ ok: false, error: 'Provide a title or body text to generate tags.' }, 400);
      const t0 = Date.now();
      const aiRes = await invokeStudioAi(env, {
        task: 'parse_and_structure',
        structuredJson: true,
        maxTokens: 900,
        systemPrompt: 'Generate 8 to 12 clean topic tags, relevant Odisha exam-track tags (e.g., OPSC, OSSC, OSSSC, OAVS, Odisha GK, OTET), and bilingual Odia SEO keywords. Return STRICT JSON only: {"tags_array":[""],"exam_tracks":[""],"seo_keywords_or":[""]}.',
        userPrompt: JSON.stringify({ hub: hubSlug, title_en: titleEn, content })
      });
      const p = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const tagsArray = Array.isArray(p.tags_array) && p.tags_array.length
        ? [...new Set(p.tags_array.map((x) => String(x || '').trim()).filter(Boolean))].slice(0, 12)
        : ['Odisha GK', 'OPSC', 'OSSC', 'OSSSC', 'Odisha Exam Notes', '2026 Preparation', titleEn.split(/\s+/).slice(0, 3).join(' ')].filter(Boolean);
      const examTracks = Array.isArray(p.exam_tracks) ? p.exam_tracks.map(String).filter(Boolean).slice(0, 6) : ['OPSC', 'OSSC', 'OSSSC'];
      const seoKeywordsOr = Array.isArray(p.seo_keywords_or) ? p.seo_keywords_or.map((x) => String(x || '').normalize('NFC')).filter(Boolean).slice(0, 8) : [];
      const tagsCsv = tagsArray.join(', ');
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, { hubSlug, actionMode: mode, providerUsed: aiRes.providerLabel, modelUsed: aiRes.model, summary: `Generated ${tagsArray.length} tags + exam tracks`, appliedCount: tagsArray.length, latencyMs });
      return json({ ok: true, mode, hubSlug, tags_csv: tagsCsv, tags_array: tagsArray, exam_tracks: examTracks, seo_keywords_or: seoKeywordsOr, aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers } });
    }

    // 13. GENERATE NOTE DRILLS (v536: 5 Bilingual MCQs + 6-8 Bilingual Key-Fact Flashcards)
    if (mode === 'generate_note_drills') {
      const titleEn = String(body.title_en || '').trim().slice(0, 240);
      const content = String(body.content_en || body.body_en || body.text || '').trim().slice(0, 7000);
      if (!titleEn && !content) return json({ ok: false, error: 'Provide note title or content to generate MCQs & flashcards.' }, 400);
      const t0 = Date.now();
      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 2600,
        systemPrompt: 'Create Odisha competitive exam study drills from the provided note: (1) exactly 5 bilingual (English + Unicode NFC Odia) 4-option MCQs with 0-based answer_index and concise bilingual explanations, AND (2) 6 to 8 bilingual one-liner key-fact flashcards. Return STRICT JSON only: {"mcqs":[{"q_en":"","q_or":"","options_en":["","","",""],"options_or":["","","",""],"answer_index":0,"explanation_en":"","explanation_or":""}],"flashcards":[{"front_en":"","front_or":"","back_en":"","back_or":""}]}.',
        userPrompt: JSON.stringify({ title_en: titleEn, content })
      });
      const p = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const mcqs = Array.isArray(p.mcqs) ? p.mcqs.slice(0, 8).map((q) => ({
        q_en: String(q.q_en || q.question || '').trim(),
        q_or: String(q.q_or || '').trim().normalize('NFC'),
        options_en: Array.isArray(q.options_en) ? q.options_en.slice(0, 4).map(String) : ['Option A', 'Option B', 'Option C', 'Option D'],
        options_or: Array.isArray(q.options_or) ? q.options_or.slice(0, 4).map((x) => String(x || '').normalize('NFC')) : [],
        answer_index: Math.max(0, Math.min(3, Number(q.answer_index ?? 0))),
        explanation_en: String(q.explanation_en || '').trim(),
        explanation_or: String(q.explanation_or || '').trim().normalize('NFC')
      })).filter((q) => q.q_en) : [];
      const flashcards = Array.isArray(p.flashcards) ? p.flashcards.slice(0, 10).map((f) => ({
        front_en: String(f.front_en || f.front || '').trim(),
        front_or: String(f.front_or || '').trim().normalize('NFC'),
        back_en: String(f.back_en || f.back || '').trim(),
        back_or: String(f.back_or || '').trim().normalize('NFC')
      })).filter((f) => f.front_en && f.back_en) : [];
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, { hubSlug, actionMode: mode, providerUsed: aiRes.providerLabel, modelUsed: aiRes.model, summary: `Generated ${mcqs.length} bilingual MCQs + ${flashcards.length} flashcards`, appliedCount: mcqs.length + flashcards.length, latencyMs });
      return json({ ok: true, mode, hubSlug, mcqs, flashcards, aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers } });
    }

    // 14. UNIVERSAL 1-CLICK AUTO-FILL (v544: Fill ONLY empty fields across all 16 Studio hubs + Media Vault)
    if (mode === 'one_click_autofill') {
      const rawFields = (body.fields && typeof body.fields === 'object')
        ? body.fields
        : ((body.record && typeof body.record === 'object') ? body.record : {});
      const sourceText = String(body.sourceText || body.text || '').trim().slice(0, 6000);
      const sourceUrl = String(body.sourceUrl || rawFields.target_url || rawFields.official_url || '').trim().slice(0, 400);
      const overwrite = Boolean(body.overwrite);
      const targetField = String(body.targetField || '').trim();
      const t0 = Date.now();

      const standardKeys = ['title_en', 'title_or', 'subtitle_en', 'summary_en', 'subtitle_or', 'summary_or', 'slug', 'category_slug', 'subcategory_slug', 'tags', 'content_en', 'content_or', 'official_url', 'target_url', 'badge_text', 'badge', 'icon'];
      const fieldKeys = Object.keys(rawFields).length ? Object.keys(rawFields) : standardKeys;

      const emptyKeys = fieldKeys.filter((k) => {
        if (targetField) return k === targetField;
        if (overwrite) return true;
        return !String(rawFields[k] ?? '').trim();
      });

      if (!emptyKeys.length) {
        return json({
          ok: true,
          mode,
          hubSlug,
          filledFields: {},
          filledCount: 0,
          summary: 'All form fields are already populated.',
          aiMeta: { provider: 'none', model: '', latencyMs: 1, failovers: 0 }
        });
      }

      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 2000,
        systemPrompt: [
          'You are the CSOdisha Studio Universal 1-Click Auto-Fill AI for an Odisha & India government jobs, exams, welfare schemes, study library & utilities portal.',
          'Given the current form fields, sourceText, and sourceUrl, generate accurate, concise, ready-to-publish values ONLY for the requested emptyKeys.',
          'CRITICAL RULES:',
          '1. Return STRICT JSON object: {"filledFields":{...},"summary":"1 short sentence"}.',
          '2. Every key in filledFields MUST exactly match one of the provided emptyKeys (canonical snake_case).',
          '3. For Odia (*_or, *_odia) fields, write natural, accurate Unicode NFC Odia (ଓଡ଼ିଆ) preserving acronyms like OPSC, OSSC, OSSSC, OAVS, SAMS, BSE, CHSE, ORSP, DBT.',
          '4. STRICTLY FORBID bracketed placeholders like "[Add ...]" or "[Insert ...]" or "[TODO]". NEVER invent fake .gov.in URLs; only set URL fields if clearly known internal csodisha.com paths or provided in sourceUrl.',
          '5. Keep homepage card titles <= 28 chars, subtitles <= 52 chars, slugs lowercase kebab-case, tags comma-separated.'
        ].join(' '),
        userPrompt: JSON.stringify({
          hub: hubSlug,
          hubLabel,
          emptyKeys,
          currentFields: rawFields,
          sourceText,
          sourceUrl
        })
      });

      const rawFilled = (aiRes.ok && aiRes.parsed && typeof aiRes.parsed.filledFields === 'object')
        ? aiRes.parsed.filledFields
        : ((aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object' && !Array.isArray(aiRes.parsed)) ? aiRes.parsed : {});

      const filledFields = {};
      const emptySet = new Set(emptyKeys);
      const contextRec = { ...rawFields };
      if (!contextRec.title_en && sourceText) contextRec.title_en = sourceText.split(/\r?\n/)[0].replace(/^#+\s*/, '').slice(0, 90);
      if (!contextRec.target_url && sourceUrl) contextRec.target_url = sourceUrl;

      for (const [k, rawV] of Object.entries(rawFilled)) {
        if (k === 'summary' && !emptySet.has('summary')) continue;
        const matchedKey = emptySet.has(k) ? k : normalizeHumanFieldKey(k, rawFields);
        if (!emptySet.has(matchedKey)) continue;
        if (!overwrite && String(rawFields[matchedKey] || '').trim()) continue;
        let val = Array.isArray(rawV) ? rawV.map((x) => String(x || '').trim()).filter(Boolean).join(', ') : String(rawV ?? '').trim();
        if (!val || BRACKET_PLACEHOLDER_RE.test(val)) continue;
        if (/slug/i.test(matchedKey)) {
          val = val.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
        } else if (/[\u0B00-\u0B7F]/.test(val)) {
          val = val.normalize('NFC');
        }
        filledFields[matchedKey] = val;
        contextRec[matchedKey] = val;
      }

      // Deterministic fallback for key fields if AI provider returned partial/empty JSON
      for (const ek of emptyKeys) {
        if (filledFields[ek]) continue;
        if (/^slug$/i.test(ek)) {
          const baseT = String(contextRec.title_en || contextRec.title || sourceText || '').trim();
          if (baseT) filledFields[ek] = baseT.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72);
        } else if (/^(tags|tags_csv|keywords)$/i.test(ek)) {
          const baseT = String(contextRec.title_en || contextRec.title || hubLabel).trim();
          filledFields[ek] = ['Odisha', hubLabel, 'OPSC', 'OSSC', 'OSSSC', baseT.split(/\s+/).slice(0, 2).join(' ')].filter(Boolean).join(', ');
        } else if (/^(badge|badge_text)$/i.test(ek)) {
          filledFields[ek] = 'Live';
        } else if (/^icon$/i.test(ek)) {
          filledFields[ek] = hubSlug === 'study-library' ? '📚' : (hubSlug === 'jobs' ? '💼' : (hubSlug === 'schemes' ? '🏛️' : '✨'));
        } else if (/(title|summary|subtitle|content|body)/i.test(ek)) {
          const fb = buildRealFallbackCopy(ek, contextRec, hubLabel);
          if (fb && !BRACKET_PLACEHOLDER_RE.test(fb)) filledFields[ek] = fb;
        }
      }

      const filledCount = Object.keys(filledFields).length;
      const summary = String((aiRes.ok && aiRes.parsed && aiRes.parsed.summary) || `Auto-filled ${filledCount} empty field(s) in ${hubLabel}.`);
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary,
        appliedCount: filledCount,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        hubSlug,
        filledFields,
        filledCount,
        summary,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

    // 15. UNIVERSAL 1-CLICK AUTO-FIX (v544: Single-pass grammar, Odia NFC, bilingual parity, canonical URLs & slugs)
    if (mode === 'one_click_autofix') {
      const record = (body.fields && typeof body.fields === 'object')
        ? body.fields
        : ((body.record && typeof body.record === 'object') ? body.record : {});
      const t0 = Date.now();
      const det = runDeterministicFieldChecks(record);

      // Additional canonical internal trailing-slash cleanup for main hub routes
      const fixedFields = {};
      const diffs = [...det.diffs];
      const seenFields = new Set(diffs.map((d) => d.field));
      diffs.forEach((d) => { fixedFields[d.field] = d.after; });

      for (const [k, rawV] of Object.entries(det.corrected)) {
        if (typeof rawV !== 'string') continue;
        if (/(url|link|href)/i.test(k)) {
          const u = rawV.trim();
          if (/^\/(jobs|exam-updates|schemes|study-library|utilities|careers|community|about)$/.test(u)) {
            const fixedUrl = `${u}/`;
            if (!seenFields.has(k)) {
              seenFields.add(k);
              fixedFields[k] = fixedUrl;
              diffs.push({ field: k, label: k, before: u, after: fixedUrl, reason: 'Added canonical trailing slash for hub route.', severity: 'medium' });
            }
          }
        }
      }

      const aiRes = await invokeStudioAi(env, {
        task: 'detect_and_autocorrect',
        structuredJson: true,
        maxTokens: 1800,
        systemPrompt: [
          'You are the CSOdisha Studio 1-Click Auto-Fix Engine. In a single pass, fix grammar/spelling, normalize Odia Unicode NFC, complete missing bilingual EN/ଓଡ଼ିଆ parity (translating empty *_or from *_en or vice versa), normalize slugs to kebab-case, and standardize dates to YYYY-MM-DD.',
          'Return STRICT JSON only: {"diffs":[{"field":"","label":"","before":"","after":"","reason":"","severity":"high|medium|low"}],"summary":"1 short sentence"}.',
          'CRITICAL RULES: "field" MUST be an exact canonical snake_case key from availableKeys. STRICTLY FORBID bracketed placeholders like "[Add ...]" — ALWAYS output real ready-to-publish text. Preserve Odisha acronyms (OPSC, OSSC, OSSSC, OAVS, SAMS, BSE, CHSE, ORSP, DBT).'
        ].join(' '),
        userPrompt: JSON.stringify({ hub: hubSlug, hubLabel, availableKeys: Object.keys(record), record: { ...det.corrected, ...fixedFields } })
      });

      if (aiRes.ok && Array.isArray(aiRes.parsed?.diffs)) {
        for (const d of aiRes.parsed.diffs) {
          const rawField = String(d?.field || d?.label || '').trim();
          const field = normalizeHumanFieldKey(rawField, record);
          let after = d?.after !== undefined && d?.after !== null ? String(d.after).trim() : '';
          if (!field || !after) continue;
          if (BRACKET_PLACEHOLDER_RE.test(after)) {
            after = buildRealFallbackCopy(field, record, hubLabel);
            if (!after) continue;
          }
          if (/[\u0B00-\u0B7F]/.test(after)) after = after.normalize('NFC');
          const before = String(record[field] ?? d?.before ?? '');
          if (before === after || seenFields.has(field)) continue;
          seenFields.add(field);
          fixedFields[field] = after;
          diffs.push({
            field,
            label: String(d.label || field),
            before,
            after,
            reason: String(d.reason || '1-Click Auto-Fix grammar, Odia parity & formatting polish'),
            severity: ['high', 'medium', 'low'].includes(String(d.severity)) ? String(d.severity) : 'medium'
          });
        }
      }

      const fixedCount = Object.keys(fixedFields).length;
      const summary = String((aiRes.ok && aiRes.parsed && aiRes.parsed.summary) || `Auto-fixed ${fixedCount} field(s) in ${hubLabel}.`);
      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug,
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary,
        issuesFound: diffs.length,
        appliedCount: fixedCount,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        hubSlug,
        diffs,
        fixedFields,
        fixedCount,
        summary,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

    // 16. COMMAND OVERVIEW 1-CLICK AUTO-FIX QUEUE (v544: Batch Odia parity & title cleanup on queued items)
    if (mode === 'one_click_autofix_queue') {
      const items = Array.isArray(body.items) ? body.items.slice(0, 10) : [];
      if (!items.length) return json({ ok: false, error: 'No queued items provided for 1-Click Auto-Fix.' }, 400);
      const t0 = Date.now();
      const ALLOWED_TABLES = new Set(['job_articles', 'exam_updates', 'scheme_articles', 'informative_guides', 'careers_articles', 'homepage_live_items']);
      const loaded = [];

      for (const it of items) {
        const tbl = String(it.table || it.tbl || '').trim();
        const id = String(it.id || '').trim();
        if (!ALLOWED_TABLES.has(tbl) || !id) continue;
        try {
          const row = await env.DB.prepare(`SELECT * FROM ${tbl} WHERE id = ? LIMIT 1`).bind(id).first();
          if (row) loaded.push({ tbl, id, row });
        } catch {}
      }

      if (!loaded.length) {
        return json({ ok: true, mode, fixedCount: 0, totalAttempted: items.length, summary: 'No editable D1 records matched the queue selection.' });
      }

      const aiRes = await invokeStudioAi(env, {
        task: 'translate_bilingual',
        structuredJson: true,
        maxTokens: 2000,
        systemPrompt: [
          'You are the CSOdisha Batch Bilingual Quality Fixer. For each item, clean extra whitespace in title_en/summary_en and produce natural, accurate Unicode NFC Odia (title_or, summary_or) if missing or empty.',
          'Return STRICT JSON only: {"fixes":[{"id":"","title_en":"","title_or":"","summary_or":""}]}. STRICTLY FORBID bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify(loaded.map(({ id, row }) => ({
          id,
          title_en: String(row.title_en || row.title || '').trim(),
          title_or: String(row.title_or || '').trim(),
          summary_en: String(row.summary_en || row.subtitle_en || '').trim().slice(0, 180),
          summary_or: String(row.summary_or || row.subtitle_or || '').trim()
        })))
      });

      const fixList = (aiRes.ok && Array.isArray(aiRes.parsed?.fixes)) ? aiRes.parsed.fixes : [];
      const fixById = new Map(fixList.map((f) => [String(f.id || ''), f]));
      let fixedCount = 0;
      const details = [];

      for (const entry of loaded) {
        const { tbl, id, row } = entry;
        const fix = fixById.get(id) || {};
        const cleanTitleEn = String(fix.title_en || row.title_en || '').replace(/\s{2,}/g, ' ').trim();
        const rawTitleOr = String(fix.title_or || row.title_or || '').trim();
        const cleanTitleOr = (rawTitleOr && !BRACKET_PLACEHOLDER_RE.test(rawTitleOr)) ? rawTitleOr.normalize('NFC') : String(row.title_or || '').normalize('NFC');
        const hasSubCol = Object.prototype.hasOwnProperty.call(row, 'subtitle_or');
        const hasSumCol = Object.prototype.hasOwnProperty.call(row, 'summary_or');
        const rawSumOr = String(fix.summary_or || (hasSubCol ? row.subtitle_or : row.summary_or) || '').trim();
        const cleanSumOr = (rawSumOr && !BRACKET_PLACEHOLDER_RE.test(rawSumOr)) ? rawSumOr.normalize('NFC') : '';

        const changed = (cleanTitleEn && cleanTitleEn !== row.title_en) ||
          (cleanTitleOr && cleanTitleOr !== (row.title_or || '')) ||
          (cleanSumOr && cleanSumOr !== ((hasSubCol ? row.subtitle_or : row.summary_or) || ''));
        if (!changed) continue;

        try {
          if (hasSubCol) {
            await env.DB.prepare(`UPDATE ${tbl} SET title_en = ?, title_or = ?, subtitle_or = ?, updated_at = ? WHERE id = ?`)
              .bind(cleanTitleEn || row.title_en, cleanTitleOr || row.title_or || '', cleanSumOr || row.subtitle_or || '', nowIso, id).run();
          } else if (hasSumCol) {
            await env.DB.prepare(`UPDATE ${tbl} SET title_en = ?, title_or = ?, summary_or = ?, updated_at = ? WHERE id = ?`)
              .bind(cleanTitleEn || row.title_en, cleanTitleOr || row.title_or || '', cleanSumOr || row.summary_or || '', nowIso, id).run();
          } else {
            await env.DB.prepare(`UPDATE ${tbl} SET title_en = ?, title_or = ?, updated_at = ? WHERE id = ?`)
              .bind(cleanTitleEn || row.title_en, cleanTitleOr || row.title_or || '', nowIso, id).run();
          }
          fixedCount += 1;
          details.push({ id, tbl, title_en: cleanTitleEn, title_or: cleanTitleOr });
        } catch {}
      }

      const latencyMs = Math.max(1, Date.now() - t0);
      await logAiEvent(env.DB, {
        hubSlug: 'overview',
        actionMode: mode,
        providerUsed: aiRes.providerLabel,
        modelUsed: aiRes.model,
        summary: `Batch 1-Click Auto-Fixed ${fixedCount}/${loaded.length} queued items`,
        appliedCount: fixedCount,
        latencyMs
      });

      return json({
        ok: true,
        mode,
        fixedCount,
        totalAttempted: loaded.length,
        details,
        summary: `Auto-fixed ${fixedCount} of ${loaded.length} queued item(s) via ${aiRes.providerLabel || '$0 AI'}.`,
        aiMeta: { provider: aiRes.providerLabel, model: aiRes.model, latencyMs, failovers: aiRes.failovers }
      });
    }

    return json({ ok: false, error: `Unknown studio-ai mode: ${mode}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

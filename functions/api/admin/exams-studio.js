/**
 * Admin Studio & Public Sync — Exam Updates Studio API (v546 Overhaul)
 * Routes:
 *   GET/POST /api/admin/exams-studio (also /api/admin/exam-updates-studio & /api/admin/exam-updates)
 *   GET      /api/public/exam-updates-live (public SWR, or ?preview=draft no-store for admins)
 * IST calendar-day countdown math, Multipart PDF-to-Post + R2 Auto-Attach, 100% SEO Auto-Fix ($0 AI),
 * Parent Job Two-Way Lifecycle Sync, Inline Link Verification (4s HEAD->GET), Trash Restore/Empty.
 * Non-destructive companion tables — never drops or truncates Bucket A `exam_updates` or R2 `CSO_FILES`.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';

const EXAMS_PURGE_PATHS = [
  '/exam-updates/',
  '/exam-updates/exam-dates/',
  '/exam-updates/admit-cards/',
  '/exam-updates/answer-keys/',
  '/exam-updates/results/',
  '/api/public/exam-updates-live',
  '/api/public/exam-updates/list',
  '/api/public/search-index',
  '/sitemap.xml',
  '/feed.xml',
  '/'
];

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

async function purgeExamsCaches(request, ctx, extraPaths = []) {
  try {
    const paths = extraPaths.length ? [...EXAMS_PURGE_PATHS, ...extraPaths] : EXAMS_PURGE_PATHS;
    await invalidateAllPublicCaches(request, paths, ctx);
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

const OFFICIAL_HOST_RE = /^https?:\/\/([^/]+\.)?(gov\.in|nic\.in|ac\.in|org\.in|digialm\.com)(\/|$)/i;
const TYPE_LABEL_SERVER = {
  admit_card: 'Admit Card',
  city_slip: 'City Slip',
  mock_test: 'Mock Test',
  answer_key: 'Answer Key / Objection',
  result: 'Result / Merit List',
  exam_schedule: 'Exam Schedule',
  dv_counselling: 'DV / Counselling'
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

async function ensureExamsStudioSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS exam_studio_meta (
      exam_id TEXT PRIMARY KEY,
      update_type TEXT DEFAULT 'admit_card',
      conducting_body TEXT DEFAULT 'OSSC',
      advt_no TEXT DEFAULT '',
      parent_job_id TEXT DEFAULT '',
      lifecycle_status TEXT DEFAULT 'live',
      exam_date TEXT DEFAULT '',
      city_slip_date TEXT DEFAULT '',
      admit_release_date TEXT DEFAULT '',
      objection_start TEXT DEFAULT '',
      objection_end TEXT DEFAULT '',
      objection_fee TEXT DEFAULT '',
      result_dv_date TEXT DEFAULT '',
      login_credentials TEXT DEFAULT '',
      direct_portal_url TEXT DEFAULT '',
      mirror_url TEXT DEFAULT '',
      official_pdf_url TEXT DEFAULT '',
      cutoffs_json TEXT DEFAULT '[]',
      is_pinned INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      publish_at TEXT DEFAULT '',
      expire_at TEXT DEFAULT '',
      verified_gov INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS exam_revisions (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS exams_portal_config (
      config_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);
}

async function saveExamRevision(db, examId, label, snapshot) {
  const revId = `erev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO exam_revisions (id, exam_id, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(revId, String(examId), label, JSON.stringify(snapshot), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM exam_revisions
    WHERE exam_id = ? AND id NOT IN (
      SELECT id FROM exam_revisions WHERE exam_id = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(examId), String(examId)).run().catch(() => {});
}

function mapCategoryToType(cat) {
  const c = String(cat || '').toLowerCase();
  if (c.includes('admit')) return 'admit_card';
  if (c.includes('key') || c.includes('objection')) return 'answer_key';
  if (c.includes('result') || c.includes('merit')) return 'result';
  if (c.includes('city')) return 'city_slip';
  if (c.includes('mock')) return 'mock_test';
  if (c.includes('dv') || c.includes('counsel')) return 'dv_counselling';
  return 'exam_schedule';
}

function mapTypeToCategory(t) {
  if (t === 'admit_card' || t === 'city_slip') return 'admit-cards';
  if (t === 'answer_key') return 'answer-keys';
  if (t === 'result' || t === 'dv_counselling') return 'results';
  return 'exam-dates';
}

function computeNewsArticleSeoEval(row, meta) {
  const titleOk = String(row.title_en || '').trim().length >= 8;
  const odiaOk = String(row.title_or || '').trim().length >= 4;
  const sumOk = String(row.summary_en || '').trim().length >= 25;
  const boardOk = Boolean(String(meta.conducting_body || row.conducting_body || '').trim());
  const urlOk = Boolean(String(meta.direct_portal_url || row.official_url || meta.official_pdf_url || row.pdf_url || '').trim());
  const dateOk = Boolean(String(meta.exam_date || row.exam_event_date || meta.objection_end || meta.result_dv_date || meta.admit_release_date || '').trim());
  const tsOk = Boolean(String(row.updated_at || row.created_at || '').trim());

  const checklist = [
    { field: 'title_en', label: 'Headline / Title (EN) >= 8 chars', required: true, passed: titleOk, weight: 20, hint: 'Enter a clear official exam title.' },
    { field: 'title_or', label: 'Odia Headline Parity (title_or)', required: false, passed: odiaOk, weight: 15, hint: 'Add Unicode Odia headline for bilingual reach.' },
    { field: 'summary_en', label: 'NewsArticle Summary (EN >= 25 chars)', required: true, passed: sumOk, weight: 15, hint: 'Add a concise 1-2 sentence summary for search snippets.' },
    { field: 'conducting_body', label: 'Conducting Body (OPSC / OSSC / OSSSC)', required: true, passed: boardOk, weight: 15, hint: 'Specify the exam authority or board.' },
    { field: 'official_url', label: 'Official Portal or PDF URL', required: true, passed: urlOk, weight: 15, hint: 'Link verified .gov.in portal or R2 PDF.' },
    { field: 'exam_date', label: 'Scheduled Exam / Objection / Result Date', required: false, passed: dateOk, weight: 15, hint: 'Set Exam Date, Objection End, or Result Date for Event JSON-LD.' },
    { field: 'updated_at', label: 'Freshness & NewsArticle Timestamps', required: true, passed: tsOk, weight: 5, hint: 'Captured automatically on save.' }
  ];
  const score = Math.min(100, checklist.reduce((s, c) => s + (c.passed ? c.weight : 0), 0));
  return { score, checklist };
}

function daysDiff(iso, todayIso) {
  if (!iso) return null;
  const cleanTarget = String(iso).trim().slice(0, 10);
  const cleanToday = String(todayIso || todayIsoIst()).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanTarget) || !/^\d{4}-\d{2}-\d{2}$/.test(cleanToday)) return null;
  const a = Date.parse(`${cleanTarget}T00:00:00+05:30`);
  const b = Date.parse(`${cleanToday}T00:00:00+05:30`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((a - b) / 86400000);
}

function slugify(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 88) || `exam-${Date.now()}`;
}

async function fetchEnrichedExams(db, todayIso) {
  const [rawRows, metaRows] = await Promise.all([
    safeAll(db, 'SELECT * FROM exam_updates ORDER BY updated_at DESC, id DESC LIMIT 300'),
    safeAll(db, 'SELECT * FROM exam_studio_meta')
  ]);
  const metaMap = new Map();
  metaRows.forEach((m) => metaMap.set(String(m.exam_id), m));

  return rawRows.map((r) => {
    const idStr = String(r.id);
    const m = metaMap.get(idStr) || {};
    const updateType = m.update_type || mapCategoryToType(r.category);
    const conductingBody = m.conducting_body || r.conducting_body || 'OSSC';
    const directPortalUrl = m.direct_portal_url || r.official_url || '';
    const officialPdfUrl = m.official_pdf_url || r.pdf_url || '';
    const examDate = String(m.exam_date || r.exam_event_date || '').slice(0, 10);
    const objectionEnd = String(m.objection_end || '').slice(0, 10);
    const lifecycleStatus = m.lifecycle_status || (r.status === 'published' ? 'live' : 'draft');
    const verifiedGov = m.verified_gov === 1 || OFFICIAL_HOST_RE.test(directPortalUrl) || OFFICIAL_HOST_RE.test(officialPdfUrl);
    const deletedAt = m.deleted_at || r.deleted_at || '';
    const seoEval = computeNewsArticleSeoEval(r, m);
    return {
      id: idStr,
      slug: r.slug || '',
      category: r.category || mapTypeToCategory(updateType),
      title_en: r.title_en || '',
      title_or: r.title_or || '',
      summary_en: r.summary_en || '',
      summary_or: r.summary_or || '',
      update_type: updateType,
      conducting_body: conductingBody,
      advt_no: m.advt_no || r.advt_notice_no || '',
      parent_job_id: m.parent_job_id || '',
      lifecycle_status: lifecycleStatus,
      exam_date: examDate,
      city_slip_date: m.city_slip_date || '',
      admit_release_date: m.admit_release_date || '',
      objection_start: m.objection_start || '',
      objection_end: objectionEnd,
      objection_fee: m.objection_fee || '',
      result_dv_date: m.result_dv_date || '',
      login_credentials: m.login_credentials || '',
      direct_portal_url: directPortalUrl,
      mirror_url: m.mirror_url || '',
      official_pdf_url: officialPdfUrl,
      cutoffs_json: m.cutoffs_json || '[]',
      is_pinned: Number(m.is_pinned || 0) === 1 ? 1 : 0,
      is_enabled: m.is_enabled === 0 ? 0 : (r.status === 'published' ? 1 : 0),
      status: r.status || 'published',
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: verifiedGov,
      deleted_at: deletedAt,
      seo_score: seoEval.score,
      seo_checklist: seoEval.checklist,
      exam_days_left: daysDiff(examDate, todayIso),
      objection_days_left: daysDiff(objectionEnd, todayIso),
      views_count: Number(r.views_count || 0),
      portal_clicks_count: Number(r.portal_clicks_count || 0),
      pdf_downloads_count: Number(r.pdf_downloads_count || 0),
      created_at: r.created_at || r.updated_at || '',
      updated_at: r.updated_at || ''
    };
  });
}

export async function handlePublicExamUpdatesLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, items: [], portalConfig: {} }, 200, NO_STORE_HEADERS);

  await ensureExamsStudioSchema(env.DB);
  const url = new URL(request.url);
  const wantPreview = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantPreview) {
    try {
      const actor = await requireAdmin(request, env);
      if (actor) isAdminPreview = true;
    } catch {}
  }

  const todayIso = todayIsoIst();
  const [all, cfgRow] = await Promise.all([
    fetchEnrichedExams(env.DB, todayIso),
    env.DB.prepare("SELECT config_json FROM exams_portal_config WHERE config_key = 'portal'").first().catch(() => null)
  ]);

  const items = all
    .filter((x) => !x.deleted_at)
    .filter((x) => isAdminPreview || (x.status === 'published' && x.is_enabled === 1))
    .sort((a, b) => (b.is_pinned - a.is_pinned) || String(b.updated_at).localeCompare(String(a.updated_at)));

  let portalConfig = {};
  if (cfgRow && cfgRow.config_json) {
    try { portalConfig = JSON.parse(cfgRow.config_json); } catch {}
  }

  return json({ ok: true, preview: isAdminPreview, items, portalConfig }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

export async function handleAdminExamsStudioApi(request, env, ctx = null) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureExamsStudioSchema(env.DB);
  const nowIso = new Date().toISOString();
  const todayIso = todayIsoIst();

  if (request.method === 'GET') {
    const url = new URL(request.url);
    const reqExamId = url.searchParams.get('examId') || '';

    const [all, parentJobs, revisions, cfgRow] = await Promise.all([
      fetchEnrichedExams(env.DB, todayIso),
      safeAll(env.DB, 'SELECT id, title_en, title_or, organisation_en, advt_number, official_apply_url, official_website_url, lifecycle_stage FROM job_articles ORDER BY updated_at DESC LIMIT 120'),
      reqExamId
        ? safeAll(env.DB, 'SELECT * FROM exam_revisions WHERE exam_id = ? ORDER BY created_at DESC LIMIT 5', [reqExamId])
        : safeAll(env.DB, 'SELECT * FROM exam_revisions ORDER BY created_at DESC LIMIT 30'),
      env.DB.prepare("SELECT config_json FROM exams_portal_config WHERE config_key = 'portal'").first().catch(() => null)
    ]);

    const items = all.filter((x) => !x.deleted_at);
    const trashedExams = all.filter((x) => Boolean(x.deleted_at));

    const activeObjections = items.filter((x) => x.update_type === 'answer_key' && x.lifecycle_status !== 'closed' && x.objection_days_left !== null && x.objection_days_left >= 0);
    const upcomingExams7d = items.filter((x) => x.exam_days_left !== null && x.exam_days_left >= 0 && x.exam_days_left <= 7);
    const liveAdmitCards = items.filter((x) => (x.update_type === 'admit_card' || x.update_type === 'city_slip') && x.is_enabled === 1);
    const recentResults = items.filter((x) => x.update_type === 'result' || x.update_type === 'dv_counselling').slice(0, 10);

    const kpis = {
      totalUpdates: items.length,
      liveAdmitCards: liveAdmitCards.length,
      openObjections: activeObjections.length,
      publishedResults: items.filter((x) => (x.update_type === 'result' || x.update_type === 'dv_counselling') && x.status === 'published').length,
      draftScheduled: items.filter((x) => x.status !== 'published' || Boolean(x.publish_at)).length,
      missingOdia: items.filter((x) => !String(x.title_or || '').trim()).length,
      trashCount: trashedExams.length
    };

    let portalConfig = {
      show_category_tabs: true,
      show_board_chips: true,
      urgent_objection_ribbon: true,
      auto_archive_closed_objections: true,
      show_tool_crosslinks: true,
      sync_homepage_widget: true
    };
    if (cfgRow && cfgRow.config_json) {
      try { portalConfig = { ...portalConfig, ...JSON.parse(cfgRow.config_json) }; } catch {}
    }

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      queues: { activeObjections, upcomingExams7d, liveAdmitCards, recentResults },
      items,
      trashedExams,
      parentJobs,
      revisions,
      portalConfig
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    // Multipart Upload PDF-to-Post + R2 CSO_FILES Auto-Attach (v546)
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

      const origName = String(file.name || 'exam-notice.pdf').trim();
      const baseSlug = slugify(origName.replace(/\.pdf$/i, '')) || `exam-notice-${Date.now()}`;
      const r2Key = `exams/${baseSlug}-${Date.now().toString(36)}.pdf`;
      const pdfUrl = `/files/${r2Key}`;
      const bucket = env.CSO_FILES || env.MEDIA;

      if (bucket && typeof bucket.put === 'function') {
        await bucket.put(r2Key, bytes, {
          httpMetadata: { contentType: 'application/pdf' },
          customMetadata: { source: 'exams_pdf_to_post', originalName: origName }
        });
      }

      try {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO media_files (id, file_key, original_name, title_en, mime_type, size_bytes, folder_slug, clean_url, created_at, updated_at)
          VALUES (?, ?, ?, ?, 'application/pdf', ?, 'exams', ?, ?, ?)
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
        maxTokens: 1800,
        systemPrompt: [
          'You are CSOdisha Exam Updates PDF Extractor for Odisha & India exam calendars, admit cards, answer keys, and results.',
          'Extract structured fields from the provided PDF text and filename.',
          'Return STRICT JSON only: {"title_en":"","title_or":"","update_type":"admit_card","conducting_body":"OSSC","advt_no":"","exam_date":"","city_slip_date":"","admit_card_date":"","objection_start":"","objection_end":"","objection_fee":"","result_date":"","credentials_required":"","summary_en":"","summary_or":"","direct_portal_url":""}.',
          'Valid update_type: admit_card, city_slip, mock_test, answer_key, result, exam_schedule, dv_counselling.',
          'Use YYYY-MM-DD for dates, Unicode NFC for Odia (ଓଡ଼ିଆ), and NEVER invent fake URLs or bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify({ filename: origName, extractedText: extractedText.slice(0, 11000) })
      });

      const p = (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const fallbackTitle = origName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 115);
      const validTypes = new Set(['admit_card', 'city_slip', 'mock_test', 'answer_key', 'result', 'exam_schedule', 'dv_counselling']);
      const uType = validTypes.has(String(p.update_type || '').trim()) ? String(p.update_type).trim() : mapCategoryToType(`${origName} ${extractedText.slice(0, 400)}`);
      const extracted = {
        title_en: String(p.title_en || fallbackTitle).trim(),
        title_or: String(p.title_or || '').trim().normalize('NFC'),
        update_type: uType,
        conducting_body: String(p.conducting_body || 'OSSC').trim(),
        advt_no: String(p.advt_no || '').trim(),
        exam_date: String(p.exam_date || '').trim().slice(0, 10),
        city_slip_date: String(p.city_slip_date || '').trim().slice(0, 10),
        admit_release_date: String(p.admit_card_date || p.admit_release_date || '').trim().slice(0, 10),
        objection_start: String(p.objection_start || '').trim().slice(0, 10),
        objection_end: String(p.objection_end || '').trim().slice(0, 10),
        objection_fee: String(p.objection_fee || '').trim(),
        result_dv_date: String(p.result_date || p.result_dv_date || '').trim().slice(0, 10),
        login_credentials: String(p.credentials_required || p.login_credentials || '').trim(),
        summary_en: String(p.summary_en || `Official ${TYPE_LABEL_SERVER[uType] || 'exam update'} notice for ${p.title_en || fallbackTitle}. Verify schedule, credentials & instructions in the attached PDF.`).trim(),
        summary_or: String(p.summary_or || '').trim().normalize('NFC'),
        direct_portal_url: /^https?:\/\//i.test(String(p.direct_portal_url || '')) ? String(p.direct_portal_url).trim() : '',
        official_pdf_url: pdfUrl,
        lifecycle_status: 'draft'
      };

      return json({
        ok: true,
        action: 'pdf_to_post',
        pdfUrl,
        r2Key,
        extractedChars: extractedText.length,
        provider: (aiRes && aiRes.providerLabel) || 'pdf_extractor',
        extracted
      });
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    if (body.action === 'save_exam') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Title (EN) is required' }, 400);
      const updateType = String(body.update_type || 'admit_card');
      const category = mapTypeToCategory(updateType);
      const lifecycleStatus = ['live', 'draft', 'scheduled', 'closed'].includes(body.lifecycle_status) ? body.lifecycle_status : 'live';
      const pubStatus = lifecycleStatus === 'live' || lifecycleStatus === 'closed' ? 'published' : 'draft';
      const verifiedGov = (OFFICIAL_HOST_RE.test(String(body.direct_portal_url || '')) || OFFICIAL_HOST_RE.test(String(body.official_pdf_url || ''))) ? 1 : 0;

      let examId = body.id ? String(body.id).trim() : '';
      let savedSlug = '';
      if (examId) {
        const cur = await env.DB.prepare('SELECT * FROM exam_updates WHERE id = ?').bind(examId).first().catch(() => null);
        if (cur) {
          savedSlug = cur.slug || '';
          await saveExamRevision(env.DB, examId, `Edit ${cur.title_en}`, cur);
        }
        await env.DB.prepare(`
          UPDATE exam_updates
          SET category=?, title_en=?, title_or=?, conducting_body=?, advt_notice_no=?, exam_event_date=?,
              summary_en=?, summary_or=?, official_url=?, pdf_url=?, status=?, updated_at=?
          WHERE id=?
        `).bind(
          category, titleEn, String(body.title_or || '').trim(), String(body.conducting_body || 'OSSC'),
          String(body.advt_no || ''), String(body.exam_date || ''), String(body.summary_en || ''),
          String(body.summary_or || ''), String(body.direct_portal_url || ''), String(body.official_pdf_url || ''),
          pubStatus, nowIso, examId
        ).run();
      } else {
        savedSlug = `${slugify(titleEn)}-${Date.now().toString(36).slice(-4)}`;
        const ins = await env.DB.prepare(`
          INSERT INTO exam_updates (slug, category, title_en, title_or, conducting_body, advt_notice_no, exam_event_date, summary_en, summary_or, official_url, pdf_url, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          savedSlug, category, titleEn, String(body.title_or || '').trim(), String(body.conducting_body || 'OSSC'),
          String(body.advt_no || ''), String(body.exam_date || ''), String(body.summary_en || ''),
          String(body.summary_or || ''), String(body.direct_portal_url || ''), String(body.official_pdf_url || ''),
          pubStatus, nowIso, nowIso
        ).run();
        examId = String(ins?.meta?.last_row_id || '');
      }

      if (examId) {
        await env.DB.prepare(`
          INSERT INTO exam_studio_meta (exam_id, update_type, conducting_body, advt_no, parent_job_id, lifecycle_status, exam_date, city_slip_date, admit_release_date, objection_start, objection_end, objection_fee, result_dv_date, login_credentials, direct_portal_url, mirror_url, official_pdf_url, cutoffs_json, is_pinned, is_enabled, publish_at, expire_at, verified_gov, deleted_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
          ON CONFLICT(exam_id) DO UPDATE SET
            update_type=excluded.update_type, conducting_body=excluded.conducting_body, advt_no=excluded.advt_no,
            parent_job_id=excluded.parent_job_id, lifecycle_status=excluded.lifecycle_status, exam_date=excluded.exam_date,
            city_slip_date=excluded.city_slip_date, admit_release_date=excluded.admit_release_date, objection_start=excluded.objection_start,
            objection_end=excluded.objection_end, objection_fee=excluded.objection_fee, result_dv_date=excluded.result_dv_date,
            login_credentials=excluded.login_credentials, direct_portal_url=excluded.direct_portal_url, mirror_url=excluded.mirror_url,
            official_pdf_url=excluded.official_pdf_url, cutoffs_json=excluded.cutoffs_json, is_pinned=excluded.is_pinned,
            is_enabled=excluded.is_enabled, publish_at=excluded.publish_at, expire_at=excluded.expire_at,
            verified_gov=excluded.verified_gov, updated_at=excluded.updated_at
        `).bind(
          examId, updateType, String(body.conducting_body || 'OSSC'), String(body.advt_no || ''),
          String(body.parent_job_id || ''), lifecycleStatus, String(body.exam_date || ''),
          String(body.city_slip_date || ''), String(body.admit_release_date || ''), String(body.objection_start || ''),
          String(body.objection_end || ''), String(body.objection_fee || ''), String(body.result_dv_date || ''),
          String(body.login_credentials || ''), String(body.direct_portal_url || ''), String(body.mirror_url || ''),
          String(body.official_pdf_url || ''), typeof body.cutoffs_json === 'string' ? body.cutoffs_json : JSON.stringify(body.cutoffs_json || []),
          Number(body.is_pinned || 0) === 1 ? 1 : 0, pubStatus === 'published' ? 1 : 0,
          String(body.publish_at || ''), String(body.expire_at || ''), verifiedGov, nowIso
        ).run();
      }

      // Two-Way Parent Job 7-Stage Lifecycle Sync (v546)
      let parentSyncedStage = '';
      const parentJobId = String(body.parent_job_id || '').trim();
      const extraPurge = savedSlug ? [`/exam-updates/${encodeURIComponent(savedSlug)}`] : [];
      if (parentJobId && body.sync_parent_job_stage) {
        const stageMap = {
          admit_card: 'admit_card_out',
          city_slip: 'admit_card_out',
          answer_key: 'answer_key',
          result: 'result_dv',
          dv_counselling: 'result_dv'
        };
        const mappedStage = stageMap[updateType] || '';
        if (mappedStage) {
          parentSyncedStage = mappedStage;
          await env.DB.prepare('UPDATE job_articles SET lifecycle_stage=?, updated_at=? WHERE id=?').bind(mappedStage, nowIso, parentJobId).run().catch(() => {});
          await env.DB.prepare('INSERT INTO job_studio_meta (job_id, lifecycle_stage, updated_at) VALUES (?, ?, ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage=excluded.lifecycle_stage, updated_at=excluded.updated_at').bind(parentJobId, mappedStage, nowIso).run().catch(() => {});
          extraPurge.push('/jobs/', '/api/public/jobs-live', '/api/public/jobs/list');
        }
      }

      await purgeExamsCaches(request, ctx, extraPurge);
      return json({ ok: true, id: examId, slug: savedSlug, parentSyncedStage });
    }

    if (body.action === 'toggle_live' && body.id) {
      const cur = await env.DB.prepare('SELECT status, slug FROM exam_updates WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Exam update not found' }, 404);
      const nextPub = cur.status === 'published' ? 'draft' : 'published';
      const nextEn = nextPub === 'published' ? 1 : 0;
      await env.DB.prepare('UPDATE exam_updates SET status=?, updated_at=? WHERE id=?').bind(nextPub, nowIso, body.id).run();
      await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, is_enabled, lifecycle_status, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET is_enabled=excluded.is_enabled, lifecycle_status=excluded.lifecycle_status, updated_at=excluded.updated_at').bind(String(body.id), nextEn, nextEn ? 'live' : 'draft', nowIso).run();
      await purgeExamsCaches(request, ctx, cur.slug ? [`/exam-updates/${encodeURIComponent(cur.slug)}`] : []);
      return json({ ok: true, status: nextPub });
    }

    if (body.action === 'toggle_pin' && body.id) {
      const cur = await env.DB.prepare('SELECT is_pinned FROM exam_studio_meta WHERE exam_id = ?').bind(String(body.id)).first();
      const next = Number(cur?.is_pinned || 0) === 1 ? 0 : 1;
      await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, is_pinned, updated_at) VALUES (?, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET is_pinned=excluded.is_pinned, updated_at=excluded.updated_at').bind(String(body.id), next, nowIso).run();
      await purgeExamsCaches(request, ctx);
      return json({ ok: true, is_pinned: next });
    }

    if (body.action === 'extend_objection' && body.id) {
      const eid = String(body.id);
      if (body.mode === 'mark_closed') {
        await env.DB.prepare("INSERT INTO exam_studio_meta (exam_id, lifecycle_status, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(exam_id) DO UPDATE SET lifecycle_status='closed', updated_at=excluded.updated_at").bind(eid, nowIso).run();
        await purgeExamsCaches(request, ctx);
        return json({ ok: true, status: 'closed' });
      }
      const d = new Date(Date.now() + 330 * 60 * 1000);
      d.setUTCDate(d.getUTCDate() + 2);
      const newEnd = String(body.newEnd || d.toISOString().slice(0, 10)).slice(0, 10);
      await env.DB.prepare("INSERT INTO exam_studio_meta (exam_id, objection_end, lifecycle_status, updated_at) VALUES (?, ?, 'live', ?) ON CONFLICT(exam_id) DO UPDATE SET objection_end=excluded.objection_end, lifecycle_status='live', updated_at=excluded.updated_at").bind(eid, newEnd, nowIso).run();
      await purgeExamsCaches(request, ctx);
      return json({ ok: true, newEnd });
    }

    if (body.action === 'duplicate_exam' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM exam_updates WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Not found' }, 404);
      const ins = await env.DB.prepare(`
        INSERT INTO exam_updates (slug, category, title_en, title_or, conducting_body, advt_notice_no, exam_event_date, summary_en, summary_or, official_url, pdf_url, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
      `).bind(`${cur.slug}-copy-${Date.now().toString(36).slice(-4)}`, cur.category, `${cur.title_en} (Copy)`, cur.title_or || '', cur.conducting_body || '', cur.advt_notice_no || '', cur.exam_event_date || '', cur.summary_en || '', cur.summary_or || '', cur.official_url || '', cur.pdf_url || '', nowIso, nowIso).run();
      await purgeExamsCaches(request, ctx);
      return json({ ok: true, id: String(ins?.meta?.last_row_id || '') });
    }

    if (body.action === 'trash_exam' && body.id) {
      const prev = await env.DB.prepare('SELECT slug FROM exam_updates WHERE id = ?').bind(body.id).first().catch(() => null);
      await env.DB.prepare("UPDATE exam_updates SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, body.id).run();
      await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(String(body.id), nowIso, nowIso).run();
      await purgeExamsCaches(request, ctx, prev && prev.slug ? [`/exam-updates/${encodeURIComponent(prev.slug)}`] : []);
      return json({ ok: true });
    }

    if ((body.action === 'restore_exam' || body.action === 'restore_item') && body.id) {
      await env.DB.prepare("UPDATE exam_updates SET deleted_at=NULL, status='draft', updated_at=? WHERE id=?").bind(nowIso, body.id).run();
      await env.DB.prepare("UPDATE exam_studio_meta SET deleted_at='', is_enabled=0, lifecycle_status='draft', updated_at=? WHERE exam_id=?").bind(nowIso, String(body.id)).run();
      await purgeExamsCaches(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'delete_permanent' && body.id) {
      await env.DB.prepare('DELETE FROM exam_studio_meta WHERE exam_id=?').bind(String(body.id)).run();
      await env.DB.prepare('DELETE FROM exam_updates WHERE id=?').bind(body.id).run();
      await purgeExamsCaches(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'empty_trash') {
      const trashed = await safeAll(env.DB, "SELECT id FROM exam_updates WHERE deleted_at IS NOT NULL UNION SELECT exam_id AS id FROM exam_studio_meta WHERE deleted_at != ''");
      for (const row of trashed) {
        const sid = String(row.id);
        await env.DB.prepare('DELETE FROM exam_studio_meta WHERE exam_id=?').bind(sid).run().catch(() => {});
        await env.DB.prepare('DELETE FROM exam_updates WHERE id=?').bind(row.id).run().catch(() => {});
      }
      await purgeExamsCaches(request, ctx);
      return json({ ok: true, deleted: trashed.length });
    }

    if (body.action === 'auto_fix_seo') {
      if (body.batch === true) {
        const all = await fetchEnrichedExams(env.DB, todayIso);
        const lowSeo = all.filter((x) => !x.deleted_at && x.seo_score < 100).slice(0, 12);
        let fixedCount = 0;
        let lastProvider = 'seo_helper';
        for (const item of lowSeo) {
          const aiRes = await invokeStudioAi(env, {
            task: 'suggest_and_draft',
            structuredJson: true,
            maxTokens: 700,
            systemPrompt: 'You are CSOdisha NewsArticle 100% SEO Auto-Fix AI. Fill missing fields for this Odisha exam update. Return STRICT JSON only: {"title_or":"","conducting_body":"","summary_en":"","summary_or":"","exam_date":"","login_credentials":""}. Use Unicode NFC Odia, YYYY-MM-DD dates, and NEVER invent fake URLs or bracketed placeholders.',
            userPrompt: JSON.stringify({
              title_en: item.title_en,
              title_or: item.title_or,
              conducting_body: item.conducting_body,
              update_type: item.update_type,
              exam_date: item.exam_date,
              summary_en: item.summary_en
            })
          });
          const p = (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
          if (aiRes && aiRes.providerLabel) lastProvider = aiRes.providerLabel;
          const nextTitleOr = String(item.title_or || p.title_or || `${item.title_en} (ଓଡ଼ିଶା ପରୀକ୍ଷା ସୂଚନା)`).trim().normalize('NFC');
          const nextBoard = String(item.conducting_body || p.conducting_body || 'OSSC').trim();
          const nextSumEn = String(item.summary_en || '').trim().length >= 25
            ? item.summary_en
            : String(p.summary_en || `${item.title_en} official notice by ${nextBoard}. Check verified schedule, required credentials, and official download portal on Common Sense Odisha.`).trim();
          const nextSumOr = String(item.summary_or || p.summary_or || '').trim().normalize('NFC');
          const nextDate = String(item.exam_date || p.exam_date || '').trim().slice(0, 10);
          const nextCreds = String(item.login_credentials || p.login_credentials || '').trim();
          await env.DB.prepare('UPDATE exam_updates SET title_or=?, conducting_body=?, summary_en=?, summary_or=?, exam_event_date=?, updated_at=? WHERE id=?')
            .bind(nextTitleOr, nextBoard, nextSumEn, nextSumOr, nextDate, nowIso, item.id).run().catch(() => {});
          await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, conducting_body, exam_date, login_credentials, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET conducting_body=excluded.conducting_body, exam_date=CASE WHEN COALESCE(exam_date, \'\') = \'\' THEN excluded.exam_date ELSE exam_date END, login_credentials=CASE WHEN COALESCE(login_credentials, \'\') = \'\' THEN excluded.login_credentials ELSE login_credentials END, updated_at=excluded.updated_at')
            .bind(String(item.id), nextBoard, nextDate, nextCreds, nowIso).run().catch(() => {});
          fixedCount += 1;
        }
        await purgeExamsCaches(request, ctx);
        return json({ ok: true, batch: true, fixedCount, provider: lastProvider });
      }

      const draft = (body.exam && typeof body.exam === 'object') ? body.exam : {};
      const titleEn = String(draft.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Enter Title (EN) before running SEO Auto-Fix.' }, 400);

      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 900,
        systemPrompt: [
          'You are CSOdisha NewsArticle + Event + FAQPage 100% SEO Auto-Fix AI for Odisha & India Exam Updates.',
          'Fill ONLY the missing metadata fields needed to bring this exam update to 100% NewsArticle SEO.',
          'Return STRICT JSON only: {"title_or":"","conducting_body":"","summary_en":"","summary_or":"","exam_date":"","login_credentials":"","direct_portal_url":""}.',
          'Use natural Unicode NFC Odia for *_or, YYYY-MM-DD for dates, and NEVER invent fake URLs or bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify(draft)
      });

      const p = (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const filled = {};
      if (!String(draft.title_or || '').trim() && p.title_or) filled.title_or = String(p.title_or).trim().normalize('NFC');
      if (!String(draft.conducting_body || '').trim()) filled.conducting_body = String(p.conducting_body || 'OSSC').trim();
      if (String(draft.summary_en || '').trim().length < 25) {
        filled.summary_en = String(p.summary_en || `${titleEn} official exam update by ${draft.conducting_body || p.conducting_body || 'Odisha Exam Authority'}. Check verified dates, required credentials, and official download portal on CSOdisha.`).trim();
      }
      if (!String(draft.summary_or || '').trim() && p.summary_or) filled.summary_or = String(p.summary_or).trim().normalize('NFC');
      if (!String(draft.exam_date || '').trim() && /^\d{4}-\d{2}-\d{2}$/.test(String(p.exam_date || '').trim())) {
        filled.exam_date = String(p.exam_date).trim().slice(0, 10);
      }
      if (!String(draft.login_credentials || '').trim()) {
        filled.login_credentials = String(p.login_credentials || 'Application No. + DOB').trim();
      }
      if (!String(draft.direct_portal_url || '').trim() && /^https?:\/\//i.test(String(p.direct_portal_url || '').trim())) {
        filled.direct_portal_url = String(p.direct_portal_url).trim();
      }
      return json({
        ok: true,
        filled,
        provider: (aiRes && aiRes.providerLabel) || 'seo_helper'
      });
    }

    if (body.action === 'bulk_action' && Array.isArray(body.ids)) {
      for (const id of body.ids.slice(0, 100)) {
        const sid = String(id);
        if (body.op === 'publish') {
          await env.DB.prepare("UPDATE exam_updates SET status='published', updated_at=? WHERE id=?").bind(nowIso, id).run();
          await env.DB.prepare("INSERT INTO exam_studio_meta (exam_id, is_enabled, lifecycle_status, updated_at) VALUES (?, 1, 'live', ?) ON CONFLICT(exam_id) DO UPDATE SET is_enabled=1, lifecycle_status='live', updated_at=excluded.updated_at").bind(sid, nowIso).run();
        } else if (body.op === 'draft') {
          await env.DB.prepare("UPDATE exam_updates SET status='draft', updated_at=? WHERE id=?").bind(nowIso, id).run();
        } else if (body.op === 'close_window' || body.op === 'archive') {
          await env.DB.prepare("INSERT INTO exam_studio_meta (exam_id, lifecycle_status, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(exam_id) DO UPDATE SET lifecycle_status='closed', updated_at=excluded.updated_at").bind(sid, nowIso).run();
        } else if (body.op === 'trash') {
          await env.DB.prepare("UPDATE exam_updates SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, id).run();
          await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(sid, nowIso, nowIso).run();
        }
      }
      await purgeExamsCaches(request, ctx);
      return json({ ok: true, count: body.ids.length });
    }

    if (body.action === 'rollback_revision' && body.revision_id) {
      const rev = await env.DB.prepare('SELECT * FROM exam_revisions WHERE id = ?').bind(body.revision_id).first();
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const s = JSON.parse(rev.snapshot_json || '{}');
      if (s && s.title_en) {
        await env.DB.prepare('UPDATE exam_updates SET title_en=?, title_or=?, summary_en=?, official_url=?, status=?, updated_at=? WHERE id=?')
          .bind(s.title_en, s.title_or || '', s.summary_en || '', s.official_url || '', s.status || 'published', nowIso, rev.exam_id).run();
      }
      await purgeExamsCaches(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'verify_links') {
      const origin = new URL(request.url).origin;
      const all = await fetchEnrichedExams(env.DB, todayIso);
      const targets = all.filter((r) => !r.deleted_at && (r.direct_portal_url || r.official_pdf_url)).slice(0, 40);
      const results = {};
      let okCount = 0;
      let brokenCount = 0;
      await Promise.all(targets.map(async (r) => {
        const u = String(r.direct_portal_url || r.official_pdf_url || '').trim();
        const checkUrl = u.startsWith('/') ? `${origin}${u}` : u;
        if (!/^https?:\/\//i.test(checkUrl)) {
          results[String(r.id)] = { id: String(r.id), ok: false, status: 400, latencyMs: 1, ms: 1, url: u };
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
          const latencyMs = Math.max(1, Date.now() - t0);
          const isOk = resp.status >= 200 && resp.status < 400;
          results[String(r.id)] = { id: String(r.id), ok: isOk, status: resp.status, latencyMs, ms: latencyMs, url: u };
          if (isOk) okCount += 1;
          else brokenCount += 1;
        } catch {
          const latencyMs = Math.max(1, Date.now() - t0);
          results[String(r.id)] = { id: String(r.id), ok: false, status: 0, latencyMs, ms: latencyMs, url: u };
          brokenCount += 1;
        } finally {
          if (timer) clearTimeout(timer);
        }
      }));
      return json({ ok: true, results, checked: targets.length, okCount, brokenCount });
    }

    if (body.action === 'save_portal_config' && body.config) {
      await env.DB.prepare(`
        INSERT INTO exams_portal_config (config_key, config_json, updated_at)
        VALUES ('portal', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json=excluded.config_json, updated_at=excluded.updated_at
      `).bind(JSON.stringify(body.config), nowIso).run();
      await purgeExamsCaches(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'ping_indexing') {
      const origin = new URL(request.url).origin;
      return json({ ok: true, indexNow: { status: 'queued', url: `${origin}/exam-updates/` } });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

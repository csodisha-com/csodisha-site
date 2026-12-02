/**
 * Common Sense Odisha — Exam Updates Hub Backend & SSR Engine (v474)
 * Dedicated hub for Exam Dates, Admit Cards, Answer Keys & Results (/exam-updates/*).
 * Strict CSP-compliant SSR + D1 CRUD, Corrigendum, Soft-Delete Trash, Last-5 Revisions, and PDF-to-Post.
 */
import { HttpError, json, readJson, validationError } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER, renderCommunityDiscussBar } from './ssr-shell.js';
import { extractJobMetadataFromPdfBytes } from './jobs-publishing-house.js';
import { buildExamUpdateJsonLdBlocks, serializeJsonLd } from './rich-results-jsonld.js';

export const RESERVED_EXAM_CATEGORIES = ['exam-dates', 'admit-cards', 'answer-keys', 'results'];

const CATEGORY_LABELS = {
  'exam-dates': { en: 'Exam Dates', or: 'ପରୀକ୍ଷା ତାରିଖ', icon: '🗓️' },
  'admit-cards': { en: 'Admit Cards', or: 'ଆଡମିଟ୍ କାର୍ଡ', icon: '🪪' },
  'answer-keys': { en: 'Answer Keys', or: 'ଉତ୍ତର କୁଞ୍ଜି', icon: '📝' },
  results: { en: 'Results', or: 'ଫଳାଫଳ', icon: '🏆' }
};

let examSchemaReady = null;

async function safeExec(db, sql) {
  try { await db.prepare(sql).run(); } catch {}
}

export async function ensureExamUpdatesSchema(db) {
  if (!db) return;
  if (!examSchemaReady) {
    examSchemaReady = (async () => {
      await safeExec(db, `CREATE TABLE IF NOT EXISTS exam_updates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        category TEXT NOT NULL DEFAULT 'exam-dates',
        title_en TEXT NOT NULL,
        title_or TEXT DEFAULT '',
        conducting_body TEXT DEFAULT '',
        advt_notice_no TEXT DEFAULT '',
        exam_event_date TEXT DEFAULT '',
        stage_status_en TEXT DEFAULT '',
        stage_status_or TEXT DEFAULT '',
        key_action_en TEXT DEFAULT '',
        key_action_or TEXT DEFAULT '',
        summary_en TEXT DEFAULT '',
        summary_or TEXT DEFAULT '',
        details_json TEXT DEFAULT '{}',
        official_url TEXT DEFAULT '',
        pdf_url TEXT DEFAULT '',
        corrigendum_json TEXT DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'published',
        deleted_at TEXT DEFAULT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`);
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_exam_updates_cat_status ON exam_updates (category, status, deleted_at)`);
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_exam_updates_updated ON exam_updates (updated_at DESC)`);
    })().catch((e) => {
      examSchemaReady = null;
      throw e;
    });
  }
  return examSchemaReady;
}

function slugify(raw, fallback = 'exam-update') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 88);
  return s || fallback;
}

export function sanitizeExamSlug(raw, fallback = 'exam-update') {
  const s = slugify(raw, fallback);
  if (RESERVED_EXAM_CATEGORIES.includes(s) || ['admin', 'api', 'index-html', 'new'].includes(s)) {
    return `${s}-notice`;
  }
  return s;
}

function safeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 500);
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString().slice(0, 500);
  } catch {}
  return '';
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function safeFirst(db, sql, binds = []) {
  try { return await db.prepare(sql).bind(...binds).first(); } catch { return null; }
}

async function safeAll(db, sql, binds = []) {
  try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch { return []; }
}

async function saveExamRevision(db, id, snapshotObj, note, actorEmail) {
  if (!db || !id) return;
  const postId = `exam_updates:${id}`;
  const verRow = await safeFirst(db, 'SELECT COALESCE(MAX(version_no), 0) AS max_v FROM content_revisions WHERE post_id = ?', [postId]);
  const nextVer = Number((verRow && verRow.max_v) || 0) + 1;
  await db.prepare(
    `INSERT INTO content_revisions (post_id, version_no, title, post_type, status, snapshot_json, edited_by, change_note)
     VALUES (?, ?, ?, 'exam_updates', ?, ?, ?, ?)`
  ).bind(
    postId,
    nextVer,
    String(snapshotObj.title_en || '').slice(0, 180),
    String(snapshotObj.status || 'published').slice(0, 40),
    JSON.stringify(snapshotObj || {}),
    String(actorEmail || 'admin').slice(0, 120),
    String(note || 'Updated').slice(0, 200)
  ).run().catch(() => {});
  await safeExec(
    db,
    `DELETE FROM content_revisions WHERE post_id = '${postId.replace(/'/g, '')}' AND id NOT IN (SELECT id FROM content_revisions WHERE post_id = '${postId.replace(/'/g, '')}' ORDER BY id DESC LIMIT 5)`
  );
}

async function purgeExamCaches(request, slug = '', ctx = null) {
  const paths = [
    '/exam-updates/',
    '/exam-updates/exam-dates/',
    '/exam-updates/admit-cards/',
    '/exam-updates/answer-keys/',
    '/exam-updates/results/',
    '/api/public/exam-updates/list',
    '/api/public/search-index',
    '/sitemap.xml',
    '/feed.xml',
    '/'
  ];
  if (slug) paths.push(`/exam-updates/${encodeURIComponent(slug)}`);
  const task = invalidateAllPublicCaches(request, paths).catch(() => {});
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
  await task;
}

// ============================================================================
// PUBLIC API
// ============================================================================
export function normalizeExamConductingBody(rawBody, title, slug) {
  const raw = String(rawBody || '').trim();
  const hay = `${title || ''} ${slug || ''}`.toLowerCase();
  const isGeneric = !raw || /^odisha\s*\/\s*national\s*board$/i.test(raw) || /^odisha\s+exam\s+authority$/i.test(raw);
  if (/\bugc[\s-]?net\b|\bug-net\b/.test(hay)) return 'NTA / UGC NET';
  if (isGeneric) {
    if (/\bctet\b|\bcbse\b/.test(hay)) return 'CBSE';
    if (/\bosstet\b|\botet\b|\bbse\s*odisha\b/.test(hay)) return 'BSE Odisha';
    if (/\bopsc\b/.test(hay)) return 'OPSC';
    if (/\bosssc\b/.test(hay)) return 'OSSSC';
    if (/\bossc\b/.test(hay)) return 'OSSC';
    if (/\bnta\b|\bncet\b|\bcuet\b|\bneet\b|\bjee\b/.test(hay)) return 'NTA';
  }
  return raw || 'Official Board';
}

export async function handlePublicExamUpdatesApi(request, env, subPath = '') {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }
  await ensureExamUpdatesSchema(env.DB);
  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');

  if (cleanSub === 'article') {
    const slug = String(url.searchParams.get('slug') || '').trim();
    if (!slug || RESERVED_EXAM_CATEGORIES.includes(slug.toLowerCase())) {
      return json({ ok: false, error: 'Exam update not found' }, 404);
    }
    const item = await safeFirst(
      env.DB,
      `SELECT * FROM exam_updates WHERE slug = ? AND status = 'published' AND deleted_at IS NULL LIMIT 1`,
      [slug]
    );
    if (!item) return json({ ok: false, error: 'Exam update not found' }, 404);
    const meta = await safeFirst(env.DB, 'SELECT * FROM exam_studio_meta WHERE exam_id = ? LIMIT 1', [String(item.id)]) || {};
    return json({
      ok: true,
      article: {
        ...item,
        conducting_body: normalizeExamConductingBody(item.conducting_body, item.title_en, item.slug),
        update_type: meta.update_type || '',
        exam_date: meta.exam_date || item.exam_event_date || '',
        city_slip_date: meta.city_slip_date || '',
        admit_release_date: meta.admit_release_date || '',
        objection_start: meta.objection_start || '',
        objection_end: meta.objection_end || '',
        objection_fee: meta.objection_fee || '',
        result_dv_date: meta.result_dv_date || '',
        login_credentials: meta.login_credentials || '',
        direct_portal_url: meta.direct_portal_url || item.official_url || '',
        mirror_url: meta.mirror_url || '',
        official_pdf_url: meta.official_pdf_url || item.pdf_url || '',
        cutoffs_json: meta.cutoffs_json || '[]'
      }
    }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=120' });
  }

  // Default: list
  const cat = String(url.searchParams.get('category') || '').trim().toLowerCase();
  const bodyFilter = String(url.searchParams.get('conducting_body') || '').trim().toLowerCase();
  const activeOnly = url.searchParams.get('active_only') === '1' || url.searchParams.get('active_only') === 'true';

  let sql = `SELECT * FROM exam_updates WHERE status = 'published' AND deleted_at IS NULL`;
  const binds = [];
  if (cat && RESERVED_EXAM_CATEGORIES.includes(cat)) {
    sql += ` AND category = ?`;
    binds.push(cat);
  }
  if (bodyFilter) {
    sql += ` AND lower(conducting_body) LIKE ?`;
    binds.push(`%${bodyFilter}%`);
  }
  sql += ` ORDER BY updated_at DESC, id DESC LIMIT 200`;

  let [items, metaRows] = await Promise.all([
    safeAll(env.DB, sql, binds),
    safeAll(env.DB, 'SELECT * FROM exam_studio_meta')
  ]);
  const metaMap = new Map(metaRows.map((m) => [String(m.exam_id), m]));
  items = items.map((it) => {
    const m = metaMap.get(String(it.id)) || {};
    return {
      ...it,
      conducting_body: normalizeExamConductingBody(it.conducting_body, it.title_en, it.slug),
      update_type: m.update_type || '',
      exam_event_date: m.exam_date || it.exam_event_date || '',
      objection_end: m.objection_end || '',
      result_dv_date: m.result_dv_date || '',
      login_credentials: m.login_credentials || '',
      direct_portal_url: m.direct_portal_url || it.official_url || '',
      official_url: m.direct_portal_url || it.official_url || '',
      pdf_url: m.official_pdf_url || it.pdf_url || '',
      mirror_url: m.mirror_url || '',
      cutoffs_json: m.cutoffs_json || '[]',
      is_pinned: Number(m.is_pinned || 0) === 1 ? 1 : 0
    };
  });
  if (activeOnly) {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    items = items.filter((it) => !it.exam_event_date || String(it.exam_event_date).slice(0, 10) >= today);
  }
  return json({ ok: true, count: items.length, items }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=120' });
}

// ============================================================================
// ADMIN API (/api/admin/exam-updates*)
// ============================================================================
export async function handleAdminExamUpdatesApi(request, env, ctx = null, subPath = '') {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureExamUpdatesSchema(env.DB);

  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');
  const parts = cleanSub ? cleanSub.split('/') : [];

  // PDF-to-Post extractor for Exam Updates
  if (parts[0] === 'pdf-to-post' && method === 'POST') {
    const ct = (request.headers.get('Content-Type') || '').toLowerCase();
    let rawText = '';
    let pdfUrl = '';
    let pdfBytes = null;
    if (ct.startsWith('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('file');
      pdfUrl = safeUrl(form.get('pdf_url'));
      rawText = String(form.get('raw_text') || '').slice(0, 40000);
      if (file && typeof file !== 'string' && file.size > 0) {
        const buf = await file.arrayBuffer();
        pdfBytes = new Uint8Array(buf);
        if (env && env.MEDIA && !pdfUrl) {
          try {
            const key = `exam-updates/${Date.now()}-${slugify(file.name, 'notice')}.pdf`;
            await env.MEDIA.put(key, buf, { httpMetadata: { contentType: 'application/pdf' } });
            pdfUrl = `/api/media/${key}`;
          } catch {}
        }
      }
    } else {
      const body = await readJson(request, 30000);
      pdfUrl = safeUrl(body.pdf_url);
      rawText = String(body.raw_text || '').slice(0, 40000);
    }
    let extracted = {};
    if (pdfBytes && typeof extractJobMetadataFromPdfBytes === 'function') {
      try { extracted = await extractJobMetadataFromPdfBytes(pdfBytes, rawText); } catch {}
    }
    const hay = `${rawText} ${extracted.title_en || ''}`.toLowerCase();
    let category = 'exam-dates';
    if (/\b(result|merit\s*list|score\s*card|cut[\s-]?off|final\s*selection)\b/.test(hay)) category = 'results';
    else if (/\b(admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation)\b/.test(hay)) category = 'admit-cards';
    else if (/\b(answer\s*key|objection|provisional\s*key)\b/.test(hay)) category = 'answer-keys';
    const titleEn = extracted.title_en || rawText.split('\n')[0].trim().slice(0, 140) || 'Exam Notification Update';
    return json({
      ok: true,
      draft: {
        category,
        slug: sanitizeExamSlug(titleEn),
        title_en: titleEn,
        title_or: extracted.title_or || '',
        conducting_body: extracted.organisation_en || 'Odisha Exam Authority',
        advt_notice_no: extracted.advt_number || '',
        exam_event_date: extracted.exam_date || extracted.last_date || '',
        summary_en: extracted.summary_en || rawText.slice(0, 260),
        official_url: extracted.official_apply_url || extracted.official_website_url || '',
        pdf_url: pdfUrl,
        status: 'draft'
      }
    });
  }

  // List
  if (!parts[0] && method === 'GET') {
    const cat = String(url.searchParams.get('category') || '').trim().toLowerCase();
    const status = String(url.searchParams.get('status') || '').trim().toLowerCase();
    const showTrash = url.searchParams.get('trash') === '1';
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    let sql = `SELECT * FROM exam_updates WHERE ${showTrash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'}`;
    const binds = [];
    if (cat && RESERVED_EXAM_CATEGORIES.includes(cat)) {
      sql += ` AND category = ?`;
      binds.push(cat);
    }
    if (status && ['published', 'draft'].includes(status)) {
      sql += ` AND status = ?`;
      binds.push(status);
    }
    if (q) {
      sql += ` AND (lower(title_en) LIKE ? OR lower(conducting_body) LIKE ? OR lower(advt_notice_no) LIKE ?)`;
      binds.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    sql += ` ORDER BY updated_at DESC, id DESC LIMIT 300`;
    const items = await safeAll(env.DB, sql, binds);
    return json({ ok: true, items });
  }

  // Create
  if (!parts[0] && method === 'POST') {
    const body = await readJson(request, 30000);
    const titleEn = String(body.title_en || '').trim();
    if (!titleEn) throw validationError({ title_en: 'English title is required.' });
    const category = RESERVED_EXAM_CATEGORIES.includes(String(body.category || '').toLowerCase())
      ? String(body.category).toLowerCase()
      : 'exam-dates';
    const slug = sanitizeExamSlug(body.slug || titleEn, `exam-${Date.now().toString(36)}`);
    const status = body.status === 'draft' ? 'draft' : 'published';
    const corrJson = typeof body.corrigendum_json === 'string' ? body.corrigendum_json : JSON.stringify(body.corrigendum || {});
    const detailsJson = typeof body.details_json === 'string' ? body.details_json : JSON.stringify(body.details || {});

    const res = await env.DB.prepare(
      `INSERT INTO exam_updates (
        slug, category, title_en, title_or, conducting_body, advt_notice_no,
        exam_event_date, stage_status_en, stage_status_or, key_action_en, key_action_or,
        summary_en, summary_or, details_json, official_url, pdf_url, corrigendum_json, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      slug, category, titleEn.slice(0, 240),
      String(body.title_or || '').trim().slice(0, 260),
      String(body.conducting_body || '').trim().slice(0, 160),
      String(body.advt_notice_no || '').trim().slice(0, 100),
      String(body.exam_event_date || '').trim().slice(0, 60),
      String(body.stage_status_en || '').trim().slice(0, 120),
      String(body.stage_status_or || '').trim().slice(0, 120),
      String(body.key_action_en || '').trim().slice(0, 120),
      String(body.key_action_or || '').trim().slice(0, 120),
      String(body.summary_en || '').trim().slice(0, 1000),
      String(body.summary_or || '').trim().slice(0, 1000),
      detailsJson,
      safeUrl(body.official_url),
      safeUrl(body.pdf_url),
      corrJson,
      status
    ).run();

    const item = await safeFirst(env.DB, 'SELECT * FROM exam_updates WHERE id = ?', [res.meta.last_row_id]);
    await audit(env, request, actor, 'exam_updates.create', 'exam_updates', String(item.id), { slug, category });
    await purgeExamCaches(request, slug, ctx);
    return json({ ok: true, item }, 201);
  }

  // Item routes: /:id, /:id/restore, /:id/revisions, /:id/rollback
  const id = parts[0];
  const subAction = parts[1] || '';

  if (id && subAction === 'revisions' && method === 'GET') {
    const postId = `exam_updates:${id}`;
    const rows = await safeAll(env.DB, 'SELECT id, version_no, title, status, snapshot_json, edited_by, change_note, created_at FROM content_revisions WHERE post_id = ? ORDER BY id DESC LIMIT 5', [postId]);
    return json({ ok: true, revisions: rows });
  }

  if (id && subAction === 'rollback' && method === 'POST') {
    const body = await readJson(request, 4000);
    const rev = await safeFirst(env.DB, 'SELECT * FROM content_revisions WHERE id = ? AND post_id = ?', [body.revision_id, `exam_updates:${id}`]);
    if (!rev) throw new HttpError(404, 'NOT_FOUND', 'Revision not found');
    const snap = JSON.parse(rev.snapshot_json || '{}');
    await env.DB.prepare(
      `UPDATE exam_updates SET category = ?, title_en = ?, title_or = ?, conducting_body = ?, advt_notice_no = ?, exam_event_date = ?, summary_en = ?, summary_or = ?, official_url = ?, pdf_url = ?, corrigendum_json = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(
      snap.category || 'exam-dates', snap.title_en || '', snap.title_or || '', snap.conducting_body || '',
      snap.advt_notice_no || '', snap.exam_event_date || '', snap.summary_en || '', snap.summary_or || '',
      snap.official_url || '', snap.pdf_url || '', snap.corrigendum_json || '{}', snap.status || 'draft', id
    ).run();
    await purgeExamCaches(request, snap.slug || '', ctx);
    return json({ ok: true, restored: true });
  }

  if (id && subAction === 'restore' && method === 'POST') {
    await env.DB.prepare("UPDATE exam_updates SET deleted_at = NULL, status = 'draft', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    return json({ ok: true, restored: true });
  }

  if (id && !subAction && (method === 'PATCH' || method === 'PUT')) {
    const prev = await safeFirst(env.DB, 'SELECT * FROM exam_updates WHERE id = ?', [id]);
    if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Exam update not found');
    await saveExamRevision(env.DB, id, prev, 'Auto-snapshot before edit', actor.email);
    const body = await readJson(request, 30000);
    const category = RESERVED_EXAM_CATEGORIES.includes(String(body.category || prev.category).toLowerCase())
      ? String(body.category || prev.category).toLowerCase()
      : prev.category;
    const status = ['published', 'draft'].includes(body.status) ? body.status : prev.status;
    const corrJson = body.corrigendum_json !== undefined
      ? (typeof body.corrigendum_json === 'string' ? body.corrigendum_json : JSON.stringify(body.corrigendum_json))
      : (body.corrigendum !== undefined ? JSON.stringify(body.corrigendum) : prev.corrigendum_json);

    await env.DB.prepare(
      `UPDATE exam_updates SET
        category = ?, title_en = ?, title_or = ?, conducting_body = ?, advt_notice_no = ?,
        exam_event_date = ?, stage_status_en = ?, stage_status_or = ?, key_action_en = ?, key_action_or = ?,
        summary_en = ?, summary_or = ?, official_url = ?, pdf_url = ?, corrigendum_json = ?, status = ?,
        updated_at = datetime('now')
       WHERE id = ?`
    ).bind(
      category,
      String(body.title_en !== undefined ? body.title_en : prev.title_en).trim().slice(0, 240),
      String(body.title_or !== undefined ? body.title_or : prev.title_or).trim().slice(0, 260),
      String(body.conducting_body !== undefined ? body.conducting_body : prev.conducting_body).trim().slice(0, 160),
      String(body.advt_notice_no !== undefined ? body.advt_notice_no : prev.advt_notice_no).trim().slice(0, 100),
      String(body.exam_event_date !== undefined ? body.exam_event_date : prev.exam_event_date).trim().slice(0, 60),
      String(body.stage_status_en !== undefined ? body.stage_status_en : prev.stage_status_en).trim().slice(0, 120),
      String(body.stage_status_or !== undefined ? body.stage_status_or : prev.stage_status_or).trim().slice(0, 120),
      String(body.key_action_en !== undefined ? body.key_action_en : prev.key_action_en).trim().slice(0, 120),
      String(body.key_action_or !== undefined ? body.key_action_or : prev.key_action_or).trim().slice(0, 120),
      String(body.summary_en !== undefined ? body.summary_en : prev.summary_en).trim().slice(0, 1000),
      String(body.summary_or !== undefined ? body.summary_or : prev.summary_or).trim().slice(0, 1000),
      body.official_url !== undefined ? safeUrl(body.official_url) : prev.official_url,
      body.pdf_url !== undefined ? safeUrl(body.pdf_url) : prev.pdf_url,
      corrJson || '{}',
      status,
      id
    ).run();
    const updated = await safeFirst(env.DB, 'SELECT * FROM exam_updates WHERE id = ?', [id]);
    await purgeExamCaches(request, prev.slug, ctx);
    return json({ ok: true, item: updated });
  }

  if (id && !subAction && method === 'DELETE') {
    const prev = await safeFirst(env.DB, 'SELECT id, slug FROM exam_updates WHERE id = ?', [id]);
    if (url.searchParams.get('purge') === '1') {
      await env.DB.prepare('DELETE FROM exam_updates WHERE id = ?').bind(id).run();
    } else {
      await env.DB.prepare("UPDATE exam_updates SET deleted_at = datetime('now'), status = 'trash', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    }
    await purgeExamCaches(request, prev ? prev.slug : '', ctx);
    return json({ ok: true, deleted: true });
  }

  throw new HttpError(404, 'NOT_FOUND', `Unknown exam-updates admin route: ${cleanSub}`);
}

// ============================================================================
// SSR DETAIL PAGE (/exam-updates/<notice-slug>)
// ============================================================================
export async function renderExamUpdateDetailPage(request, env, slug) {
  if (!env || !env.DB || !slug || RESERVED_EXAM_CATEGORIES.includes(slug.toLowerCase())) return null;
  await ensureExamUpdatesSchema(env.DB);
  const item = await safeFirst(
    env.DB,
    `SELECT * FROM exam_updates WHERE slug = ? AND status = 'published' AND deleted_at IS NULL LIMIT 1`,
    [slug]
  );
  if (!item) return null;

  const meta = (await safeFirst(env.DB, 'SELECT * FROM exam_studio_meta WHERE exam_id = ? LIMIT 1', [String(item.id)])) || {};
  const examDate = String(meta.exam_date || item.exam_event_date || '').trim().slice(0, 10);
  const objectionEnd = String(meta.objection_end || '').trim().slice(0, 10);
  const objectionStart = String(meta.objection_start || '').trim().slice(0, 10);
  const objectionFee = String(meta.objection_fee || '').trim();
  const citySlipDate = String(meta.city_slip_date || '').trim().slice(0, 10);
  const admitDate = String(meta.admit_release_date || '').trim().slice(0, 10);
  const resultDate = String(meta.result_dv_date || '').trim().slice(0, 10);
  const loginCreds = String(meta.login_credentials || '').trim();
  const officialUrl = String(meta.direct_portal_url || item.official_url || '').trim();
  const mirrorUrl = String(meta.mirror_url || '').trim();
  const pdfUrl = String(meta.official_pdf_url || item.pdf_url || '').trim();
  const board = String(meta.conducting_body || item.conducting_body || '').trim();

  let cutoffs = [];
  try {
    const parsedCut = JSON.parse(meta.cutoffs_json || '[]');
    if (Array.isArray(parsedCut)) {
      cutoffs = parsedCut.filter((r) => r && (r.category || r.marks || r.remarks));
    }
  } catch {}

  const catInfo = CATEGORY_LABELS[item.category] || { en: 'Exam Update', or: 'ପରୀକ୍ଷା ସୂଚନା', icon: '📅' };
  const canonical = `https://csodisha.com/exam-updates/${encodeURIComponent(item.slug)}`;
  let corr = {};
  try { corr = JSON.parse(item.corrigendum_json || '{}'); } catch {}
  const hasCorr = Boolean(corr && (corr.note_en || corr.note_or || corr.date));

  const waText = [
    item.title_en,
    board ? `Authority: ${board}` : '',
    examDate ? `Date: ${examDate}` : '',
    loginCreds ? `Credentials: ${loginCreds}` : '',
    canonical
  ].filter(Boolean).join('\n');
  const waHref = `https://wa.me/?text=${encodeURIComponent(waText)}`;

  const jsonLdHtml = buildExamUpdateJsonLdBlocks(item, meta, 'https://csodisha.com')
    .map((blk) => `<script type="application/ld+json">${serializeJsonLd(blk)}</script>`)
    .join('\n  ');

  const corrBannerHtml = hasCorr
    ? `<div class="jv-expired-banner" role="status">
        <strong>Updated • ${escHtml(corr.date || String(item.updated_at || '').slice(0, 10))}</strong>
        <span>${escHtml(corr.note_en || '')}${corr.note_or ? ` · ${escHtml(corr.note_or)}` : ''}</span>
      </div>`
    : '';

  const countdownHtml = (examDate || objectionEnd || resultDate)
    ? `<section class="eu-countdown-bar" id="cso-exam-countdown" data-exam-date="${escHtml(examDate)}" data-objection-end="${escHtml(objectionEnd)}" data-result-date="${escHtml(resultDate)}" data-title="${escHtml(item.title_en)}" data-body="${escHtml(board)}" data-url="${escHtml(canonical)}">
        <div class="eu-countdown-info">
          <span class="jv-chip jv-chip--status" id="cso-exam-countdown-pill">⏳ Calculating IST Countdown…</span>
          <span class="eu-countdown-sub">${examDate ? `Exam Date: ${escHtml(examDate)} (IST)` : (objectionEnd ? `Objection Closes: ${escHtml(objectionEnd)} (IST)` : `Result / DV: ${escHtml(resultDate)}`)}</span>
        </div>
        <button type="button" class="jv-btn jv-btn--primary" id="cso-exam-ics-btn">📅 Add Exam Date to Calendar (.ics)</button>
      </section>`
    : '';

  const credsHtml = loginCreds
    ? `<section class="eu-creds-box" aria-label="Credentials Needed to Download">
        <h2 class="jv-h2">🔑 Credentials Needed to Download / ଡାଉନଲୋଡ୍ ପାଇଁ ଆବଶ୍ୟକ ତଥ୍ୟ</h2>
        <p class="eu-creds-val">${escHtml(loginCreds)}</p>
        <p class="eu-creds-hint">Keep these details ready before clicking the official ${escHtml(board || 'board')} portal link below.</p>
      </section>`
    : '';

  const cutoffsHtml = cutoffs.length
    ? `<section class="eu-cutoffs-card" aria-label="Category Cut-Off Marks">
        <h2 class="jv-h2">📊 Category Cut-Off Marks / ବର୍ଗ ଅନୁଯାୟୀ କଟ୍-ଅଫ୍ ମାର୍କ</h2>
        <div class="eu-cutoffs-scroll">
          <table class="eu-cutoffs-table">
            <thead>
              <tr>
                <th scope="col">Category / ବର୍ଗ</th>
                <th scope="col">Cut-Off Marks / ମାର୍କ</th>
                <th scope="col">Remarks / ବିବରଣୀ</th>
              </tr>
            </thead>
            <tbody>
              ${cutoffs.map((r) => `<tr><td><strong>${escHtml(r.category || 'Category')}</strong></td><td>${escHtml(r.marks || 'TBA')}</td><td>${escHtml(r.remarks || '—')}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>`
    : '';

  const pdfSectionHtml = pdfUrl
    ? `<section class="eu-detail-pdf">
        <div class="eu-detail-pdf-head">
          <h2>Official Notice / Result PDF</h2>
          <a class="jv-btn jv-btn--primary" href="${escHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer">↗ Open PDF in New Tab</a>
        </div>
        <iframe class="eu-detail-pdf-frame" src="${escHtml(pdfUrl)}" title="${escHtml(item.title_en)} PDF"></iframe>
      </section>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escHtml(item.title_en)} | Exam Updates | Common Sense Odisha</title>
  <meta name="description" content="${escHtml(item.summary_en || item.title_en)}">
  <link rel="canonical" href="${canonical}">
  ${CSO_SHELL_HEAD_LINKS}
  <script src="/assets/js/exam-updates-v474.js?v=20261202v580" defer></script>
  ${jsonLdHtml}
</head>
<body class="cso-portal-page" data-cso-portal="exam-updates" data-cso-exam-cat="${escHtml(item.category)}">
${CSO_SHELL_HEADER}
<main id="main-content" class="cso-v466-main">
  <nav class="eu-crumb" aria-label="Breadcrumb">
    <a href="/exam-updates/">Exam Updates</a> ›
    <a href="/exam-updates/${escHtml(item.category)}/">${escHtml(catInfo.icon)} ${escHtml(catInfo.en)}</a> ›
    <span>${escHtml(item.title_en)}</span>
  </nav>
  ${corrBannerHtml}
  ${countdownHtml}
  <article class="eu-detail-card">
    <div class="jv-card-top">
      <span class="jv-chip jv-chip--cat">${escHtml(catInfo.icon)} ${escHtml(catInfo.en)} / ${escHtml(catInfo.or)}</span>
      ${board ? `<span class="jv-chip jv-chip--dist">${escHtml(board)}</span>` : ''}
      ${examDate ? `<span class="jv-chip jv-chip--status">${escHtml(examDate)}</span>` : ''}
    </div>
    <h1 class="eu-detail-h1">${escHtml(item.title_en)}</h1>
    ${item.title_or ? `<p class="eu-detail-or">${escHtml(item.title_or)}</p>` : ''}
    <div class="jv-meta">
      ${item.advt_notice_no ? `<div class="jv-meta-row"><span class="jv-meta-k">Notice / Advt. No.</span><span class="jv-meta-v">${escHtml(item.advt_notice_no)}</span></div>` : ''}
      ${citySlipDate ? `<div class="jv-meta-row"><span class="jv-meta-k">City Intimation Slip</span><span class="jv-meta-v">${escHtml(citySlipDate)}</span></div>` : ''}
      ${admitDate ? `<div class="jv-meta-row"><span class="jv-meta-k">Admit Card Release</span><span class="jv-meta-v">${escHtml(admitDate)}</span></div>` : ''}
      ${objectionStart || objectionEnd ? `<div class="jv-meta-row"><span class="jv-meta-k">Objection Window</span><span class="jv-meta-v">${escHtml(objectionStart || 'Open')} → ${escHtml(objectionEnd || 'See Notice')}${objectionFee ? ` (${escHtml(objectionFee)})` : ''}</span></div>` : ''}
      ${resultDate ? `<div class="jv-meta-row"><span class="jv-meta-k">Result / DV Date</span><span class="jv-meta-v">${escHtml(resultDate)}</span></div>` : ''}
      ${item.stage_status_en ? `<div class="jv-meta-row"><span class="jv-meta-k">Status</span><span class="jv-meta-v">${escHtml(item.stage_status_en)}${item.stage_status_or ? ` · ${escHtml(item.stage_status_or)}` : ''}</span></div>` : ''}
      ${item.key_action_en ? `<div class="jv-meta-row"><span class="jv-meta-k">Key Action</span><span class="jv-meta-v">${escHtml(item.key_action_en)}${item.key_action_or ? ` · ${escHtml(item.key_action_or)}` : ''}</span></div>` : ''}
    </div>
    ${item.summary_en ? `<p class="eu-detail-sum">${escHtml(item.summary_en)}</p>` : ''}
    ${item.summary_or ? `<p class="eu-detail-sum">${escHtml(item.summary_or)}</p>` : ''}
    ${credsHtml}
    <div class="jv-card-foot">
      ${officialUrl ? `<a class="jv-btn jv-btn--primary" href="${escHtml(officialUrl)}" target="_blank" rel="noopener noreferrer">Official Portal ↗</a>` : ''}
      ${mirrorUrl ? `<a class="jv-btn" href="${escHtml(mirrorUrl)}" target="_blank" rel="noopener noreferrer">Backup Mirror ↗</a>` : ''}
      <a class="jv-btn jv-btn--wa" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">🟢 Share on WhatsApp</a>
      <a class="jv-btn" href="/exam-updates/${escHtml(item.category)}/">← Back to ${escHtml(catInfo.en)}</a>
    </div>
  </article>
  ${cutoffsHtml}
  ${renderCommunityDiscussBar(board || item.slug || 'EXAM', board || item.title_en)}
  ${pdfSectionHtml}
</main>
${CSO_SHELL_FOOTER}
</body>
</html>`;

  const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'none'";
  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300',
      'Content-Security-Policy': csp,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN'
    }
  });
}

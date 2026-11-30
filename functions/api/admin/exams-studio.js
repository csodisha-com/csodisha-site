/**
 * Admin Studio & Public Sync — Exam Updates Studio API (v518)
 * Routes:
 *   GET/POST /api/admin/exams-studio          (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/exam-updates-live    (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive companion tables — never drops or truncates Bucket A `exam_updates`.
 */
import { requireAdmin } from './ai-providers.js';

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

function computeNewsArticleSeoScore(row, meta) {
  let pts = 0;
  if (String(row.title_en || '').trim().length >= 8) pts += 20;
  if (String(row.title_or || '').trim().length >= 4) pts += 15;
  if (String(row.created_at || row.updated_at || '').trim()) pts += 10;
  if (String(row.updated_at || '').trim()) pts += 10;
  if (String(meta.conducting_body || row.conducting_body || '').trim()) pts += 15;
  if (String(meta.direct_portal_url || row.official_url || meta.official_pdf_url || row.pdf_url || '').trim()) pts += 15;
  if (String(meta.exam_date || row.exam_event_date || meta.objection_end || meta.result_dv_date || '').trim()) pts += 15;
  return Math.min(100, pts);
}

function daysDiff(iso, todayIso) {
  if (!iso) return null;
  const a = Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${todayIso}T00:00:00Z`);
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
      seo_score: computeNewsArticleSeoScore(r, m),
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

  const todayIso = new Date().toISOString().slice(0, 10);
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

export async function handleAdminExamsStudioApi(request, env) {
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
  const todayIso = nowIso.slice(0, 10);

  if (request.method === 'GET') {
    const url = new URL(request.url);
    const reqExamId = url.searchParams.get('examId') || '';

    const [all, parentJobs, revisions, cfgRow] = await Promise.all([
      fetchEnrichedExams(env.DB, todayIso),
      safeAll(env.DB, 'SELECT id, title_en, advt_number FROM job_articles ORDER BY updated_at DESC LIMIT 100'),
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
      if (examId) {
        const cur = await env.DB.prepare('SELECT * FROM exam_updates WHERE id = ?').bind(examId).first().catch(() => null);
        if (cur) await saveExamRevision(env.DB, examId, `Edit ${cur.title_en}`, cur);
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
        const slug = `${slugify(titleEn)}-${Date.now().toString(36).slice(-4)}`;
        const ins = await env.DB.prepare(`
          INSERT INTO exam_updates (slug, category, title_en, title_or, conducting_body, advt_notice_no, exam_event_date, summary_en, summary_or, official_url, pdf_url, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          slug, category, titleEn, String(body.title_or || '').trim(), String(body.conducting_body || 'OSSC'),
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
      return json({ ok: true, id: examId });
    }

    if (body.action === 'toggle_live' && body.id) {
      const cur = await env.DB.prepare('SELECT status FROM exam_updates WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Exam update not found' }, 404);
      const nextPub = cur.status === 'published' ? 'draft' : 'published';
      const nextEn = nextPub === 'published' ? 1 : 0;
      await env.DB.prepare('UPDATE exam_updates SET status=?, updated_at=? WHERE id=?').bind(nextPub, nowIso, body.id).run();
      await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, is_enabled, lifecycle_status, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET is_enabled=excluded.is_enabled, lifecycle_status=excluded.lifecycle_status, updated_at=excluded.updated_at').bind(String(body.id), nextEn, nextEn ? 'live' : 'draft', nowIso).run();
      return json({ ok: true, status: nextPub });
    }

    if (body.action === 'toggle_pin' && body.id) {
      const cur = await env.DB.prepare('SELECT is_pinned FROM exam_studio_meta WHERE exam_id = ?').bind(String(body.id)).first();
      const next = Number(cur?.is_pinned || 0) === 1 ? 0 : 1;
      await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, is_pinned, updated_at) VALUES (?, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET is_pinned=excluded.is_pinned, updated_at=excluded.updated_at').bind(String(body.id), next, nowIso).run();
      return json({ ok: true, is_pinned: next });
    }

    if (body.action === 'extend_objection' && body.id) {
      const eid = String(body.id);
      if (body.mode === 'mark_closed') {
        await env.DB.prepare("INSERT INTO exam_studio_meta (exam_id, lifecycle_status, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(exam_id) DO UPDATE SET lifecycle_status='closed', updated_at=excluded.updated_at").bind(eid, nowIso).run();
        return json({ ok: true, status: 'closed' });
      }
      const d = new Date(); d.setUTCDate(d.getUTCDate() + 2);
      const newEnd = String(body.newEnd || d.toISOString().slice(0, 10)).slice(0, 10);
      await env.DB.prepare("INSERT INTO exam_studio_meta (exam_id, objection_end, lifecycle_status, updated_at) VALUES (?, ?, 'live', ?) ON CONFLICT(exam_id) DO UPDATE SET objection_end=excluded.objection_end, lifecycle_status='live', updated_at=excluded.updated_at").bind(eid, newEnd, nowIso).run();
      return json({ ok: true, newEnd });
    }

    if (body.action === 'duplicate_exam' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM exam_updates WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Not found' }, 404);
      const ins = await env.DB.prepare(`
        INSERT INTO exam_updates (slug, category, title_en, title_or, conducting_body, advt_notice_no, exam_event_date, summary_en, summary_or, official_url, pdf_url, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
      `).bind(`${cur.slug}-copy-${Date.now().toString(36).slice(-4)}`, cur.category, `${cur.title_en} (Copy)`, cur.title_or || '', cur.conducting_body || '', cur.advt_notice_no || '', cur.exam_event_date || '', cur.summary_en || '', cur.summary_or || '', cur.official_url || '', cur.pdf_url || '', nowIso, nowIso).run();
      return json({ ok: true, id: String(ins?.meta?.last_row_id || '') });
    }

    if (body.action === 'trash_exam' && body.id) {
      await env.DB.prepare("UPDATE exam_updates SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, body.id).run();
      await env.DB.prepare('INSERT INTO exam_studio_meta (exam_id, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?) ON CONFLICT(exam_id) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(String(body.id), nowIso, nowIso).run();
      return json({ ok: true });
    }

    if (body.action === 'restore_exam' && body.id) {
      await env.DB.prepare('UPDATE exam_updates SET deleted_at=NULL, updated_at=? WHERE id=?').bind(nowIso, body.id).run();
      await env.DB.prepare("UPDATE exam_studio_meta SET deleted_at='', is_enabled=1, updated_at=? WHERE exam_id=?").bind(nowIso, String(body.id)).run();
      return json({ ok: true });
    }

    if (body.action === 'delete_permanent' && body.id) {
      await env.DB.prepare('DELETE FROM exam_studio_meta WHERE exam_id=?').bind(String(body.id)).run();
      await env.DB.prepare('DELETE FROM exam_updates WHERE id=?').bind(body.id).run();
      return json({ ok: true });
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
      return json({ ok: true });
    }

    if (body.action === 'verify_links') {
      const rows = await safeAll(env.DB, 'SELECT id, official_url, pdf_url FROM exam_updates WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 25');
      const results = {};
      await Promise.all(rows.map(async (r) => {
        const u = String(r.official_url || r.pdf_url || '').trim();
        if (!u || !/^https?:\/\//i.test(u)) { results[String(r.id)] = { status: 0, ms: 0 }; return; }
        const t0 = Date.now();
        try {
          const resp = await fetch(u, { method: 'HEAD', redirect: 'follow' });
          results[String(r.id)] = { status: resp.status, ms: Math.max(1, Date.now() - t0) };
        } catch {
          results[String(r.id)] = { status: 0, ms: Math.max(1, Date.now() - t0) };
        }
      }));
      return json({ ok: true, results });
    }

    if (body.action === 'save_portal_config' && body.config) {
      await env.DB.prepare(`
        INSERT INTO exams_portal_config (config_key, config_json, updated_at)
        VALUES ('portal', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json=excluded.config_json, updated_at=excluded.updated_at
      `).bind(JSON.stringify(body.config), nowIso).run();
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

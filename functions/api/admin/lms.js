/**
 * Admin-Only D1 CRUD API for Student LMS Manager (v506)
 * Route: /api/admin/lms (GET, POST, DELETE, OPTIONS)
 * Non-destructive CREATE TABLE IF NOT EXISTS — never alters existing Bucket A tables.
 */
import { requireAdmin } from './ai-providers.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export async function ensureLmsSchema(env) {
  if (!env || !env.DB) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS lms_courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      exam_track TEXT DEFAULT 'OSSC / OSSSC',
      module_label TEXT DEFAULT '',
      total_lessons INTEGER DEFAULT 10,
      url TEXT DEFAULT '/study-library/',
      status TEXT DEFAULT 'published',
      sort_order INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS lms_notices (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      body TEXT DEFAULT '',
      category TEXT DEFAULT 'General',
      exam_track TEXT DEFAULT 'All',
      district TEXT DEFAULT 'All',
      publish_date TEXT NOT NULL,
      link_url TEXT DEFAULT '/exam-updates/',
      status TEXT DEFAULT 'published',
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS lms_assignments (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      due_date TEXT NOT NULL,
      event_type TEXT DEFAULT 'assignment',
      exam_track TEXT DEFAULT 'All',
      link_url TEXT DEFAULT '/study-library/',
      status TEXT DEFAULT 'published',
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS lms_resources (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      resource_type TEXT DEFAULT 'material',
      subject TEXT DEFAULT 'General Studies',
      exam_track TEXT DEFAULT 'All',
      duration_marks TEXT DEFAULT '',
      url TEXT DEFAULT '/study-library/',
      status TEXT DEFAULT 'published',
      updated_at TEXT NOT NULL
    )`)
  ]);
}

export async function handleAdminLmsApi(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }
  if (!env || !env.DB) {
    return json({ ok: false, error: 'Database unavailable' }, 500);
  }
  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) {
    return json({ ok: false, error: 'Admin authentication required' }, 401);
  }

  try {
    await ensureLmsSchema(env);
    const url = new URL(request.url);
    const nowIso = new Date().toISOString();

    if (request.method === 'GET') {
      const section = (url.searchParams.get('section') || 'overview').toLowerCase();
      const [cCount, nCount, aCount, rCount, sCount] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS n FROM lms_courses WHERE status = 'published'").first().catch(() => ({ n: 0 })),
        env.DB.prepare("SELECT COUNT(*) AS n FROM lms_notices WHERE status = 'published'").first().catch(() => ({ n: 0 })),
        env.DB.prepare("SELECT COUNT(*) AS n FROM lms_assignments WHERE status = 'published'").first().catch(() => ({ n: 0 })),
        env.DB.prepare("SELECT COUNT(*) AS n FROM lms_resources WHERE status = 'published'").first().catch(() => ({ n: 0 })),
        env.DB.prepare('SELECT COUNT(*) AS n FROM candidates').first().catch(() => ({ n: 0 }))
      ]);

      const stats = {
        students: Number(sCount?.n || 0),
        courses: Number(cCount?.n || 0),
        notices: Number(nCount?.n || 0),
        assignmentsAndTests: Number(aCount?.n || 0) + Number(rCount?.n || 0)
      };

      let items = [];
      if (section === 'courses') {
        const res = await env.DB.prepare('SELECT * FROM lms_courses ORDER BY sort_order ASC, updated_at DESC').all();
        items = res.results || [];
      } else if (section === 'notices') {
        const res = await env.DB.prepare('SELECT * FROM lms_notices ORDER BY publish_date DESC, updated_at DESC').all();
        items = res.results || [];
      } else if (section === 'assignments') {
        const res = await env.DB.prepare('SELECT * FROM lms_assignments ORDER BY due_date ASC, updated_at DESC').all();
        items = res.results || [];
      } else if (section === 'resources') {
        const res = await env.DB.prepare('SELECT * FROM lms_resources ORDER BY updated_at DESC').all();
        items = res.results || [];
      } else if (section === 'students') {
        const res = await env.DB.prepare(
          'SELECT id, full_name, email, phone, district, target_streams FROM candidates ORDER BY rowid DESC LIMIT 200'
        ).all().catch(() => ({ results: [] }));
        items = res.results || [];
      }

      return json({ ok: true, section, stats, items });
    }

    if (request.method === 'POST') {
      const body = await request.json().catch(() => null);
      if (!body || !body.type) return json({ ok: false, error: 'Missing type' }, 400);
      const id = (body.id && String(body.id).trim()) || `${body.type.slice(0, 3)}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const status = body.status === 'draft' ? 'draft' : 'published';

      if (body.type === 'courses') {
        await env.DB.prepare(`
          INSERT INTO lms_courses (id, title, title_or, exam_track, module_label, total_lessons, url, status, sort_order, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title, title_or = excluded.title_or, exam_track = excluded.exam_track,
            module_label = excluded.module_label, total_lessons = excluded.total_lessons,
            url = excluded.url, status = excluded.status, sort_order = excluded.sort_order, updated_at = excluded.updated_at
        `).bind(
          id, String(body.title || '').trim(), String(body.title_or || '').trim(),
          String(body.exam_track || 'OSSC / OSSSC'), String(body.module_label || ''),
          Number(body.total_lessons || 10), String(body.url || '/study-library/'),
          status, Number(body.sort_order || 0), nowIso
        ).run();
        return json({ ok: true, id });
      }

      if (body.type === 'notices') {
        await env.DB.prepare(`
          INSERT INTO lms_notices (id, title, title_or, body, category, exam_track, district, publish_date, link_url, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title, title_or = excluded.title_or, body = excluded.body,
            category = excluded.category, exam_track = excluded.exam_track, district = excluded.district,
            publish_date = excluded.publish_date, link_url = excluded.link_url, status = excluded.status, updated_at = excluded.updated_at
        `).bind(
          id, String(body.title || '').trim(), String(body.title_or || '').trim(),
          String(body.body || ''), String(body.category || 'General'),
          String(body.exam_track || 'All'), String(body.district || 'All'),
          String(body.publish_date || nowIso.slice(0, 10)), String(body.link_url || '/exam-updates/'),
          status, nowIso
        ).run();
        return json({ ok: true, id });
      }

      if (body.type === 'assignments') {
        await env.DB.prepare(`
          INSERT INTO lms_assignments (id, title, title_or, due_date, event_type, exam_track, link_url, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title, title_or = excluded.title_or, due_date = excluded.due_date,
            event_type = excluded.event_type, exam_track = excluded.exam_track,
            link_url = excluded.link_url, status = excluded.status, updated_at = excluded.updated_at
        `).bind(
          id, String(body.title || '').trim(), String(body.title_or || '').trim(),
          String(body.due_date || nowIso.slice(0, 10)), String(body.event_type || 'assignment'),
          String(body.exam_track || 'All'), String(body.link_url || '/study-library/'),
          status, nowIso
        ).run();
        return json({ ok: true, id });
      }

      if (body.type === 'resources') {
        await env.DB.prepare(`
          INSERT INTO lms_resources (id, title, title_or, resource_type, subject, exam_track, duration_marks, url, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title, title_or = excluded.title_or, resource_type = excluded.resource_type,
            subject = excluded.subject, exam_track = excluded.exam_track, duration_marks = excluded.duration_marks,
            url = excluded.url, status = excluded.status, updated_at = excluded.updated_at
        `).bind(
          id, String(body.title || '').trim(), String(body.title_or || '').trim(),
          String(body.resource_type || 'material'), String(body.subject || 'General Studies'),
          String(body.exam_track || 'All'), String(body.duration_marks || ''),
          String(body.url || '/study-library/'), status, nowIso
        ).run();
        return json({ ok: true, id });
      }

      return json({ ok: false, error: 'Unknown type' }, 400);
    }

    if (request.method === 'DELETE') {
      const type = url.searchParams.get('type');
      const id = url.searchParams.get('id');
      const tableMap = {
        courses: 'lms_courses',
        notices: 'lms_notices',
        assignments: 'lms_assignments',
        resources: 'lms_resources'
      };
      const table = tableMap[type];
      if (!table || !id) return json({ ok: false, error: 'Missing type or id' }, 400);
      await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
      return json({ ok: true, deleted: id });
    }

    return json({ ok: false, error: 'Method not allowed' }, 405);
  } catch (err) {
    console.error('Admin LMS API error:', err);
    return json({ ok: false, error: 'LMS API operation failed' }, 500);
  }
}

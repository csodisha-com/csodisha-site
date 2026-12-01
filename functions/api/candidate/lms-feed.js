/**
 * Student LMS Live Feed API (v506)
 * Route: GET /api/candidate/lms-feed
 * Returns published courses, notices, assignments/calendar events, and resources/tests from D1.
 */
import { ensureLmsSchema } from '../admin/lms.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

export async function handleCandidateLmsFeed(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }
  if (!env || !env.DB) {
    return new Response(JSON.stringify({ ok: false, courses: [], notices: [], assignments: [], resources: [] }), {
      status: 200,
      headers: JSON_HEADERS
    });
  }
  try {
    await ensureLmsSchema(env);
    const [courses, notices, assignments, resources] = await Promise.all([
      env.DB.prepare("SELECT * FROM lms_courses WHERE status = 'published' ORDER BY sort_order ASC, updated_at DESC LIMIT 50").all(),
      env.DB.prepare("SELECT * FROM lms_notices WHERE status = 'published' ORDER BY publish_date DESC, updated_at DESC LIMIT 50").all(),
      env.DB.prepare("SELECT * FROM lms_assignments WHERE status = 'published' ORDER BY due_date ASC, updated_at DESC LIMIT 50").all(),
      env.DB.prepare("SELECT * FROM lms_resources WHERE status = 'published' ORDER BY updated_at DESC LIMIT 80").all()
    ]);

    const validRow = (r) => {
      const t = String((r && r.title) || '').trim();
      return t.length >= 3 && !/^(\d{4}-\d{2}-\d{2}|-+|n\/a|null|undefined)$/i.test(t);
    };

    return new Response(JSON.stringify({
      ok: true,
      courses: (courses.results || []).filter(validRow),
      notices: (notices.results || []).filter(validRow),
      assignments: (assignments.results || []).filter(validRow),
      resources: (resources.results || []).filter(validRow)
    }), { status: 200, headers: JSON_HEADERS });
  } catch (err) {
    console.error('Candidate LMS Feed error:', err);
    return new Response(JSON.stringify({ ok: false, courses: [], notices: [], assignments: [], resources: [] }), {
      status: 200,
      headers: JSON_HEADERS
    });
  }
}

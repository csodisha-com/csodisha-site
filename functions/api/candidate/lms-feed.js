/**
 * Student LMS Live Feed API (v557)
 * Route: GET /api/candidate/lms-feed
 * Returns published courses, notices, assignments/calendar events, resources/tests,
 * AND for authenticated candidates: personalized `candidate_preferences` (mentor banner,
 * exam track, district, language) and `candidate_direct_materials` from D1.
 */
import { ensureLmsSchema } from '../admin/lms.js';
import { getSessionFromRequest } from '../auth/_utils.js';
import { ensureCandidateManagerSchema } from '../admin/candidate-manager.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

export async function handleCandidateLmsFeed(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }
  if (!env || !env.DB) {
    return new Response(JSON.stringify({ ok: false, courses: [], notices: [], assignments: [], resources: [], studentPreferences: null, directMaterials: [] }), {
      status: 200,
      headers: JSON_HEADERS
    });
  }
  try {
    await ensureLmsSchema(env);
    await ensureCandidateManagerSchema(env.DB);
    const session = await getSessionFromRequest(request, env).catch(() => null);

    let studentPreferences = null;
    let directMaterials = [];
    if (session && session.email) {
      const email = String(session.email).trim().toLowerCase();
      const candRow = await env.DB.prepare('SELECT COALESCE(account_locked, 0) AS locked FROM candidates WHERE LOWER(email) = ? LIMIT 1')
        .bind(email).first().catch(() => null);
      if (candRow && Number(candRow.locked) === 1) {
        return new Response(JSON.stringify({ ok: false, blocked: true, error: 'Account suspended. Contact CSOdisha Student Helpdesk.' }), {
          status: 403,
          headers: JSON_HEADERS
        });
      }
      const [prefRow, matRes] = await Promise.all([
        env.DB.prepare('SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ? LIMIT 1').bind(email).first().catch(() => null),
        env.DB.prepare('SELECT * FROM candidate_direct_materials WHERE LOWER(candidate_email) = ? ORDER BY created_at DESC LIMIT 40').bind(email).all().catch(() => ({ results: [] }))
      ]);
      studentPreferences = prefRow || null;
      directMaterials = Array.isArray(matRes?.results) ? matRes.results : [];
    }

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
      resources: (resources.results || []).filter(validRow),
      studentPreferences,
      directMaterials
    }), { status: 200, headers: JSON_HEADERS });
  } catch (err) {
    console.error('Candidate LMS Feed error:', err);
    return new Response(JSON.stringify({ ok: false, courses: [], notices: [], assignments: [], resources: [], studentPreferences: null, directMaterials: [] }), {
      status: 200,
      headers: JSON_HEADERS
    });
  }
}

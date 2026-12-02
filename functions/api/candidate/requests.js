/**
 * Candidate Guidance Hub — Requests/Messaging Desk, Syllabus Tracker, Mistake Log & Application Pipeline (v564)
 * Authenticated routes (guarded by requireCandidateSession -> HTTP 401 JSON unauthenticated):
 *   GET/POST /api/candidate/requests          (Direct-to-Admin Book/PYQ/Content Requests & 2-Way Threads)
 *   POST     /api/candidate/syllabus-toggle   (Unit status cycling + spaced-repetition review + Sunday Rebalancer)
 *   POST     /api/candidate/mistake-log       (Add / delete / list Concept Gap, Calculation, Misread, Time Pressure)
 *   POST     /api/candidate/application-stage (Saved -> Applied -> Admit Card -> Exam Given -> Answer Key -> DV -> Result)
 *
 * Strictly non-destructive idempotent D1 schema creation + DPDP privacy reminder.
 */

import {
  ensureOnboardingArchitectSchema,
  requireCandidateSession
} from './onboarding-design.js';
import { formatIstTimestamp } from '../../_lib/security-waf-v556.js';

const NO_STORE_JSON = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const MAX_REQUESTS_PER_DAY = 5;
export const DPDP_NO_AADHAAR_REMINDER = 'DPDP Rules 2025 Privacy Reminder: Never share Aadhaar number, PAN, bank details, OTPs, or passwords in messages.';

const VALID_SYLLABUS_STATUSES = ['new', 'in_progress', 'practised', 'exam_ready'];
const REVIEW_OFFSET_DAYS = { new: 1, in_progress: 3, practised: 7, exam_ready: 14 };
const VALID_ERROR_TYPES = ['Concept Gap', 'Calculation', 'Misread', 'Time Pressure'];
const VALID_APP_STAGES = ['saved', 'applied', 'admit_card', 'exam_given', 'answer_key', 'dv', 'result'];
const VALID_REQUEST_TYPES = ['book_request', 'pyq_request', 'guidance_query', 'notice_correction'];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE_JSON });
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const r = await stmt.all();
    return Array.isArray(r?.results) ? r.results : [];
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

function addDaysIsoUtc(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + Math.max(1, Number(days || 1)));
  return d.toISOString().slice(0, 10);
}

let _v564SchemaReady = null;
export async function ensureGuidanceHubV564Schema(db) {
  if (!db) return;
  if (!_v564SchemaReady) {
    _v564SchemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_syllabus_progress (
          candidate_id TEXT NOT NULL,
          track_slug TEXT NOT NULL,
          unit_key TEXT NOT NULL,
          status TEXT DEFAULT 'new',
          next_review_at TEXT DEFAULT '',
          updated_at TEXT NOT NULL,
          PRIMARY KEY (candidate_id, track_slug, unit_key)
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_mistake_log (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          track_slug TEXT DEFAULT '',
          subject TEXT NOT NULL,
          error_type TEXT NOT NULL,
          note TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_cand_mistake_cid ON candidate_mistake_log(candidate_id, created_at DESC)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_applications (
          candidate_id TEXT NOT NULL,
          item_id TEXT NOT NULL,
          title TEXT NOT NULL,
          stage TEXT DEFAULT 'saved',
          exam_date TEXT DEFAULT '',
          updated_at TEXT NOT NULL,
          PRIMARY KEY (candidate_id, item_id)
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS curated_references (
          id TEXT PRIMARY KEY,
          domain TEXT DEFAULT 'Competitive & Govt',
          track_slug TEXT DEFAULT '',
          subject TEXT DEFAULT '',
          ref_type TEXT NOT NULL,
          title TEXT NOT NULL,
          url TEXT NOT NULL,
          author_or_channel TEXT DEFAULT '',
          language_mode TEXT DEFAULT 'bilingual',
          verified_by_admin INTEGER DEFAULT 1,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_curated_refs_track ON curated_references(track_slug, ref_type)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_requests (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          request_type TEXT NOT NULL,
          track_slug TEXT DEFAULT '',
          subject_or_book TEXT NOT NULL,
          details TEXT DEFAULT '',
          status TEXT DEFAULT 'submitted',
          unread_by_student INTEGER DEFAULT 0,
          unread_by_admin INTEGER DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_cand_req_cid ON candidate_requests(candidate_id, updated_at DESC)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_messages (
          id TEXT PRIMARY KEY,
          request_id TEXT NOT NULL,
          sender_role TEXT NOT NULL,
          body TEXT NOT NULL,
          attachment_type TEXT DEFAULT '',
          attachment_ref TEXT DEFAULT '',
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_cand_msg_req ON candidate_messages(request_id, created_at ASC)`)
      ]);

      // v566 idempotent column extensions (zero data loss)
      const sylInfo = await db.prepare('PRAGMA table_info(candidate_syllabus_progress)').all().catch(() => ({ results: [] }));
      const sylCols = new Set((sylInfo?.results || []).map((r) => String(r.name || '').trim()));
      if (!sylCols.has('personal_note')) {
        await db.prepare("ALTER TABLE candidate_syllabus_progress ADD COLUMN personal_note TEXT DEFAULT ''").run().catch(() => {});
      }

      const refInfo = await db.prepare('PRAGMA table_info(curated_references)').all().catch(() => ({ results: [] }));
      const refCols = new Set((refInfo?.results || []).map((r) => String(r.name || '').trim()));
      if (!refCols.has('thumbnail_url')) {
        await db.prepare("ALTER TABLE curated_references ADD COLUMN thumbnail_url TEXT DEFAULT ''").run().catch(() => {});
      }
    })().catch((e) => { _v564SchemaReady = null; throw e; });
  }
  await _v564SchemaReady;
}

// ---------------------------------------------------------------------------
// GET/POST /api/candidate/requests
// ---------------------------------------------------------------------------
export async function handleCandidateRequests(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  await ensureGuidanceHubV564Schema(env.DB);

  const loadThreads = async () => {
    const reqs = await safeAll(
      env.DB,
      'SELECT * FROM candidate_requests WHERE candidate_id = ? ORDER BY updated_at DESC LIMIT 30',
      [auth.candidateId]
    );
    if (!reqs.length) return { requests: [], unreadCount: 0 };
    const msgs = await safeAll(
      env.DB,
      `SELECT m.* FROM candidate_messages m
       INNER JOIN candidate_requests r ON r.id = m.request_id
       WHERE r.candidate_id = ?
       ORDER BY m.created_at ASC LIMIT 200`,
      [auth.candidateId]
    );
    const byReq = new Map();
    for (const m of msgs) {
      if (!byReq.has(m.request_id)) byReq.set(m.request_id, []);
      byReq.get(m.request_id).push(m);
    }
    let unreadCount = 0;
    const enriched = reqs.map((r) => {
      if (Number(r.unread_by_student || 0) === 1) unreadCount += 1;
      return { ...r, messages: byReq.get(r.id) || [] };
    });
    return { requests: enriched, unreadCount };
  };

  if (request.method === 'GET') {
    const { requests, unreadCount } = await loadThreads();
    return json({ ok: true, requests, unreadCount, privacyReminder: DPDP_NO_AADHAAR_REMINDER });
  }

  if (request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || 'create').trim().toLowerCase();
    const nowIso = new Date().toISOString();

    if (action === 'create') {
      const istDayPrefix = formatIstTimestamp().slice(0, 10);
      const todayRows = await safeAll(
        env.DB,
        'SELECT id FROM candidate_requests WHERE candidate_id = ? AND substr(created_at, 1, 10) = ?',
        [auth.candidateId, nowIso.slice(0, 10)]
      );
      if (todayRows.length >= MAX_REQUESTS_PER_DAY) {
        return json({ ok: false, error: `Daily request limit (${MAX_REQUESTS_PER_DAY}/day on ${istDayPrefix}) reached. Please reply inside an existing thread.` }, 429);
      }

      const requestType = VALID_REQUEST_TYPES.includes(String(body.request_type || '')) ? String(body.request_type) : 'book_request';
      const subjectOrBook = String(body.subject_or_book || '').replace(/[<>]/g, '').trim().slice(0, 160);
      const details = String(body.details || '').replace(/[<>]/g, '').trim().slice(0, 1200);
      const trackSlug = String(body.track_slug || '').replace(/[<>]/g, '').trim().slice(0, 80);
      if (!subjectOrBook) return json({ ok: false, error: 'Please specify the book, PYQ, subject, or query title.' }, 400);

      // Redact any accidental 12-digit Aadhaar-like sequence
      const safeDetails = details.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED-ID]');
      const prefs = await safeFirst(env.DB, 'SELECT qualification, category, state_ut, home_district, exam_track, age_years FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
      const profileTag = prefs
        ? `[Profile: ${prefs.exam_track || trackSlug || 'General'} · ${prefs.qualification || 'Aspirant'} · ${prefs.category || 'UR'} · ${prefs.home_district || 'Odisha'}, ${prefs.state_ut || 'Odisha'}]`
        : `[Profile: ${auth.district || 'Odisha'}]`;

      const reqId = `creq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const msgId = `cmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const firstBody = safeDetails ? `${safeDetails}\n\n${profileTag}` : `${subjectOrBook}\n\n${profileTag}`;

      await env.DB.batch([
        env.DB.prepare(`
          INSERT INTO candidate_requests (
            id, candidate_id, request_type, track_slug, subject_or_book, details,
            status, unread_by_student, unread_by_admin, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'submitted', 0, 1, ?, ?)
        `).bind(reqId, auth.candidateId, requestType, trackSlug || (prefs?.exam_track || ''), subjectOrBook, safeDetails, nowIso, nowIso),
        env.DB.prepare(`
          INSERT INTO candidate_messages (id, request_id, sender_role, body, attachment_type, attachment_ref, created_at)
          VALUES (?, ?, 'student', ?, '', '', ?)
        `).bind(msgId, reqId, firstBody, nowIso)
      ]);

      const { requests, unreadCount } = await loadThreads();
      return json({ ok: true, id: reqId, requests, unreadCount, privacyReminder: DPDP_NO_AADHAAR_REMINDER });
    }

    if (action === 'reply') {
      const requestId = String(body.request_id || '').trim();
      const rawMsg = String(body.body || '').replace(/[<>]/g, '').trim().slice(0, 1200);
      if (!requestId || !rawMsg) return json({ ok: false, error: 'request_id and message body are required.' }, 400);
      const owned = await safeFirst(env.DB, 'SELECT id FROM candidate_requests WHERE id = ? AND candidate_id = ?', [requestId, auth.candidateId]);
      if (!owned) return json({ ok: false, error: 'Request thread not found.' }, 404);

      const safeMsg = rawMsg.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED-ID]');
      const msgId = `cmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.batch([
        env.DB.prepare(`
          INSERT INTO candidate_messages (id, request_id, sender_role, body, attachment_type, attachment_ref, created_at)
          VALUES (?, ?, 'student', ?, '', '', ?)
        `).bind(msgId, requestId, safeMsg, nowIso),
        env.DB.prepare('UPDATE candidate_requests SET unread_by_admin = 1, unread_by_student = 0, updated_at = ? WHERE id = ?')
          .bind(nowIso, requestId)
      ]);
      const { requests, unreadCount } = await loadThreads();
      return json({ ok: true, requests, unreadCount });
    }

    if (action === 'mark_read') {
      const requestId = String(body.request_id || '').trim();
      if (requestId) {
        await env.DB.prepare('UPDATE candidate_requests SET unread_by_student = 0 WHERE id = ? AND candidate_id = ?')
          .bind(requestId, auth.candidateId).run();
      } else {
        await env.DB.prepare('UPDATE candidate_requests SET unread_by_student = 0 WHERE candidate_id = ?')
          .bind(auth.candidateId).run();
      }
      const { requests, unreadCount } = await loadThreads();
      return json({ ok: true, requests, unreadCount });
    }

    return json({ ok: false, error: `Unknown requests action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

// ---------------------------------------------------------------------------
// POST /api/candidate/syllabus-toggle
// ---------------------------------------------------------------------------
export async function handleCandidateSyllabusToggle(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureGuidanceHubV564Schema(env.DB);
  const body = await request.json().catch(() => ({}));
  const nowIso = new Date().toISOString();

  const items = Array.isArray(body.items) && body.items.length
    ? body.items.slice(0, 40)
    : (body.unit_key ? [{
        track_slug: body.track_slug || 'default',
        unit_key: body.unit_key,
        status: body.status,
        next_review_at: body.next_review_at,
        personal_note: body.personal_note
      }] : []);

  if (!items.length) return json({ ok: false, error: 'unit_key is required.' }, 400);

  const stmts = [];
  for (const it of items) {
    const trackSlug = String(it.track_slug || 'default').trim().slice(0, 80);
    const unitKey = String(it.unit_key || '').trim().slice(0, 80);
    if (!unitKey) continue;
    const hasStatus = VALID_SYLLABUS_STATUSES.includes(String(it.status || ''));
    const status = hasStatus ? String(it.status) : 'in_progress';
    const nextReview = /^\d{4}-\d{2}-\d{2}$/.test(String(it.next_review_at || ''))
      ? String(it.next_review_at).slice(0, 10)
      : addDaysIsoUtc(REVIEW_OFFSET_DAYS[status] || 3);
    const hasNote = it.personal_note !== undefined;
    const cleanNote = hasNote ? String(it.personal_note || '').replace(/[<>]/g, '').trim().slice(0, 500) : '';

    if (hasNote && !hasStatus) {
      stmts.push(
        env.DB.prepare(`
          INSERT INTO candidate_syllabus_progress (candidate_id, track_slug, unit_key, status, next_review_at, personal_note, updated_at)
          VALUES (?, ?, ?, 'in_progress', ?, ?, ?)
          ON CONFLICT(candidate_id, track_slug, unit_key) DO UPDATE SET
            personal_note = excluded.personal_note,
            updated_at = excluded.updated_at
        `).bind(auth.candidateId, trackSlug, unitKey, nextReview, cleanNote, nowIso)
      );
    } else if (hasNote) {
      stmts.push(
        env.DB.prepare(`
          INSERT INTO candidate_syllabus_progress (candidate_id, track_slug, unit_key, status, next_review_at, personal_note, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(candidate_id, track_slug, unit_key) DO UPDATE SET
            status = excluded.status,
            next_review_at = excluded.next_review_at,
            personal_note = excluded.personal_note,
            updated_at = excluded.updated_at
        `).bind(auth.candidateId, trackSlug, unitKey, status, nextReview, cleanNote, nowIso)
      );
    } else {
      stmts.push(
        env.DB.prepare(`
          INSERT INTO candidate_syllabus_progress (candidate_id, track_slug, unit_key, status, next_review_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(candidate_id, track_slug, unit_key) DO UPDATE SET
            status = excluded.status,
            next_review_at = excluded.next_review_at,
            updated_at = excluded.updated_at
        `).bind(auth.candidateId, trackSlug, unitKey, status, nextReview, nowIso)
      );
    }
  }
  if (stmts.length) await env.DB.batch(stmts);

  const syllabusProgress = await safeAll(
    env.DB,
    "SELECT track_slug, unit_key, status, next_review_at, COALESCE(personal_note, '') AS personal_note, updated_at FROM candidate_syllabus_progress WHERE candidate_id = ? ORDER BY updated_at DESC LIMIT 120",
    [auth.candidateId]
  );

  return json({ ok: true, syllabusProgress });
}

// ---------------------------------------------------------------------------
// POST /api/candidate/mistake-log
// ---------------------------------------------------------------------------
export async function handleCandidateMistakeLog(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureGuidanceHubV564Schema(env.DB);
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || 'add').trim().toLowerCase();
  const nowIso = new Date().toISOString();

  if (action === 'add') {
    const subject = String(body.subject || 'General').replace(/[<>]/g, '').trim().slice(0, 80);
    const errorType = VALID_ERROR_TYPES.includes(String(body.error_type || '')) ? String(body.error_type) : 'Concept Gap';
    const note = String(body.note || '').replace(/[<>]/g, '').trim().slice(0, 400);
    const trackSlug = String(body.track_slug || '').trim().slice(0, 80);
    if (!note) return json({ ok: false, error: 'Mistake note is required.' }, 400);
    const id = `mst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    await env.DB.prepare(`
      INSERT INTO candidate_mistake_log (id, candidate_id, track_slug, subject, error_type, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(id, auth.candidateId, trackSlug, subject, errorType, note, nowIso).run();
  } else if (action === 'delete' && body.id) {
    await env.DB.prepare('DELETE FROM candidate_mistake_log WHERE id = ? AND candidate_id = ?')
      .bind(String(body.id), auth.candidateId).run();
  }

  const mistakeLog = await safeAll(
    env.DB,
    'SELECT id, track_slug, subject, error_type, note, created_at FROM candidate_mistake_log WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 40',
    [auth.candidateId]
  );

  return json({ ok: true, mistakeLog });
}

// ---------------------------------------------------------------------------
// POST /api/candidate/application-stage
// ---------------------------------------------------------------------------
export async function handleCandidateApplicationStage(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureGuidanceHubV564Schema(env.DB);
  const body = await request.json().catch(() => ({}));
  const itemId = String(body.item_id || '').trim().slice(0, 100);
  if (!itemId) return json({ ok: false, error: 'item_id is required.' }, 400);

  if (body.action === 'remove') {
    await env.DB.prepare('DELETE FROM candidate_applications WHERE candidate_id = ? AND item_id = ?')
      .bind(auth.candidateId, itemId).run();
  } else {
    const title = String(body.title || 'Tracked Recruitment Drive').replace(/[<>]/g, '').trim().slice(0, 180);
    const stage = VALID_APP_STAGES.includes(String(body.stage || '')) ? String(body.stage) : 'saved';
    const examDate = /^\d{4}-\d{2}-\d{2}/.test(String(body.exam_date || '')) ? String(body.exam_date).slice(0, 10) : '';
    const nowIso = new Date().toISOString();
    await env.DB.prepare(`
      INSERT INTO candidate_applications (candidate_id, item_id, title, stage, exam_date, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(candidate_id, item_id) DO UPDATE SET
        title = excluded.title,
        stage = excluded.stage,
        exam_date = CASE WHEN excluded.exam_date != '' THEN excluded.exam_date ELSE candidate_applications.exam_date END,
        updated_at = excluded.updated_at
    `).bind(auth.candidateId, itemId, title, stage, examDate, nowIso).run();
  }

  const applications = await safeAll(
    env.DB,
    'SELECT item_id, title, stage, exam_date, updated_at FROM candidate_applications WHERE candidate_id = ? ORDER BY updated_at DESC LIMIT 40',
    [auth.candidateId]
  );

  return json({ ok: true, applications });
}

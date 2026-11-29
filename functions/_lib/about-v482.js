// v482 About, Trust, Editorial & Statutory Compliance Desk — Public & Admin Grievance Engine
// Strict CSP, DPDP Rules 2025 / IT Rules 2021 (24h ack + 15-day statutory SLA), zero Bucket A mutations.
import { HttpError, json, readJson } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';

export const ABOUT_SLUGS = [
  'editorial-policy',
  'disclaimer',
  'privacy-policy',
  'terms',
  'contact',
  'advertise'
];

const CATEGORIES = new Set(['general', 'editorial', 'dpdp-grievance', 'it-rules-takedown', 'partnership']);
const STATUSES = new Set(['acknowledged', 'in-review', 'resolved', 'closed']);

let schemaReady = false;
const RATE_BUCKETS = new Map();

async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input || ''));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function makeTicketCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(6);
  crypto.getRandomValues(arr);
  let out = 'CSO-G';
  for (let i = 0; i < arr.length; i += 1) out += chars[arr[i] % chars.length];
  return out;
}

async function checkRateLimit(request, action, maxHits, windowMs) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'local';
  const key = action + ':' + (await sha256Hex(ip + ':cso-v482')).slice(0, 16);
  const now = Date.now();
  const prev = (RATE_BUCKETS.get(key) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxHits) return false;
  prev.push(now);
  RATE_BUCKETS.set(key, prev);
  if (RATE_BUCKETS.size > 1500) {
    for (const [k, v] of RATE_BUCKETS.entries()) {
      if (!v.length || now - v[v.length - 1] > windowMs) RATE_BUCKETS.delete(k);
    }
  }
  return true;
}

export async function ensureAboutV482Schema(db) {
  if (schemaReady || !db) return;
  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS grievance_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_code TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'editorial', 'dpdp-grievance', 'it-rules-takedown', 'partnership')),
      sender_name TEXT NOT NULL,
      sender_email TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      details TEXT NOT NULL,
      target_url TEXT NOT NULL DEFAULT '',
      dpdp_consent INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'acknowledged' CHECK (status IN ('acknowledged', 'in-review', 'resolved', 'closed')),
      admin_response TEXT NOT NULL DEFAULT '',
      acknowledged_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`).run();
    schemaReady = true;
  } catch (_) {}
}

async function safeCount(db, sql) {
  try {
    const row = await db.prepare(sql).first();
    return Number(row?.cnt || 0);
  } catch (_) {
    return 0;
  }
}

function enrichSla(row) {
  const createdMs = Date.parse(String(row.created_at || '').replace(' ', 'T') + (String(row.created_at || '').includes('T') ? '' : 'Z')) || Date.now();
  const ackMs = Date.parse(String(row.acknowledged_at || row.created_at || '').replace(' ', 'T') + (String(row.acknowledged_at || '').includes('T') ? '' : 'Z')) || createdMs;
  const dueMs = createdMs + 15 * 24 * 60 * 60 * 1000;
  const daysLeft = Math.ceil((dueMs - Date.now()) / (24 * 60 * 60 * 1000));
  const ackHours = Math.max(0, Number(((ackMs - createdMs) / 3600000).toFixed(1)));
  return {
    ...row,
    sla_ack_hours: ackHours,
    sla_ack_met: ackHours <= 24,
    sla_due_at: new Date(dueMs).toISOString().slice(0, 10),
    sla_days_remaining: ['resolved', 'closed'].includes(row.status) ? 0 : daysLeft,
    sla_overdue: !['resolved', 'closed'].includes(row.status) && daysLeft < 0
  };
}

export async function handlePublicAboutV482Api(request, env, sub) {
  await ensureAboutV482Schema(env.DB);
  const url = new URL(request.url);
  const route = String(sub || '').replace(/^\/+|\/+$/g, '').toLowerCase();
  const method = request.method.toUpperCase();

  // 1. GET /api/public/about/stats — Live D1 Transparency Stats Strip
  if (route === 'stats' && (method === 'GET' || method === 'HEAD')) {
    const [jobs, schemes, examUpdates, studyResources, districts, resolvedCorrections, communityPosts] = await Promise.all([
      safeCount(env.DB, "SELECT COUNT(*) AS cnt FROM job_articles WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')"),
      safeCount(env.DB, "SELECT COUNT(*) AS cnt FROM scheme_articles WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')"),
      safeCount(env.DB, "SELECT COUNT(*) AS cnt FROM exam_updates WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')"),
      safeCount(env.DB, "SELECT COUNT(*) AS cnt FROM informative_guides WHERE (deleted_at IS NULL OR deleted_at = '')"),
      safeCount(env.DB, 'SELECT COUNT(*) AS cnt FROM odisha_districts WHERE deleted_at IS NULL'),
      safeCount(env.DB, "SELECT COUNT(*) AS cnt FROM citizen_corrections WHERE status = 'resolved'"),
      safeCount(env.DB, "SELECT COUNT(*) AS cnt FROM community_posts WHERE status = 'approved' AND deleted_at IS NULL")
    ]);
    return json({
      ok: true,
      stats: {
        jobs,
        schemes,
        exam_updates: examUpdates,
        study_resources: studyResources,
        utilities: 24,
        districts: districts || 30,
        blocks: 314,
        resolved_corrections: resolvedCorrections,
        community_posts: communityPosts
      },
      generated_at: new Date().toISOString()
    });
  }

  // 2. POST /api/public/about/contact — Contact & Statutory Grievance Submission (CSO-G*)
  if (route === 'contact' && method === 'POST') {
    if (!(await checkRateLimit(request, 'about-contact', 6, 15 * 60 * 1000))) {
      return json({ ok: false, error: 'Too many submissions. Please wait a few minutes before submitting another ticket.' }, 429, { 'Cache-Control': 'no-store, max-age=0' });
    }
    const body = await readJson(request);
    if (body.dpdp_consent !== true) {
      return json({ ok: false, error: 'Explicit DPDP Rules 2025 consent (dpdp_consent: true) is required to log your contact or grievance ticket.' }, 400, { 'Cache-Control': 'no-store, max-age=0' });
    }
    const rawCat = String(body.category || 'general').trim().toLowerCase();
    const category = CATEGORIES.has(rawCat) ? rawCat : 'general';
    const sender_name = String(body.sender_name || '').trim().slice(0, 80);
    const sender_email = String(body.sender_email || '').trim().slice(0, 140);
    const subject = String(body.subject || '').trim().slice(0, 180);
    const details = String(body.details || '').trim().slice(0, 3000);
    const target_url = String(body.target_url || '').trim().slice(0, 300);

    if (sender_name.length < 2 || subject.length < 5 || details.length < 15) {
      return json({ ok: false, error: 'Please enter your name (min 2 chars), subject (min 5 chars), and detailed description (min 15 chars).' }, 400, { 'Cache-Control': 'no-store, max-age=0' });
    }
    if (sender_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender_email)) {
      return json({ ok: false, error: 'Please provide a valid email address or leave email blank.' }, 400, { 'Cache-Control': 'no-store, max-age=0' });
    }

    const ticket_code = makeTicketCode();
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO grievance_tickets (
        ticket_code, category, sender_name, sender_email, subject, details, target_url,
        dpdp_consent, status, admin_response, acknowledged_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'acknowledged', '', ?, ?)`
    ).bind(ticket_code, category, sender_name, sender_email, subject, details, target_url, nowIso, nowIso).run();

    return json({
      ok: true,
      ticket_code,
      category,
      status: 'acknowledged',
      acknowledged_at: nowIso,
      sla_ack_hours: 24,
      sla_resolution_days: 15,
      message: 'Grievance / contact ticket acknowledged under IT Rules 2021 & DPDP Rules 2025. Save your CSO-G* Ticket ID to track status.'
    }, 201, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 3. GET /api/public/about/tickets — Zero-login status-only lookup (zero private email/details exposed)
  if (route === 'tickets' && (method === 'GET' || method === 'HEAD')) {
    const raw = (url.searchParams.get('codes') || url.searchParams.get('code') || '').trim();
    const codes = raw.split(',').map((s) => s.trim().toUpperCase()).filter((s) => /^CSO-G[A-Z0-9]{4,10}$/.test(s)).slice(0, 20);
    if (!codes.length) return json({ ok: true, tickets: [] }, 200, { 'Cache-Control': 'no-store, max-age=0' });
    const ph = codes.map(() => '?').join(',');
    const rows = (await env.DB.prepare(
      `SELECT ticket_code, category, subject, status, admin_response, acknowledged_at, resolved_at, created_at
       FROM grievance_tickets WHERE ticket_code IN (${ph}) ORDER BY created_at DESC`
    ).bind(...codes).all()).results || [];
    return json({ ok: true, tickets: rows.map(enrichSla) }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  }

  return json({ ok: false, error: 'Unknown public about endpoint.' }, 404);
}

export async function handleAdminAboutGrievancesApi(request, env, ctx, sub) {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureAboutV482Schema(env.DB);

  const url = new URL(request.url);
  const idPart = String(sub || '').replace(/^\/+|\/+$/g, '').split('/')[0] || '';

  if (method === 'GET') {
    const status = (url.searchParams.get('status') || '').trim().toLowerCase();
    const category = (url.searchParams.get('category') || '').trim().toLowerCase();
    const where = ['1 = 1'];
    const binds = [];
    if (STATUSES.has(status)) { where.push('status = ?'); binds.push(status); }
    if (CATEGORIES.has(category)) { where.push('category = ?'); binds.push(category); }
    const rows = (await env.DB.prepare(
      `SELECT id, ticket_code, category, sender_name, sender_email, subject, details, target_url,
       dpdp_consent, status, admin_response, acknowledged_at, resolved_at, created_at
       FROM grievance_tickets WHERE ${where.join(' AND ')}
       ORDER BY CASE WHEN status IN ('acknowledged','in-review') THEN 0 ELSE 1 END, created_at DESC LIMIT 200`
    ).bind(...binds).all()).results || [];
    return json({ ok: true, items: rows.map(enrichSla) });
  }

  if (method === 'PUT' || method === 'PATCH') {
    const body = await readJson(request);
    const id = Number(idPart || body.id || 0);
    if (!id) throw new HttpError(400, 'VALIDATION_ERROR', 'Grievance ticket id required');
    const st = STATUSES.has(String(body.status || '').toLowerCase()) ? String(body.status).toLowerCase() : 'in-review';
    const resp = String(body.admin_response || '').trim().slice(0, 2000);
    const setResolved = (st === 'resolved' || st === 'closed') ? new Date().toISOString() : null;
    await env.DB.prepare(
      'UPDATE grievance_tickets SET status = ?, admin_response = ?, resolved_at = COALESCE(?, resolved_at) WHERE id = ?'
    ).bind(st, resp, setResolved, id).run();
    await audit(env, request, actor, 'about.grievance.update', 'grievance_tickets', String(id), { status: st });
    await invalidateAllPublicCaches(request);
    return json({ ok: true, id, status: st });
  }

  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
}

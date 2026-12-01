// v480 Community & Citizen Desk — Public + Admin Studio D1 Engine
// Strictly additive schema ensure, IP-hash rate limiting, PII scrubber, DPDP 2025 itemized consent & erasure.
import { HttpError, json, readJson } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';

export const COMMUNITY_SLUGS = [
  'join',
  'ask-doubt',
  'exam-reviews',
  'success-stories',
  'report-correction',
  'channels'
];

const POST_TYPES = new Set(['doubt', 'review', 'story', 'logistics']);
const ISSUE_TYPES = new Set(['outdated-date', 'broken-link', 'wrong-eligibility', 'pdf-error', 'other']);
const CAT_CODES = new Set(['UR', 'SEBC', 'SC', 'ST', 'EWS', 'PwD', '']);

let schemaReady = false;
const RATE_BUCKETS = new Map();

async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input || ''));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken(bytesLen = 24) {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function makeTicketCode(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(6);
  crypto.getRandomValues(arr);
  let out = prefix;
  for (let i = 0; i < arr.length; i += 1) out += chars[arr[i] % chars.length];
  return out;
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'post';
}

export function scrubPii(raw) {
  let text = String(raw || '').trim();
  let flagged = false;
  // Mask 12-digit Aadhaar-like numbers
  if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text)) {
    flagged = true;
    text = text.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED-ID]');
  }
  // Mask 10-digit Indian mobile numbers (+91 / 0 prefix optional)
  if (/(?:\+?91[\s-]?)?\b[6-9]\d{9}\b/.test(text)) {
    flagged = true;
    text = text.replace(/(?:\+?91[\s-]?)?\b[6-9]\d{9}\b/g, '[REDACTED-PHONE]');
  }
  // Mask email addresses
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text)) {
    flagged = true;
    text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED-EMAIL]');
  }
  return { text, flagged };
}

async function checkRateLimit(request, action, maxHits, windowMs) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'local';
  const key = action + ':' + (await sha256Hex(ip + ':cso-v480')).slice(0, 16);
  const now = Date.now();
  const prev = (RATE_BUCKETS.get(key) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxHits) return false;
  prev.push(now);
  RATE_BUCKETS.set(key, prev);
  if (RATE_BUCKETS.size > 2000) {
    for (const [k, v] of RATE_BUCKETS.entries()) {
      if (!v.length || now - v[v.length - 1] > windowMs) RATE_BUCKETS.delete(k);
    }
  }
  return true;
}

export async function ensureCommunityV480Schema(db) {
  if (schemaReady || !db) return;
  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS community_posts (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      author_user_id TEXT NOT NULL DEFAULT '',
      author_display_name TEXT NOT NULL DEFAULT 'Odisha Aspirant',
      post_type TEXT NOT NULL DEFAULT 'doubt',
      district_tag TEXT NOT NULL DEFAULT '',
      exam_tag TEXT NOT NULL DEFAULT '',
      title_en TEXT NOT NULL DEFAULT '',
      body_en TEXT NOT NULL DEFAULT '',
      moderation_status TEXT NOT NULL DEFAULT 'published',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`).run();

    const info = await db.prepare('PRAGMA table_info(community_posts)').all();
    const cols = new Set((info.results || []).map((r) => String(r.name)));
    const additive = [
      ['ticket_code', "TEXT NOT NULL DEFAULT ''"],
      ['lang', "TEXT NOT NULL DEFAULT 'en'"],
      ['district_slug', "TEXT NOT NULL DEFAULT ''"],
      ['author_name', "TEXT NOT NULL DEFAULT 'Odisha Aspirant'"],
      ['title', "TEXT NOT NULL DEFAULT ''"],
      ['body', "TEXT NOT NULL DEFAULT ''"],
      ['shift_label', "TEXT NOT NULL DEFAULT ''"],
      ['exam_date', "TEXT NOT NULL DEFAULT ''"],
      ['category_code', "TEXT NOT NULL DEFAULT ''"],
      ['toughest_section', "TEXT NOT NULL DEFAULT ''"],
      ['difficulty_rating', 'INTEGER NOT NULL DEFAULT 3'],
      ['good_attempts', 'INTEGER NOT NULL DEFAULT 0'],
      ['status', "TEXT NOT NULL DEFAULT 'approved'"],
      ['is_district_helper', 'INTEGER NOT NULL DEFAULT 0'],
      ['helper_district', "TEXT NOT NULL DEFAULT ''"],
      ['upvotes', 'INTEGER NOT NULL DEFAULT 0'],
      ['admin_reply', "TEXT NOT NULL DEFAULT ''"],
      ['replied_by', "TEXT NOT NULL DEFAULT ''"],
      ['deleted_at', 'TEXT']
    ];
    for (const [name, def] of additive) {
      if (!cols.has(name)) {
        try { await db.prepare(`ALTER TABLE community_posts ADD COLUMN ${name} ${def}`).run(); } catch (_) {}
      }
    }

    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS community_replies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id TEXT NOT NULL,
        author_name TEXT NOT NULL DEFAULT 'Odisha Aspirant',
        is_official INTEGER NOT NULL DEFAULT 0,
        body TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        deleted_at TEXT
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS citizen_corrections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_code TEXT NOT NULL UNIQUE,
        page_url TEXT NOT NULL DEFAULT '',
        issue_type TEXT NOT NULL DEFAULT 'outdated-date',
        details TEXT NOT NULL,
        contact_optional TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'open',
        admin_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS community_channels (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        platform TEXT NOT NULL DEFAULT 'telegram',
        region_or_exam TEXT NOT NULL DEFAULT 'All Odisha',
        title_en TEXT NOT NULL,
        title_or TEXT NOT NULL DEFAULT '',
        handle_or_url TEXT NOT NULL UNIQUE,
        member_badge TEXT NOT NULL DEFAULT 'Verified Channel',
        is_verified INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 10,
        deleted_at TEXT
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS community_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        display_name TEXT NOT NULL,
        district_slug TEXT NOT NULL DEFAULT 'khordha',
        primary_track TEXT NOT NULL DEFAULT 'OSSC / OSSSC',
        alert_mode TEXT NOT NULL DEFAULT 'telegram',
        contact_handle TEXT NOT NULL DEFAULT '',
        erasure_token_hash TEXT NOT NULL DEFAULT '',
        consent_version TEXT NOT NULL DEFAULT 'DPDP-2025-v1',
        consent_granted_at TEXT NOT NULL DEFAULT (datetime('now')),
        retention_until TEXT NOT NULL DEFAULT (datetime('now', '+365 days')),
        is_volunteer_helper INTEGER NOT NULL DEFAULT 0,
        volunteer_approved INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        deleted_at TEXT
      )`)
    ]);
    schemaReady = true;
  } catch (_) {}
}

function computeReviewAggregates(posts) {
  const byShift = new Map();
  const byCategory = new Map();
  const toughestCounts = new Map();
  for (const p of posts) {
    if (p.post_type !== 'review') continue;
    const sh = String(p.shift_label || 'General Shift').trim();
    const cat = String(p.category_code || 'UR').trim().toUpperCase();
    const att = Number(p.good_attempts || 0);
    const diff = Number(p.difficulty_rating || 3);
    const ts = String(p.toughest_section || '').trim();
    if (!byShift.has(sh)) byShift.set(sh, { shift_label: sh, exam_tag: p.exam_tag || '', exam_date: p.exam_date || '', count: 0, sum_attempts: 0, sum_diff: 0 });
    const sObj = byShift.get(sh);
    sObj.count += 1;
    if (att > 0) sObj.sum_attempts += att;
    sObj.sum_diff += diff;

    if (!byCategory.has(cat)) byCategory.set(cat, { category_code: cat, count: 0, sum_attempts: 0 });
    const cObj = byCategory.get(cat);
    cObj.count += 1;
    if (att > 0) cObj.sum_attempts += att;

    if (ts) toughestCounts.set(ts, (toughestCounts.get(ts) || 0) + 1);
  }
  return {
    shifts: Array.from(byShift.values()).map((s) => ({
      shift_label: s.shift_label,
      exam_tag: s.exam_tag,
      exam_date: s.exam_date,
      count: s.count,
      avg_attempts: s.count ? Math.round(s.sum_attempts / s.count) : 0,
      avg_difficulty: s.count ? Number((s.sum_diff / s.count).toFixed(1)) : 0
    })),
    categories: Array.from(byCategory.values()).map((c) => ({
      category_code: c.category_code,
      count: c.count,
      avg_attempts: c.count ? Math.round(c.sum_attempts / c.count) : 0
    })),
    toughest_sections: Array.from(toughestCounts.entries())
      .map(([section, votes]) => ({ section, votes }))
      .sort((a, b) => b.votes - a.votes)
  };
}

export async function handlePublicCommunityV480Api(request, env, sub) {
  await ensureCommunityV480Schema(env.DB);
  const url = new URL(request.url);
  const route = String(sub || '').replace(/^\/+|\/+$/g, '').toLowerCase();
  const method = request.method.toUpperCase();

  // 1. GET /api/public/community/posts
  if ((route === 'posts' || route === 'list' || route === '') && (method === 'GET' || method === 'HEAD')) {
    const type = (url.searchParams.get('type') || '').trim().toLowerCase();
    const lang = (url.searchParams.get('lang') || '').trim().toLowerCase();
    const exam = (url.searchParams.get('exam') || '').trim();
    const district = (url.searchParams.get('district') || '').trim().toLowerCase();
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 50)));

    const where = ["status = 'approved'", 'deleted_at IS NULL'];
    const binds = [];
    if (type && POST_TYPES.has(type)) { where.push('post_type = ?'); binds.push(type); }
    if (lang === 'en' || lang === 'or') { where.push('lang = ?'); binds.push(lang); }
    if (exam) { where.push('LOWER(exam_tag) = LOWER(?)'); binds.push(exam); }
    if (district) { where.push('LOWER(district_slug) = LOWER(?)'); binds.push(district); }
    if (q) {
      where.push('(LOWER(title) LIKE ? OR LOWER(body) LIKE ? OR LOWER(exam_tag) LIKE ? OR LOWER(author_name) LIKE ?)');
      const like = `%${q}%`;
      binds.push(like, like, like, like);
    }

    const sql = `SELECT id, slug, ticket_code, post_type, lang, exam_tag, district_slug, author_name,
      COALESCE(NULLIF(title, ''), title_en) AS title,
      COALESCE(NULLIF(body, ''), body_en) AS body,
      shift_label, exam_date, category_code, toughest_section, difficulty_rating, good_attempts,
      status, is_pinned, is_district_helper, helper_district, upvotes, admin_reply, replied_by, created_at
      FROM community_posts WHERE ${where.join(' AND ')}
      ORDER BY is_pinned DESC, created_at DESC LIMIT ?`;
    const rows = (await env.DB.prepare(sql).bind(...binds, limit).all()).results || [];

    const postIds = rows.map((r) => String(r.id));
    const ticketCodes = rows.map((r) => String(r.ticket_code || r.id)).filter(Boolean);
    let repliesByPost = new Map();
    let metaByTicket = new Map();
    if (postIds.length) {
      const ph = postIds.map(() => '?').join(',');
      const repRows = (await env.DB.prepare(
        `SELECT id, post_id, author_name, is_official, body, created_at FROM community_replies
         WHERE post_id IN (${ph}) AND status = 'approved' AND deleted_at IS NULL ORDER BY is_official DESC, created_at ASC`
      ).bind(...postIds).all()).results || [];
      for (const rr of repRows) {
        const k = String(rr.post_id);
        if (!repliesByPost.has(k)) repliesByPost.set(k, []);
        repliesByPost.get(k).push(rr);
      }
      if (ticketCodes.length) {
        try {
          const phT = ticketCodes.map(() => '?').join(',');
          const mRows = (await env.DB.prepare(
            `SELECT ticket_id, mentor_reply_en, mentor_reply_or, mentor_badge FROM community_studio_meta WHERE ticket_id IN (${phT})`
          ).bind(...ticketCodes).all()).results || [];
          for (const m of mRows) metaByTicket.set(String(m.ticket_id), m);
        } catch {}
      }
    }
    const items = rows.map((r) => {
      const m = metaByTicket.get(String(r.ticket_code || r.id)) || null;
      return {
        ...r,
        mentor_reply_en: (m && m.mentor_reply_en) || r.admin_reply || '',
        mentor_reply_or: (m && m.mentor_reply_or) || '',
        mentor_badge: (m && m.mentor_badge) || r.replied_by || 'CSOdisha Verified Mentor',
        replies: repliesByPost.get(String(r.id)) || []
      };
    });
    const review_aggregates = type === 'review' ? computeReviewAggregates(items) : undefined;
    return json({ ok: true, count: items.length, posts: items, items, ...(review_aggregates ? { review_aggregates } : {}) });
  }

  // 2. GET /api/public/community/tickets (zero-login status-only tracker for CSO-Q*, CSO-R* & CSO-G*, zero PII exposed)
  if (route === 'tickets' && (method === 'GET' || method === 'HEAD')) {
    const raw = (url.searchParams.get('codes') || url.searchParams.get('code') || '').trim();
    const codes = raw.split(',').map((s) => s.trim().toUpperCase()).filter((s) => /^CSO-[QRG][A-Z0-9-]{4,14}$/.test(s)).slice(0, 20);
    if (!codes.length) return json({ ok: true, tickets: [] });
    const ph = codes.map(() => '?').join(',');
    const [qRows, rRows, gRows] = await Promise.all([
      env.DB.prepare(`SELECT ticket_code, post_type AS kind, COALESCE(NULLIF(title,''), title_en) AS title, status, admin_reply AS admin_note, created_at FROM community_posts WHERE ticket_code IN (${ph}) AND deleted_at IS NULL`).bind(...codes).all().catch(() => ({ results: [] })),
      env.DB.prepare(`SELECT ticket_code, issue_type AS kind, page_url AS title, status, admin_note, created_at FROM citizen_corrections WHERE ticket_code IN (${ph})`).bind(...codes).all().catch(() => ({ results: [] })),
      env.DB.prepare(`SELECT ticket_code, category AS kind, subject AS title, status, admin_response AS admin_note, created_at FROM grievance_tickets WHERE ticket_code IN (${ph}) AND deleted_at IS NULL`).bind(...codes).all().catch(() => ({ results: [] }))
    ]);
    const tickets = [
      ...(qRows.results || []).map((x) => ({ ...x, source: 'post' })),
      ...(rRows.results || []).map((x) => ({ ...x, source: 'correction' })),
      ...(gRows.results || []).map((x) => ({ ...x, source: 'grievance' }))
    ];
    return json({ ok: true, tickets }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 2b. POST /api/public/community/poll-vote (v551 live CBT Shift Poll voting)
  if (route === 'poll-vote' && method === 'POST') {
    if (!(await checkRateLimit(request, 'comm-poll-vote', 20, 5 * 60 * 1000))) {
      return json({ ok: false, error: 'Too many poll votes. Please wait a moment.' }, 429);
    }
    const body = await readJson(request);
    const pollId = String(body.poll_id || body.id || '').trim();
    const choice = String(body.choice || '').trim().toLowerCase();
    const colMap = { easy: 'easy_votes', moderate: 'moderate_votes', hard: 'hard_votes' };
    const col = colMap[choice];
    if (!pollId || !col) return json({ ok: false, error: 'poll_id and choice (easy | moderate | hard) are required.' }, 400);
    await env.DB.prepare(`UPDATE community_cbt_polls SET ${col} = COALESCE(${col}, 0) + 1, updated_at = datetime('now') WHERE id = ? AND is_active = 1`).bind(pollId).run();
    const row = await env.DB.prepare('SELECT id, easy_votes, moderate_votes, hard_votes FROM community_cbt_polls WHERE id = ?').bind(pollId).first();
    if (!row) return json({ ok: false, error: 'Active CBT shift poll not found.' }, 404);
    const e = Number(row.easy_votes || 0);
    const m = Number(row.moderate_votes || 0);
    const h = Number(row.hard_votes || 0);
    const tot = Math.max(1, e + m + h);
    await invalidateAllPublicCaches(request, ['/community/', '/community/exam-reviews', '/api/public/community-live']).catch(() => {});
    return json({
      ok: true,
      id: row.id,
      easy_votes: e,
      moderate_votes: m,
      hard_votes: h,
      total_votes: e + m + h,
      easy_pct: Math.round((e / tot) * 100),
      moderate_pct: Math.round((m / tot) * 100),
      hard_pct: Math.round((h / tot) * 100)
    }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 3. GET /api/public/community/channels
  if (route === 'channels' && (method === 'GET' || method === 'HEAD')) {
    const [chRes, hlRes] = await Promise.all([
      env.DB.prepare('SELECT id, platform, region_or_exam, title_en, title_or, handle_or_url, member_badge, is_verified, sort_order FROM community_channels WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC').all(),
      env.DB.prepare("SELECT id, display_name, district_slug, primary_track, created_at FROM community_members WHERE is_volunteer_helper = 1 AND volunteer_approved = 1 AND status = 'active' AND deleted_at IS NULL ORDER BY district_slug ASC, display_name ASC LIMIT 60").all()
    ]);
    return json({ ok: true, channels: chRes.results || [], district_helpers: hlRes.results || [] });
  }

  // 4. POST /api/public/community/submit
  if (route === 'submit' && method === 'POST') {
    if (!(await checkRateLimit(request, 'comm-submit', 8, 10 * 60 * 1000))) {
      return json({ ok: false, error: 'Too many submissions. Please wait a few minutes before posting again.' }, 429);
    }
    const body = await readJson(request);
    const post_type = POST_TYPES.has(String(body.post_type || '').toLowerCase()) ? String(body.post_type).toLowerCase() : 'doubt';
    const lang = String(body.lang || 'en').toLowerCase() === 'or' ? 'or' : 'en';
    const exam_tag = String(body.exam_tag || 'GENERAL').trim().slice(0, 48);
    const district_slug = String(body.district_slug || 'khordha').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);
    const authorClean = scrubPii(String(body.author_name || 'Odisha Aspirant').slice(0, 64));
    const titleClean = scrubPii(String(body.title || '').slice(0, 180));
    const bodyClean = scrubPii(String(body.body || '').slice(0, 3000));
    if (titleClean.text.length < 6 || bodyClean.text.length < 15) {
      return json({ ok: false, error: 'Please enter a clear title (min 6 chars) and detailed question/post (min 15 chars).' }, 400);
    }
    const shift_label = String(body.shift_label || '').trim().slice(0, 48);
    const exam_date = String(body.exam_date || '').trim().slice(0, 20);
    const rawCat = String(body.category_code || '').trim().toUpperCase();
    const category_code = CAT_CODES.has(rawCat) ? rawCat : '';
    const toughest_section = String(body.toughest_section || '').trim().slice(0, 64);
    const difficulty_rating = Math.min(5, Math.max(1, Number(body.difficulty_rating || 3) || 3));
    const good_attempts = Math.min(300, Math.max(0, Number(body.good_attempts || 0) || 0));

    const ticket_code = makeTicketCode('CSO-Q');
    const id = 'comm-' + randomToken(8);
    const slug = slugify(titleClean.text) + '-' + ticket_code.toLowerCase();

    await env.DB.prepare(`INSERT INTO community_posts (
      id, slug, author_user_id, author_display_name, post_type, district_tag, exam_tag,
      title_en, body_en, moderation_status, is_pinned,
      ticket_code, lang, district_slug, author_name, title, body,
      shift_label, exam_date, category_code, toughest_section, difficulty_rating, good_attempts,
      status, upvotes
    ) VALUES (?, ?, 'public', ?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)`).bind(
      id, slug, authorClean.text || 'Odisha Aspirant', post_type, district_slug, exam_tag,
      titleClean.text, bodyClean.text,
      ticket_code, lang, district_slug, authorClean.text || 'Odisha Aspirant', titleClean.text, bodyClean.text,
      shift_label, exam_date, category_code, toughest_section, difficulty_rating, good_attempts
    ).run();

    return json({
      ok: true,
      id,
      ticket_code,
      status: 'pending',
      pii_scrubbed: Boolean(authorClean.flagged || titleClean.flagged || bodyClean.flagged),
      message: 'Submitted to CSOdisha moderation queue. Save your Ticket ID to track approval.'
    }, 201, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 5. POST /api/public/community/reply
  if (route === 'reply' && method === 'POST') {
    if (!(await checkRateLimit(request, 'comm-reply', 12, 10 * 60 * 1000))) {
      return json({ ok: false, error: 'Too many replies. Please wait a few minutes.' }, 429);
    }
    const body = await readJson(request);
    const post_id = String(body.post_id || '').trim();
    const authorClean = scrubPii(String(body.author_name || 'Odisha Aspirant').slice(0, 64));
    const replyClean = scrubPii(String(body.body || '').slice(0, 1500));
    if (!post_id || replyClean.text.length < 6) {
      return json({ ok: false, error: 'Post ID and a helpful reply (min 6 chars) are required.' }, 400);
    }
    const exists = await env.DB.prepare("SELECT id FROM community_posts WHERE id = ? AND status = 'approved' AND deleted_at IS NULL").bind(post_id).first();
    if (!exists) return json({ ok: false, error: 'Target post not found.' }, 404);

    const ins = await env.DB.prepare(
      "INSERT INTO community_replies (post_id, author_name, is_official, body, status) VALUES (?, ?, 0, ?, 'pending')"
    ).bind(post_id, authorClean.text || 'Odisha Aspirant', replyClean.text).run();

    return json({
      ok: true,
      id: ins.meta?.last_row_id || null,
      status: 'pending',
      pii_scrubbed: Boolean(authorClean.flagged || replyClean.flagged),
      message: 'Reply submitted for quick moderation.'
    }, 201, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 6. POST /api/public/community/upvote
  if (route === 'upvote' && method === 'POST') {
    if (!(await checkRateLimit(request, 'comm-upvote', 30, 5 * 60 * 1000))) {
      return json({ ok: false, error: 'Rate limit reached for upvotes. Try again shortly.' }, 429);
    }
    const body = await readJson(request);
    const post_id = String(body.post_id || '').trim();
    if (!post_id) return json({ ok: false, error: 'post_id is required.' }, 400);
    await env.DB.prepare("UPDATE community_posts SET upvotes = COALESCE(upvotes, 0) + 1 WHERE id = ? AND status = 'approved' AND deleted_at IS NULL").bind(post_id).run();
    const row = await env.DB.prepare('SELECT id, upvotes FROM community_posts WHERE id = ?').bind(post_id).first();
    if (!row) return json({ ok: false, error: 'Post not found.' }, 404);
    return json({ ok: true, id: row.id, upvotes: Number(row.upvotes || 0) }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 7. POST /api/public/community/report
  if (route === 'report' && method === 'POST') {
    if (!(await checkRateLimit(request, 'comm-report', 10, 10 * 60 * 1000))) {
      return json({ ok: false, error: 'Too many reports. Please wait a few minutes.' }, 429);
    }
    const body = await readJson(request);
    const page_url = String(body.page_url || '').trim().slice(0, 300);
    const issue_type = ISSUE_TYPES.has(String(body.issue_type || '').toLowerCase()) ? String(body.issue_type).toLowerCase() : 'outdated-date';
    const detailsClean = scrubPii(String(body.details || '').slice(0, 2000));
    const contact_optional = String(body.contact_optional || '').trim().slice(0, 120);
    if (detailsClean.text.length < 10) {
      return json({ ok: false, error: 'Please describe the outdated date, dead link, or correction (min 10 chars).' }, 400);
    }
    const ticket_code = makeTicketCode('CSO-R');
    await env.DB.prepare(
      "INSERT INTO citizen_corrections (ticket_code, page_url, issue_type, details, contact_optional, status) VALUES (?, ?, ?, ?, ?, 'open')"
    ).bind(ticket_code, page_url, issue_type, detailsClean.text, contact_optional).run();

    return json({
      ok: true,
      ticket_code,
      status: 'open',
      message: 'Correction report logged for editorial verification.'
    }, 201, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 8. POST /api/public/community/join (DPDP Rules 2025 itemized consent + SHA-256 hashed erasure token)
  if (route === 'join' && method === 'POST') {
    if (!(await checkRateLimit(request, 'comm-join', 8, 15 * 60 * 1000))) {
      return json({ ok: false, error: 'Too many join attempts. Please try again shortly.' }, 429);
    }
    const body = await readJson(request);
    if (body.dpdp_consent !== true) {
      return json({ ok: false, error: 'Explicit DPDP 2025 itemized consent (dpdp_consent: true) is required before storing join details.' }, 400);
    }
    const display_name = String(body.display_name || '').trim().slice(0, 80);
    const district_slug = String(body.district_slug || 'khordha').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);
    const primary_track = String(body.primary_track || 'OSSC / OSSSC').trim().slice(0, 64);
    const alert_mode = ['telegram', 'whatsapp', 'both'].includes(String(body.alert_mode || '').toLowerCase()) ? String(body.alert_mode).toLowerCase() : 'telegram';
    const contact_handle = String(body.contact_handle || '').trim().slice(0, 120);
    const is_volunteer_helper = body.is_volunteer_helper ? 1 : 0;
    if (display_name.length < 2) {
      return json({ ok: false, error: 'Please provide your display name (min 2 characters).' }, 400);
    }

    const rawErasureToken = 'cso_erase_' + randomToken(20);
    const erasureTokenHash = await sha256Hex(rawErasureToken);
    const consentVersion = String(body.consent_version || 'DPDP-2025-v1').slice(0, 32);

    const ins = await env.DB.prepare(`INSERT INTO community_members (
      display_name, district_slug, primary_track, alert_mode, contact_handle,
      erasure_token_hash, consent_version, consent_granted_at, retention_until,
      is_volunteer_helper, volunteer_approved, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now', '+365 days'), ?, 0, 'active')`).bind(
      display_name, district_slug, primary_track, alert_mode, contact_handle,
      erasureTokenHash, consentVersion, is_volunteer_helper
    ).run();

    return json({
      ok: true,
      member_id: ins.meta?.last_row_id || null,
      display_name,
      district_slug,
      primary_track,
      consent_version: consentVersion,
      erasure_token: rawErasureToken,
      message: 'Joined CSOdisha Community! Your personal DPDP erasure token is saved locally so you can erase your join data anytime.'
    }, 201, { 'Cache-Control': 'no-store, max-age=0' });
  }

  // 9. DELETE /api/public/community/erasure (DPDP Right to Erasure)
  if (route === 'erasure' && (method === 'DELETE' || method === 'POST')) {
    let token = request.headers.get('x-cso-erasure-token') || url.searchParams.get('token') || '';
    if (!token) {
      try {
        const body = await readJson(request);
        token = String(body.erasure_token || body.token || '');
      } catch (_) {}
    }
    token = String(token || '').trim();
    if (token.length < 16) {
      return json({ ok: false, error: 'Valid erasure_token is required.' }, 400, { 'Cache-Control': 'no-store, max-age=0' });
    }
    const tokenHash = await sha256Hex(token);
    const member = await env.DB.prepare("SELECT id FROM community_members WHERE erasure_token_hash = ? AND status != 'erased'").bind(tokenHash).first();
    if (!member) {
      return json({ ok: false, error: 'No active membership matched that erasure token (it may already be erased).' }, 404, { 'Cache-Control': 'no-store, max-age=0' });
    }
    await env.DB.prepare(
      "UPDATE community_members SET display_name = '[Erased by User]', contact_handle = '', erasure_token_hash = '', is_volunteer_helper = 0, volunteer_approved = 0, status = 'erased', deleted_at = datetime('now') WHERE id = ?"
    ).bind(member.id).run();

    return json({
      ok: true,
      erased: true,
      message: 'All personal contact details and membership tokens have been permanently erased from CSOdisha.'
    }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  }

  return json({ ok: false, error: 'Unknown community public route.' }, 404);
}

export async function handleAdminCommunityV480Api(request, env, ctx, sub) {
  const user = await requireRole(request, env, STAFF_ROLES);
  if (request.method !== 'GET' && request.method !== 'HEAD') verifyCsrf(request);
  await ensureCommunityV480Schema(env.DB);
  const url = new URL(request.url);
  const parts = String(sub || '').replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  const section = (parts[0] || 'posts').toLowerCase();
  const itemId = parts[1] || '';
  const method = request.method.toUpperCase();

  const purge = async () => {
    await invalidateAllPublicCaches(request);
  };

  // Tab 1 & Tab 2: /api/admin/community/posts and /api/admin/community/reviews
  if (section === 'posts' || section === 'reviews') {
    if (method === 'GET') {
      const status = (url.searchParams.get('status') || '').trim().toLowerCase();
      const postType = section === 'reviews' ? 'review' : (url.searchParams.get('type') || '').trim().toLowerCase();
      const where = ['deleted_at IS NULL'];
      const binds = [];
      if (status === 'pinned') { where.push('is_pinned = 1'); }
      else if (['pending', 'approved', 'rejected'].includes(status)) { where.push('status = ?'); binds.push(status); }
      if (postType && POST_TYPES.has(postType)) { where.push('post_type = ?'); binds.push(postType); }
      const rows = (await env.DB.prepare(
        `SELECT id, ticket_code, post_type, lang, exam_tag, district_slug, author_name,
         COALESCE(NULLIF(title,''), title_en) AS title, COALESCE(NULLIF(body,''), body_en) AS body,
         shift_label, exam_date, category_code, toughest_section, difficulty_rating, good_attempts,
         status, is_pinned, is_district_helper, helper_district, upvotes, admin_reply, replied_by, created_at
         FROM community_posts WHERE ${where.join(' AND ')} ORDER BY CASE WHEN status='pending' THEN 0 ELSE 1 END, is_pinned DESC, created_at DESC LIMIT 200`
      ).bind(...binds).all()).results || [];

      const countsRow = await env.DB.prepare(`SELECT
        SUM(CASE WHEN status='pending' AND deleted_at IS NULL THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status='approved' AND deleted_at IS NULL THEN 1 ELSE 0 END) AS approved,
        SUM(CASE WHEN is_pinned=1 AND deleted_at IS NULL THEN 1 ELSE 0 END) AS pinned,
        SUM(CASE WHEN status='rejected' AND deleted_at IS NULL THEN 1 ELSE 0 END) AS rejected
        FROM community_posts`).first();

      const pendingReplies = (await env.DB.prepare(
        "SELECT r.id, r.post_id, r.author_name, r.body, r.status, r.created_at, COALESCE(NULLIF(p.title,''), p.title_en) AS post_title FROM community_replies r LEFT JOIN community_posts p ON p.id = r.post_id WHERE r.status = 'pending' AND r.deleted_at IS NULL ORDER BY r.created_at DESC LIMIT 50"
      ).all()).results || [];

      const review_aggregates = section === 'reviews' ? computeReviewAggregates(rows.filter((x) => x.status === 'approved')) : undefined;
      return json({ ok: true, items: rows, counts: countsRow || {}, pending_replies: pendingReplies, ...(review_aggregates ? { review_aggregates } : {}) });
    }
    if (method === 'PUT' || method === 'PATCH') {
      const body = await readJson(request);
      const id = itemId || String(body.id || '');
      if (!id) throw new HttpError(400, 'Post id required');
      if (body.reply_id) {
        const st = ['approved', 'rejected'].includes(body.status) ? body.status : 'approved';
        await env.DB.prepare('UPDATE community_replies SET status = ? WHERE id = ?').bind(st, Number(body.reply_id)).run();
        await purge();
        return json({ ok: true, reply_id: Number(body.reply_id), status: st });
      }
      const updates = [];
      const binds = [];
      if (['pending', 'approved', 'rejected'].includes(body.status)) {
        updates.push('status = ?', 'moderation_status = ?');
        binds.push(body.status, body.status === 'approved' ? 'published' : body.status);
      }
      if (body.is_pinned !== undefined) { updates.push('is_pinned = ?'); binds.push(body.is_pinned ? 1 : 0); }
      if (body.admin_reply !== undefined) {
        updates.push('admin_reply = ?', 'replied_by = ?');
        binds.push(String(body.admin_reply).trim().slice(0, 2000), String(body.replied_by || user.email || 'CSO Editorial Mentor').slice(0, 80));
      }
      if (body.is_district_helper !== undefined) {
        updates.push('is_district_helper = ?', 'helper_district = ?');
        binds.push(body.is_district_helper ? 1 : 0, String(body.helper_district || '').slice(0, 48));
      }
      if (!updates.length) throw new HttpError(400, 'No fields to update');
      updates.push("updated_at = datetime('now')");
      await env.DB.prepare(`UPDATE community_posts SET ${updates.join(', ')} WHERE id = ?`).bind(...binds, id).run();
      await audit(env, request, user, 'community_post_moderate', 'community_posts', id, body);
      await purge();
      return json({ ok: true, id });
    }
    if (method === 'DELETE') {
      const id = itemId || url.searchParams.get('id') || '';
      if (!id) throw new HttpError(400, 'Post id required');
      await env.DB.prepare("UPDATE community_posts SET deleted_at = datetime('now') WHERE id = ?").bind(id).run();
      await audit(env, request, user, 'community_post_delete', 'community_posts', id, {});
      await purge();
      return json({ ok: true, id, deleted: true });
    }
  }

  // Tab 3: /api/admin/community/corrections
  if (section === 'corrections') {
    if (method === 'GET') {
      const rows = (await env.DB.prepare(
        'SELECT id, ticket_code, page_url, issue_type, details, contact_optional, status, admin_note, created_at FROM citizen_corrections ORDER BY CASE WHEN status=\'open\' THEN 0 ELSE 1 END, created_at DESC LIMIT 200'
      ).all()).results || [];
      return json({ ok: true, items: rows });
    }
    if (method === 'PUT' || method === 'PATCH') {
      const body = await readJson(request);
      const id = Number(itemId || body.id || 0);
      if (!id) throw new HttpError(400, 'Correction id required');
      const st = ['open', 'in_progress', 'resolved', 'dismissed'].includes(body.status) ? body.status : 'resolved';
      const note = String(body.admin_note || '').trim().slice(0, 1000);
      await env.DB.prepare('UPDATE citizen_corrections SET status = ?, admin_note = ? WHERE id = ?').bind(st, note, id).run();
      await audit(env, request, user, 'citizen_correction_update', 'citizen_corrections', String(id), { status: st });
      await purge();
      return json({ ok: true, id, status: st });
    }
  }

  // Tab 4a: /api/admin/community/members (DPDP consent timestamps + Verified District Helper approvals)
  if (section === 'members') {
    if (method === 'GET') {
      const rows = (await env.DB.prepare(
        'SELECT id, display_name, district_slug, primary_track, alert_mode, consent_version, consent_granted_at, retention_until, is_volunteer_helper, volunteer_approved, status, created_at FROM community_members ORDER BY is_volunteer_helper DESC, created_at DESC LIMIT 200'
      ).all()).results || [];
      return json({ ok: true, items: rows });
    }
    if (method === 'PUT' || method === 'PATCH') {
      const body = await readJson(request);
      const id = Number(itemId || body.id || 0);
      if (!id) throw new HttpError(400, 'Member id required');
      const approved = body.volunteer_approved ? 1 : 0;
      const isVol = body.is_volunteer_helper !== undefined ? (body.is_volunteer_helper ? 1 : 0) : (approved ? 1 : 0);
      await env.DB.prepare('UPDATE community_members SET volunteer_approved = ?, is_volunteer_helper = ? WHERE id = ?').bind(approved, isVol, id).run();
      await audit(env, request, user, 'community_helper_toggle', 'community_members', String(id), { volunteer_approved: approved });
      await purge();
      return json({ ok: true, id, volunteer_approved: approved });
    }
  }

  // Tab 4b: /api/admin/community/channels
  if (section === 'channels') {
    if (method === 'GET') {
      const rows = (await env.DB.prepare(
        'SELECT id, platform, region_or_exam, title_en, title_or, handle_or_url, member_badge, is_verified, sort_order FROM community_channels WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC'
      ).all()).results || [];
      return json({ ok: true, items: rows });
    }
    if (method === 'POST' || method === 'PUT') {
      const body = await readJson(request);
      const id = Number(itemId || body.id || 0);
      const platform = String(body.platform || 'telegram').trim().toLowerCase().slice(0, 24);
      const region_or_exam = String(body.region_or_exam || 'All Odisha').trim().slice(0, 80);
      const title_en = String(body.title_en || '').trim().slice(0, 120);
      const title_or = String(body.title_or || '').trim().slice(0, 120);
      const handle_or_url = String(body.handle_or_url || '').trim().slice(0, 240);
      const member_badge = String(body.member_badge || 'Verified Channel').trim().slice(0, 64);
      const is_verified = body.is_verified === false ? 0 : 1;
      const sort_order = Number(body.sort_order || 50) || 50;
      if (!title_en || !/^https?:\/\//i.test(handle_or_url)) {
        throw new HttpError(400, 'Channel title and valid https:// URL are required');
      }
      if (id) {
        await env.DB.prepare(
          'UPDATE community_channels SET platform=?, region_or_exam=?, title_en=?, title_or=?, handle_or_url=?, member_badge=?, is_verified=?, sort_order=? WHERE id=?'
        ).bind(platform, region_or_exam, title_en, title_or, handle_or_url, member_badge, is_verified, sort_order, id).run();
      } else {
        await env.DB.prepare(
          'INSERT INTO community_channels (platform, region_or_exam, title_en, title_or, handle_or_url, member_badge, is_verified, sort_order) VALUES (?,?,?,?,?,?,?,?)'
        ).bind(platform, region_or_exam, title_en, title_or, handle_or_url, member_badge, is_verified, sort_order).run();
      }
      await audit(env, request, user, 'community_channel_save', 'community_channels', String(id || 'new'), { title_en });
      await purge();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      const id = Number(itemId || url.searchParams.get('id') || 0);
      if (!id) throw new HttpError(400, 'Channel id required');
      await env.DB.prepare("UPDATE community_channels SET deleted_at = datetime('now') WHERE id = ?").bind(id).run();
      await audit(env, request, user, 'community_channel_delete', 'community_channels', String(id), {});
      await purge();
      return json({ ok: true, id, deleted: true });
    }
  }

  throw new HttpError(404, 'Unknown community admin route');
}

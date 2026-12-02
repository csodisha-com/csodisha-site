/**
 * Common Sense Odisha — Careers Hub & Qualification Pathways Engine (v475)
 * Supports /careers/, /careers/by-qualification/, /careers/<slug> SSR Reader,
 * /api/public/careers/qualification-paths, /api/public/careers/list,
 * /api/admin/careers/insights*, and /api/admin/careers/qualification-paths*.
 * Strict CSP-compliant: zero inline style= or on*=.
 */
import { HttpError, json, readJson, validationError } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER } from './ssr-shell.js';
import { buildCareerDetailJsonLdBlocks, serializeJsonLd } from './rich-results-jsonld.js';

function renderSafeMarkdownHtml(raw) {
  const text = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  const inlineFmt = (line) => escHtml(line).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const lines = text.split('\n');
  const out = [];
  let inList = false;
  const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      out.push(`<h3 class="cr-md-h3">${inlineFmt(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeList();
      out.push(`<h2 class="cr-md-h2">${inlineFmt(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeList();
      out.push(`<h2 class="cr-md-h2">${inlineFmt(line.slice(2))}</h2>`);
    } else if (/^[-*•]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      if (!inList) { out.push('<ul class="cr-md-ul">'); inList = true; }
      const itemText = line.replace(/^([-*•]|\d+\.)\s+/, '');
      out.push(`<li>${inlineFmt(itemText)}</li>`);
    } else {
      closeList();
      out.push(`<p>${inlineFmt(line)}</p>`);
    }
  }
  closeList();
  return out.join('\n');
}

export const RESERVED_CAREER_SLUGS = [
  'by-qualification', 'discovery', 'skills-craft', 'higher-studies',
  'entrepreneurship', 'public-impact', 'growth', 'update', 'guide'
];

const PILLAR_LABELS = {
  discovery: { en: 'Self-Discovery', or: 'ଆତ୍ମ-ଅନ୍ୱେଷଣ', icon: '🧭' },
  'skills-craft': { en: 'Skills & Craft', or: 'ଦକ୍ଷତା ଓ କଳା', icon: '🛠️' },
  'higher-studies': { en: 'Higher Studies', or: 'ଉଚ୍ଚ ଶିକ୍ଷା', icon: '🎓' },
  entrepreneurship: { en: 'Entrepreneurship', or: 'ଉଦ୍ୟମିତା', icon: '🚀' },
  'public-impact': { en: 'Public Service', or: 'ଜନସେବା', icon: '🏛️' },
  growth: { en: 'Growth & Mindset', or: 'ବିକାଶ ଓ ଚିନ୍ତାଧାରା', icon: '🌱' }
};

let schemaReady = null;
async function safeExec(db, sql) { try { await db.prepare(sql).run(); } catch {} }
async function safeFirst(db, sql, binds = []) { try { return await db.prepare(sql).bind(...binds).first(); } catch { return null; } }
async function safeAll(db, sql, binds = []) { try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch { return []; } }

export async function ensureCareersHubSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await safeExec(db, `CREATE TABLE IF NOT EXISTS career_qualification_paths (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        qual_level TEXT NOT NULL,
        stream_key TEXT NOT NULL,
        stream_label_en TEXT NOT NULL,
        stream_label_or TEXT DEFAULT '',
        pathway_bucket TEXT NOT NULL,
        title_en TEXT NOT NULL,
        title_or TEXT DEFAULT '',
        summary_en TEXT DEFAULT '',
        summary_or TEXT DEFAULT '',
        next_steps_en TEXT DEFAULT '',
        next_steps_or TEXT DEFAULT '',
        skills_tags TEXT DEFAULT '',
        related_pillar TEXT DEFAULT 'discovery',
        job_qual_filter TEXT DEFAULT '',
        sort_order INTEGER DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'published',
        deleted_at TEXT DEFAULT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`);
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_cqp_qual_stream ON career_qualification_paths (qual_level, stream_key, status, deleted_at)`);
      for (const colSql of [
        `ALTER TABLE informative_guides ADD COLUMN career_format TEXT NOT NULL DEFAULT 'guide'`,
        `ALTER TABLE informative_guides ADD COLUMN pursuit_pillar TEXT NOT NULL DEFAULT 'discovery'`,
        `ALTER TABLE informative_guides ADD COLUMN life_stage TEXT NOT NULL DEFAULT 'explorer'`,
        `ALTER TABLE informative_guides ADD COLUMN read_time_min INTEGER NOT NULL DEFAULT 5`,
        `ALTER TABLE informative_guides ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0`,
        `ALTER TABLE informative_guides ADD COLUMN takeaways_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE informative_guides ADD COLUMN key_facts_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE informative_guides ADD COLUMN faqs_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE informative_guides ADD COLUMN deleted_at TEXT DEFAULT NULL`
      ]) {
        await safeExec(db, colSql);
      }
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

function slugify(raw, fallback = 'career-insight') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 88);
  return s || fallback;
}

export function sanitizeCareerSlug(raw, fallback = 'career-insight') {
  const s = slugify(raw, fallback);
  if (RESERVED_CAREER_SLUGS.includes(s) || ['admin', 'api', 'index-html', 'new'].includes(s)) {
    return `${s}-insight`;
  }
  return s;
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function parseJsonArr(raw) {
  if (Array.isArray(raw)) return raw;
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

function estimateReadTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.min(25, Math.ceil(words / 180)));
}

async function saveCareerRevision(db, id, snap, note, actorEmail) {
  if (!db || !id) return;
  const postId = `informative_guides:${id}`;
  const verRow = await safeFirst(db, 'SELECT COALESCE(MAX(version_no), 0) AS max_v FROM content_revisions WHERE post_id = ?', [postId]);
  const nextVer = Number((verRow && verRow.max_v) || 0) + 1;
  await db.prepare(
    `INSERT INTO content_revisions (post_id, version_no, title, post_type, status, snapshot_json, edited_by, change_note)
     VALUES (?, ?, ?, 'careers_insight', ?, ?, ?, ?)`
  ).bind(
    postId, nextVer, String(snap.title_en || '').slice(0, 180),
    String(snap.status || 'published').slice(0, 40),
    JSON.stringify(snap || {}), String(actorEmail || 'admin').slice(0, 120),
    String(note || 'Updated').slice(0, 200)
  ).run().catch(() => {});
  await safeExec(db, `DELETE FROM content_revisions WHERE post_id = '${postId.replace(/'/g, '')}' AND id NOT IN (SELECT id FROM content_revisions WHERE post_id = '${postId.replace(/'/g, '')}' ORDER BY id DESC LIMIT 5)`);
}

async function purgeCareersCaches(request, slug = '', ctx = null) {
  const paths = ['/careers/', '/careers/by-qualification/', '/api/public/careers/list', '/api/public/careers/qualification-paths', '/api/public/search-index', '/sitemap.xml', '/'];
  if (slug) paths.push(`/careers/${encodeURIComponent(slug)}`);
  const task = invalidateAllPublicCaches(request, paths).catch(() => {});
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
  await task;
}

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================
export async function handlePublicCareerQualificationPathsApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureCareersHubSchema(env.DB);
  const url = new URL(request.url);
  const qual = String(url.searchParams.get('qual_level') || '').trim().toLowerCase();
  const stream = String(url.searchParams.get('stream_key') || '').trim().toLowerCase();
  const bucket = String(url.searchParams.get('pathway_bucket') || '').trim().toLowerCase();

  let sql = `SELECT * FROM career_qualification_paths WHERE status = 'published' AND deleted_at IS NULL`;
  const binds = [];
  if (qual) { sql += ` AND lower(qual_level) = ?`; binds.push(qual); }
  if (stream && stream !== 'all') { sql += ` AND lower(stream_key) = ?`; binds.push(stream); }
  if (bucket) { sql += ` AND lower(pathway_bucket) = ?`; binds.push(bucket); }
  sql += ` ORDER BY sort_order ASC, id ASC LIMIT 300`;

  const items = await safeAll(env.DB, sql, binds);
  return json({ ok: true, count: items.length, items }, 200, { 'Cache-Control': 'public, max-age=60, s-maxage=300' });
}

export async function handlePublicCareersHubListApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureCareersHubSchema(env.DB);
  const url = new URL(request.url);
  const format = String(url.searchParams.get('format') || '').trim().toLowerCase();
  const pillar = String(url.searchParams.get('pillar') || '').trim().toLowerCase();
  const lifeStage = String(url.searchParams.get('life_stage') || '').trim().toLowerCase();
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

  const [guideRows, careerRows] = await Promise.all([
    safeAll(env.DB, `SELECT id, slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or, career_format, pursuit_pillar, life_stage, read_time_min, is_pinned, takeaways_json, key_facts_json, faqs_json, updated_at, created_at FROM informative_guides WHERE status = 'published' AND deleted_at IS NULL AND LOWER(category) IN ('career-guidance', 'career-update') ORDER BY is_pinned DESC, updated_at DESC LIMIT 120`),
    safeAll(env.DB, `SELECT id, slug, title_en, title_or, summary_en, summary_or, track_slug, career_stage, featured, updated_at FROM careers_articles WHERE status = 'published' ORDER BY featured DESC, updated_at DESC LIMIT 80`)
  ]);

  const seen = new Set();
  const merged = [];
  for (const g of guideRows) {
    if (!g.slug || seen.has(g.slug)) continue;
    seen.add(g.slug);
    merged.push({
      id: g.id, slug: g.slug, title_en: g.title_en, title_or: g.title_or || '',
      summary_en: g.summary_en || '', summary_or: g.summary_or || '',
      career_format: g.career_format || 'guide',
      pursuit_pillar: g.pursuit_pillar || 'discovery',
      life_stage: g.life_stage || 'explorer',
      read_time_min: Number(g.read_time_min || 5),
      is_pinned: Number(g.is_pinned || 0),
      takeaways_json: g.takeaways_json || '[]',
      key_facts_json: g.key_facts_json || '[]',
      faqs_json: g.faqs_json || '[]',
      updated_at: g.updated_at || g.created_at || ''
    });
  }
  for (const c of careerRows) {
    if (!c.slug || seen.has(c.slug)) continue;
    seen.add(c.slug);
    merged.push({
      id: `ca_${c.id}`, slug: c.slug, title_en: c.title_en, title_or: c.title_or || '',
      summary_en: c.summary_en || '', summary_or: c.summary_or || '',
      career_format: 'guide',
      pursuit_pillar: c.track_slug === 'odisha-govt' || c.track_slug === 'central-govt' ? 'public-impact' : 'discovery',
      life_stage: c.career_stage || 'explorer',
      read_time_min: 6,
      is_pinned: Number(c.featured || 0),
      takeaways_json: '[]', key_facts_json: '[]', faqs_json: '[]',
      updated_at: c.updated_at || ''
    });
  }

  const filtered = merged.filter((it) => {
    if (format && format !== 'all' && String(it.career_format).toLowerCase() !== format) return false;
    if (pillar && pillar !== 'all' && String(it.pursuit_pillar).toLowerCase() !== pillar) return false;
    if (lifeStage && lifeStage !== 'all' && String(it.life_stage).toLowerCase() !== lifeStage) return false;
    if (q && !`${it.title_en} ${it.title_or} ${it.summary_en}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return json({ ok: true, count: filtered.length, items: filtered }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=120' });
}

// ============================================================================
// ADMIN ENDPOINTS
// ============================================================================
export async function handleAdminCareersInsightsApi(request, env, ctx = null, subPath = '') {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureCareersHubSchema(env.DB);

  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');
  const parts = cleanSub ? cleanSub.split('/') : [];

  if (!parts[0] && method === 'GET') {
    const showTrash = url.searchParams.get('trash') === '1';
    const format = String(url.searchParams.get('format') || '').trim().toLowerCase();
    const pillar = String(url.searchParams.get('pillar') || '').trim().toLowerCase();
    let sql = `SELECT * FROM informative_guides WHERE LOWER(category) IN ('career-guidance', 'career-update') AND ${showTrash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'}`;
    const binds = [];
    if (format && ['update', 'guide'].includes(format)) { sql += ` AND career_format = ?`; binds.push(format); }
    if (pillar && PILLAR_LABELS[pillar]) { sql += ` AND pursuit_pillar = ?`; binds.push(pillar); }
    sql += ` ORDER BY is_pinned DESC, updated_at DESC LIMIT 250`;
    const items = await safeAll(env.DB, sql, binds);
    return json({ ok: true, items });
  }

  if (!parts[0] && method === 'POST') {
    const body = await readJson(request, 50000);
    const titleEn = String(body.title_en || '').trim();
    if (!titleEn) throw validationError({ title_en: 'English title is required.' });
    const slug = sanitizeCareerSlug(body.slug || titleEn, `career-${Date.now().toString(36)}`);
    const format = body.career_format === 'update' ? 'update' : 'guide';
    const pillar = PILLAR_LABELS[body.pursuit_pillar] ? body.pursuit_pillar : 'discovery';
    const lifeStage = ['explorer', 'builder', 'transitioning', 'lifelong'].includes(body.life_stage) ? body.life_stage : 'explorer';
    const readMin = Number(body.read_time_min) || estimateReadTime(`${body.summary_en || ''} ${body.body_en || ''}`);
    const status = body.status === 'draft' ? 'draft' : 'published';
    const res = await env.DB.prepare(
      `INSERT INTO informative_guides (slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or, career_format, pursuit_pillar, life_stage, read_time_min, is_pinned, takeaways_json, key_facts_json, faqs_json, status)
       VALUES (?, 'career-guidance', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      slug, titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
      String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
      String(body.body_en || '').slice(0, 40000), String(body.body_or || '').slice(0, 40000),
      format, pillar, lifeStage, readMin, body.is_pinned ? 1 : 0,
      typeof body.takeaways_json === 'string' ? body.takeaways_json : JSON.stringify(body.takeaways || []),
      typeof body.key_facts_json === 'string' ? body.key_facts_json : JSON.stringify(body.key_facts || []),
      typeof body.faqs_json === 'string' ? body.faqs_json : JSON.stringify(body.faqs || []),
      status
    ).run();
    const item = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [res.meta.last_row_id]);
    await audit(env, request, actor, 'careers_insight.create', 'informative_guides', String(item.id), { slug });
    await purgeCareersCaches(request, slug, ctx);
    return json({ ok: true, item }, 201);
  }

  const id = parts[0];
  const subAction = parts[1] || '';
  if (id && subAction === 'revisions' && method === 'GET') {
    const rows = await safeAll(env.DB, 'SELECT id, version_no, title, status, snapshot_json, edited_by, change_note, created_at FROM content_revisions WHERE post_id = ? ORDER BY id DESC LIMIT 5', [`informative_guides:${id}`]);
    return json({ ok: true, revisions: rows });
  }
  if (id && subAction === 'rollback' && method === 'POST') {
    const body = await readJson(request, 4000);
    const rev = await safeFirst(env.DB, 'SELECT * FROM content_revisions WHERE id = ? AND post_id = ?', [body.revision_id, `informative_guides:${id}`]);
    if (!rev) throw new HttpError(404, 'NOT_FOUND', 'Revision not found');
    const s = JSON.parse(rev.snapshot_json || '{}');
    await env.DB.prepare(
      `UPDATE informative_guides SET title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, body_en = ?, body_or = ?, career_format = ?, pursuit_pillar = ?, life_stage = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(s.title_en || '', s.title_or || '', s.summary_en || '', s.summary_or || '', s.body_en || '', s.body_or || '', s.career_format || 'guide', s.pursuit_pillar || 'discovery', s.life_stage || 'explorer', s.status || 'draft', id).run();
    await purgeCareersCaches(request, s.slug || '', ctx);
    return json({ ok: true, restored: true });
  }
  if (id && subAction === 'restore' && method === 'POST') {
    await env.DB.prepare("UPDATE informative_guides SET deleted_at = NULL, status = 'draft', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    return json({ ok: true, restored: true });
  }
  if (id && !subAction && (method === 'PATCH' || method === 'PUT')) {
    const prev = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [id]);
    if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Career insight not found');
    await saveCareerRevision(env.DB, id, prev, 'Auto-snapshot before edit', actor.email);
    const body = await readJson(request, 50000);
    await env.DB.prepare(
      `UPDATE informative_guides SET title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, body_en = ?, body_or = ?, career_format = ?, pursuit_pillar = ?, life_stage = ?, read_time_min = ?, is_pinned = ?, takeaways_json = ?, key_facts_json = ?, faqs_json = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(
      String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 240),
      String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 260),
      String(body.summary_en !== undefined ? body.summary_en : prev.summary_en).slice(0, 1200),
      String(body.summary_or !== undefined ? body.summary_or : prev.summary_or).slice(0, 1200),
      String(body.body_en !== undefined ? body.body_en : prev.body_en).slice(0, 40000),
      String(body.body_or !== undefined ? body.body_or : prev.body_or).slice(0, 40000),
      body.career_format === 'update' ? 'update' : (body.career_format === 'guide' ? 'guide' : prev.career_format),
      PILLAR_LABELS[body.pursuit_pillar] ? body.pursuit_pillar : prev.pursuit_pillar,
      body.life_stage || prev.life_stage,
      Number(body.read_time_min || prev.read_time_min || 5),
      body.is_pinned !== undefined ? (body.is_pinned ? 1 : 0) : prev.is_pinned,
      body.takeaways_json !== undefined ? body.takeaways_json : (body.takeaways ? JSON.stringify(body.takeaways) : prev.takeaways_json),
      body.key_facts_json !== undefined ? body.key_facts_json : (body.key_facts ? JSON.stringify(body.key_facts) : prev.key_facts_json),
      body.faqs_json !== undefined ? body.faqs_json : (body.faqs ? JSON.stringify(body.faqs) : prev.faqs_json),
      ['published', 'draft'].includes(body.status) ? body.status : prev.status,
      id
    ).run();
    const item = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [id]);
    await purgeCareersCaches(request, prev.slug, ctx);
    return json({ ok: true, item });
  }
  if (id && !subAction && method === 'DELETE') {
    const prev = await safeFirst(env.DB, 'SELECT slug FROM informative_guides WHERE id = ?', [id]);
    if (url.searchParams.get('purge') === '1') {
      await env.DB.prepare('DELETE FROM informative_guides WHERE id = ?').bind(id).run();
    } else {
      await env.DB.prepare("UPDATE informative_guides SET deleted_at = datetime('now'), status = 'draft', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    }
    await purgeCareersCaches(request, prev ? prev.slug : '', ctx);
    return json({ ok: true, deleted: true });
  }
  throw new HttpError(404, 'NOT_FOUND', `Unknown careers insights route: ${cleanSub}`);
}

export async function handleAdminCareerQualificationPathsApi(request, env, ctx = null, subPath = '') {
  await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureCareersHubSchema(env.DB);

  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');
  const parts = cleanSub ? cleanSub.split('/') : [];

  if (!parts[0] && method === 'GET') {
    const showTrash = url.searchParams.get('trash') === '1';
    const qual = String(url.searchParams.get('qual_level') || '').trim().toLowerCase();
    const stream = String(url.searchParams.get('stream_key') || '').trim().toLowerCase();
    let sql = `SELECT * FROM career_qualification_paths WHERE ${showTrash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'}`;
    const binds = [];
    if (qual) { sql += ` AND lower(qual_level) = ?`; binds.push(qual); }
    if (stream && stream !== 'all') { sql += ` AND lower(stream_key) = ?`; binds.push(stream); }
    sql += ` ORDER BY qual_level ASC, sort_order ASC, id ASC LIMIT 400`;
    const items = await safeAll(env.DB, sql, binds);
    return json({ ok: true, items });
  }

  if (!parts[0] && method === 'POST') {
    const body = await readJson(request, 20000);
    const titleEn = String(body.title_en || '').trim();
    if (!titleEn) throw validationError({ title_en: 'Pathway English title is required.' });
    const res = await env.DB.prepare(
      `INSERT INTO career_qualification_paths (qual_level, stream_key, stream_label_en, stream_label_or, pathway_bucket, title_en, title_or, summary_en, summary_or, next_steps_en, next_steps_or, skills_tags, related_pillar, job_qual_filter, sort_order, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      String(body.qual_level || 'graduate').toLowerCase(),
      String(body.stream_key || 'any').toLowerCase(),
      String(body.stream_label_en || 'Any Stream').slice(0, 100),
      String(body.stream_label_or || '').slice(0, 100),
      String(body.pathway_bucket || 'direct-roles').toLowerCase(),
      titleEn.slice(0, 200),
      String(body.title_or || '').slice(0, 220),
      String(body.summary_en || '').slice(0, 800),
      String(body.summary_or || '').slice(0, 800),
      String(body.next_steps_en || '').slice(0, 600),
      String(body.next_steps_or || '').slice(0, 600),
      String(body.skills_tags || '').slice(0, 300),
      String(body.related_pillar || 'discovery').toLowerCase(),
      String(body.job_qual_filter || '').slice(0, 40),
      Number(body.sort_order || 0),
      body.status === 'draft' ? 'draft' : 'published'
    ).run();
    const item = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [res.meta.last_row_id]);
    await purgeCareersCaches(request, '', ctx);
    return json({ ok: true, item }, 201);
  }

  const id = parts[0];
  if (id && parts[1] === 'restore' && method === 'POST') {
    await env.DB.prepare("UPDATE career_qualification_paths SET deleted_at = NULL, status = 'published', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    await purgeCareersCaches(request, '', ctx);
    return json({ ok: true, restored: true });
  }
  if (id && (method === 'PATCH' || method === 'PUT')) {
    const prev = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [id]);
    if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Pathway not found');
    const body = await readJson(request, 20000);
    await env.DB.prepare(
      `UPDATE career_qualification_paths SET qual_level = ?, stream_key = ?, stream_label_en = ?, stream_label_or = ?, pathway_bucket = ?, title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, next_steps_en = ?, next_steps_or = ?, skills_tags = ?, related_pillar = ?, job_qual_filter = ?, sort_order = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(
      String(body.qual_level !== undefined ? body.qual_level : prev.qual_level).toLowerCase(),
      String(body.stream_key !== undefined ? body.stream_key : prev.stream_key).toLowerCase(),
      String(body.stream_label_en !== undefined ? body.stream_label_en : prev.stream_label_en),
      String(body.stream_label_or !== undefined ? body.stream_label_or : prev.stream_label_or),
      String(body.pathway_bucket !== undefined ? body.pathway_bucket : prev.pathway_bucket).toLowerCase(),
      String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 200),
      String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 220),
      String(body.summary_en !== undefined ? body.summary_en : prev.summary_en).slice(0, 800),
      String(body.summary_or !== undefined ? body.summary_or : prev.summary_or).slice(0, 800),
      String(body.next_steps_en !== undefined ? body.next_steps_en : prev.next_steps_en).slice(0, 600),
      String(body.next_steps_or !== undefined ? body.next_steps_or : prev.next_steps_or).slice(0, 600),
      String(body.skills_tags !== undefined ? body.skills_tags : prev.skills_tags).slice(0, 300),
      String(body.related_pillar !== undefined ? body.related_pillar : prev.related_pillar).toLowerCase(),
      String(body.job_qual_filter !== undefined ? body.job_qual_filter : prev.job_qual_filter).slice(0, 40),
      Number(body.sort_order !== undefined ? body.sort_order : prev.sort_order),
      ['published', 'draft'].includes(body.status) ? body.status : prev.status,
      id
    ).run();
    const item = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [id]);
    await purgeCareersCaches(request, '', ctx);
    return json({ ok: true, item });
  }
  if (id && method === 'DELETE') {
    if (url.searchParams.get('purge') === '1') {
      await env.DB.prepare('DELETE FROM career_qualification_paths WHERE id = ?').bind(id).run();
    } else {
      await env.DB.prepare("UPDATE career_qualification_paths SET deleted_at = datetime('now'), status = 'draft', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    }
    await purgeCareersCaches(request, '', ctx);
    return json({ ok: true, deleted: true });
  }
  throw new HttpError(404, 'NOT_FOUND', 'Unknown qualification-paths route');
}

// ============================================================================
// SSR DETAIL READER (/careers/<slug>)
// ============================================================================
export async function renderCareerDetailPage(request, env, slug) {
  if (!env || !env.DB || !slug || RESERVED_CAREER_SLUGS.includes(slug.toLowerCase())) return null;
  await ensureCareersHubSchema(env.DB);
  let item = await safeFirst(env.DB, `SELECT * FROM informative_guides WHERE slug = ? AND LOWER(category) IN ('career-guidance', 'career-update') AND status = 'published' AND deleted_at IS NULL LIMIT 1`, [slug]);
  let itemKey = item ? `guide:${item.id}` : '';
  if (!item) {
    item = await safeFirst(env.DB, `SELECT *, 'guide' AS career_format, 'discovery' AS pursuit_pillar, career_stage AS life_stage, roadmap_body_en AS body_en, roadmap_body_or AS body_or, 6 AS read_time_min FROM careers_articles WHERE slug = ? AND status = 'published' LIMIT 1`, [slug]);
    itemKey = item ? `article:${item.id}` : '';
  }
  if (!item) return null;

  const meta = (itemKey ? await safeFirst(env.DB, 'SELECT * FROM career_studio_meta WHERE item_key = ? LIMIT 1', [itemKey]) : null) || {};
  const format = item.career_format === 'update' ? 'update' : 'guide';
  const pillar = PILLAR_LABELS[meta.pillar_slug || item.pursuit_pillar] || PILLAR_LABELS.discovery;
  const canonical = `https://csodisha.com/careers/${encodeURIComponent(item.slug)}`;
  const takeaways = parseJsonArr(item.takeaways_json);
  const keyFacts = parseJsonArr(item.key_facts_json);
  const faqs = parseJsonArr(item.faqs_json);
  const stepsEn = parseJsonArr(meta.next_steps_en_json);
  const stepsOr = parseJsonArr(meta.next_steps_or_json);
  let crossLinks = {};
  try { crossLinks = JSON.parse(meta.cross_links_json || '{}') || {}; } catch {}

  const [matchJobs, matchExams] = await Promise.all([
    safeAll(env.DB, `SELECT slug, title_en, organisation_en FROM job_articles WHERE is_published = 1 AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 3`),
    safeAll(env.DB, `SELECT slug, title_en, category FROM exam_updates WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 3`)
  ]);

  // Emit Article + EducationalOccupationalProgram + HowTo + FAQPage + BreadcrumbList JSON-LD
  const jsonLdHtml = buildCareerDetailJsonLdBlocks(item, meta, 'https://csodisha.com')
    .map((blk) => `<script type="application/ld+json">${serializeJsonLd(blk)}</script>`)
    .join('\n  ');

  const metaHighlights = [
    meta.qualification_tier ? { k: 'Qualification', v: String(meta.qualification_tier).toUpperCase() } : null,
    meta.ncrf_level ? { k: 'NCrF Credit', v: meta.ncrf_level } : null,
    (meta.orsp_level || meta.salary_range) ? { k: 'Pay / ORSP Scale', v: [meta.orsp_level, meta.salary_range].filter(Boolean).join(' · ') } : null,
    meta.duration_text ? { k: 'Duration', v: meta.duration_text } : null
  ].filter(Boolean);

  const adaptiveTopHtml = format === 'update' && takeaways.length
    ? `<section class="cr-top-box" aria-label="Key Takeaways"><h2>Key Takeaways (TL;DR)</h2><ul>${takeaways.map((t) => `<li>${escHtml(typeof t === 'string' ? t : (t.text || t.en || ''))}</li>`).join('')}</ul></section>`
    : (keyFacts.length
      ? `<section class="cr-top-box cr-key-facts" aria-label="Key Facts">${keyFacts.slice(0, 4).map((k) => `<div class="cr-kf-cell"><span class="cr-kf-k">${escHtml(k.label || k.k || '')}</span><strong class="cr-kf-v">${escHtml(k.value || k.v || '')}</strong></div>`).join('')}</section>`
      : (metaHighlights.length
        ? `<section class="cr-top-box cr-key-facts" aria-label="Career Key Facts">${metaHighlights.map((m) => `<div class="cr-kf-cell"><span class="cr-kf-k">${escHtml(m.k)}</span><strong class="cr-kf-v">${escHtml(m.v)}</strong></div>`).join('')}</section>`
        : ''));

  const institutesHtml = (meta.top_odisha_institutes || meta.official_url || meta.brochure_pdf_url)
    ? `<section class="cr-top-box" aria-label="Official Portals and Odisha Institutes">
        ${meta.top_odisha_institutes ? `<p class="cr-meta-line"><strong>🏛️ Top Odisha Institutes:</strong> ${escHtml(meta.top_odisha_institutes)}</p>` : ''}
        <div class="jv-card-foot">
          ${meta.official_url ? `<a class="jv-btn jv-btn--primary" href="${escHtml(meta.official_url)}" target="_blank" rel="noopener noreferrer">Official Portal ↗</a>` : ''}
          ${meta.brochure_pdf_url ? `<a class="jv-btn" href="${escHtml(meta.brochure_pdf_url)}" target="_blank" rel="noopener noreferrer">📄 Official Brochure PDF ↗</a>` : ''}
        </div>
      </section>`
    : '';

  const checklistSteps = stepsEn.length
    ? stepsEn.map((enText, idx) => ({ en: String(enText || '').trim(), or: String(stepsOr[idx] || '').trim() })).filter((s) => s.en)
    : [
        { en: 'Verify your eligibility, qualification tier & age cutoff on the official Odisha portal.', or: 'ସରକାରୀ ଓଡ଼ିଶା ପୋର୍ଟାଲରେ ଯୋଗ୍ୟତା ଓ ବୟସ ସୀମା ଯାଞ୍ଚ କରନ୍ତୁ।' },
        { en: 'Review the latest syllabus, previous year papers & exam pattern in CSO Study Library.', or: 'CSO ଅଧ୍ୟୟନ ପାଠାଗାରରେ ସିଲାବସ୍ ଓ ପୂର୍ବ ବର୍ଷ ପ୍ରଶ୍ନପତ୍ର ଦେଖନ୍ତୁ।' },
        { en: 'Keep caste, residence, income & qualification certificates ready via e-District / DigiLocker.', or: 'e-District / DigiLocker ରୁ ସମସ୍ତ ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।' },
        { en: 'Track live vacancies, exam dates & scholarships using the Follow-up Launchpad below.', or: 'ତଳେ ଥିବା ପଥ ମାଧ୍ୟମରେ ଚାକିରି, ପରୀକ୍ଷା ତାରିଖ ଓ ବୃତ୍ତି ଟ୍ରାକ୍ କରନ୍ତୁ।' }
      ];

  const checklistHtml = `<section id="action-checklist" class="cr-checklist-card" data-career-slug="${escHtml(item.slug)}" aria-label="Your Odisha 2026 Action Checklist">
      <div class="cr-checklist-head">
        <h2>✅ Your Odisha 2026 Action Checklist / ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ</h2>
        <span class="jv-chip jv-chip--status" id="cso-career-checklist-progress">0 / ${checklistSteps.length} completed</span>
      </div>
      <div class="cr-checklist-list" id="cso-career-checklist">
        ${checklistSteps.map((s, idx) => `<label class="cr-checklist-item"><input type="checkbox" data-step-idx="${idx}"><span class="cr-checklist-txt"><strong>Step ${idx + 1}:</strong> ${escHtml(s.en)}${s.or ? `<span class="cr-checklist-or">${escHtml(s.or)}</span>` : ''}</span></label>`).join('')}
      </div>
    </section>`;

  const launchpadHtml = `<section class="cr-launchpad-sticky" aria-label="45 to 60s Follow-up Pathways">
      <div class="cr-launchpad-head">
        <h2>🚀 45–60s Follow-up Pathways</h2>
        <span>Jump directly to live Odisha opportunities &amp; prep tools</span>
      </div>
      <div class="cr-launchpad-links">
        <a class="jv-btn jv-btn--primary" href="${escHtml(crossLinks.jobs || '/jobs/')}">💼 Live Jobs</a>
        <a class="jv-btn" href="${escHtml(crossLinks.exams || '/exam-updates/')}">📅 Exam Dates</a>
        <a class="jv-btn" href="${escHtml(crossLinks.schemes || '/schemes/scholarship-finder/')}">🎓 Scholarships</a>
        <a class="jv-btn" href="${escHtml(crossLinks.utilities || '/utilities/odisha-salary-calculator')}">🧮 ORSP / Age Calculators</a>
        <a class="jv-btn" href="${escHtml(crossLinks.study || '/study-library/')}">📚 Study Library Notes</a>
      </div>
    </section>`;

  const faqsHtml = faqs.length
    ? `<section id="faqs" class="cr-faqs"><h2>Frequently Asked Questions</h2>${faqs.map((f) => `<details class="cr-faq-item"><summary>${escHtml(f.q || f.question || '')}</summary><p>${escHtml(f.a || f.answer || '')}</p></details>`).join('')}</section>`
    : '';

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${item.title_en}\n${canonical}`)}`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escHtml(item.title_en)} | Careers | Common Sense Odisha</title>
  <meta name="description" content="${escHtml(item.summary_en || item.title_en)}">
  <link rel="canonical" href="${canonical}">
  ${CSO_SHELL_HEAD_LINKS}
  <link rel="stylesheet" href="/assets/css/careers-v475.css?v=20261202v577">
  <script src="/assets/js/careers-hub-v475.js?v=20261202v577" defer></script>
  ${jsonLdHtml}
</head>
<body class="cso-portal-page" data-cso-portal="careers">
${CSO_SHELL_HEADER}
<main id="main-content" class="cso-v466-main">
  <article class="cr-reader-wrap">
    <nav class="eu-crumb" aria-label="Breadcrumb"><a href="/careers/">Careers</a> › <span>${escHtml(pillar.icon)} ${escHtml(pillar.en)}</span></nav>
    <header class="cr-masthead">
      <div class="jv-card-top">
        <span class="jv-chip jv-chip--cat">${format === 'update' ? '📰 Career Update' : '📘 Lifelong Guide'}</span>
        <span class="jv-chip jv-chip--dist">${escHtml(pillar.icon)} ${escHtml(pillar.en)}</span>
        <span class="jv-chip jv-chip--status">${Number(item.read_time_min || 5)} min read</span>
      </div>
      <h1>${escHtml(item.title_en)}</h1>
      ${item.title_or ? `<p class="cr-title-or">${escHtml(item.title_or)}</p>` : ''}
      <p class="cr-desk-meta">CSOdisha Career Desk · Updated ${escHtml(String(item.updated_at || '').slice(0, 10))}</p>
    </header>
    <nav class="cr-jump-bar" aria-label="Article sections">
      <a href="#overview">Overview</a>
      <a href="#details">Deep Dive</a>
      <a href="#action-checklist">2026 Checklist</a>
      ${faqs.length ? '<a href="#faqs">FAQs</a>' : ''}
      <a href="#next-steps">Opportunities</a>
    </nav>
    ${adaptiveTopHtml}
    ${institutesHtml}
    <section id="overview" class="cr-prose">
      ${item.summary_en ? `<p>${escHtml(item.summary_en)}</p>` : ''}
      ${item.summary_or ? `<p>${escHtml(item.summary_or)}</p>` : ''}
    </section>
    <section id="details" class="cr-prose">
      ${item.body_en ? `<div class="cr-body-md">${renderSafeMarkdownHtml(item.body_en)}</div>` : ''}
      ${item.body_or ? `<div class="cr-body-md">${renderSafeMarkdownHtml(item.body_or)}</div>` : ''}
    </section>
    ${checklistHtml}
    ${launchpadHtml}
    ${faqsHtml}
    <section id="next-steps" class="cr-crosslinks">
      <h2>Live Jobs &amp; Exam Updates</h2>
      <div class="cr-cross-grid">
        ${matchJobs.map((j) => `<a class="cr-cross-card" href="/jobs/${encodeURIComponent(j.slug)}"><strong>💼 ${escHtml(j.title_en)}</strong><span>${escHtml(j.organisation_en || 'Active Opening')}</span></a>`).join('')}
        ${matchExams.map((e) => `<a class="cr-cross-card" href="/exam-updates/${encodeURIComponent(e.slug)}"><strong>📅 ${escHtml(e.title_en)}</strong><span>${escHtml(e.category)}</span></a>`).join('')}
      </div>
      <div class="jv-card-foot">
        <a class="jv-btn jv-btn--primary" href="/careers/by-qualification/">Explore by Qualification →</a>
        <a class="jv-btn jv-btn--wa" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">🟢 Share on WhatsApp</a>
      </div>
    </section>
  </article>
</main>
${CSO_SHELL_FOOTER}
</body>
</html>`;

  const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'none'";
  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60, s-maxage=300', 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN' }
  });
}

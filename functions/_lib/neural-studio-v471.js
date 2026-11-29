/**
 * Common Sense Odisha — Neural Studio Backend Engine (v471)
 * Additive D1 schema + handlers for Custom Modules, Revisions, Dynamic 301 Redirects,
 * Zero-Result Search Insights, User Reports Inbox, Global Urgent Notice Bar,
 * Job Soft-Delete Trash / Corrigendum / Bulk Archive, Link-Rot HEAD Probe,
 * Media Used-In Lookup, and Bucket A Snapshot Backup Export.
 * Strict CSP-compliant SSR for standalone custom modules.
 */
import { HttpError, json, readJson, validationError } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER } from './ssr-shell.js';

export const CUSTOM_MODULE_TEMPLATES = [
  'notice-feed',
  'editorial-hub',
  'resource-library',
  'directory-table',
  'timeline-tracker',
  'faq-hub',
  'utility-shell',
  'static-page'
];

export const RESERVED_MODULE_SLUGS = new Set([
  'teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships',
  'exam-updates', 'exam-dates', 'admit-cards', 'answer-keys', 'results', 'by-qualification',
  'eligibility-checker', 'scholarship-finder', 'school', 'gk', 'pyqs', 'share',
  'admin', 'api', 'assets', 'files', 'jobs', 'jobs-careers', 'careers', 'schemes',
  'schemes-benefits', 'study-library', 'study', 'utilities', 'community', 'about',
  'guides', 'updates', 'current-affairs', 'support', 'privacy-policy', 'terms-of-use',
  'disclaimer', 'copyright-policy', 'resources', 'student-dashboard', 'candidate',
  'login', 'signup', 'sitemap.xml', 'feed.xml', 'rss.xml', 'feed.json', 'robots.txt', 'sw.js'
]);

let schemaReadyPromise = null;

async function safeExec(db, sql) {
  try { await db.prepare(sql).run(); } catch {}
}

export async function ensureNeuralStudioSchema(db) {
  if (!db) return;
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const stmts = [
        `CREATE TABLE IF NOT EXISTS custom_modules (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          slug TEXT NOT NULL UNIQUE,
          title_en TEXT NOT NULL,
          title_or TEXT NOT NULL DEFAULT '',
          description_en TEXT NOT NULL DEFAULT '',
          description_or TEXT NOT NULL DEFAULT '',
          template_type TEXT NOT NULL DEFAULT 'notice-feed',
          mount_mode TEXT NOT NULL DEFAULT 'standalone',
          parent_hub TEXT NOT NULL DEFAULT '',
          icon TEXT NOT NULL DEFAULT '📄',
          status TEXT NOT NULL DEFAULT 'draft',
          config_json TEXT NOT NULL DEFAULT '{}',
          deleted_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`,
        `CREATE INDEX IF NOT EXISTS idx_custom_modules_status_mount ON custom_modules (status, mount_mode)`,
        `CREATE TABLE IF NOT EXISTS custom_module_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          module_id INTEGER NOT NULL,
          slug TEXT NOT NULL,
          title_en TEXT NOT NULL,
          title_or TEXT NOT NULL DEFAULT '',
          summary_en TEXT NOT NULL DEFAULT '',
          summary_or TEXT NOT NULL DEFAULT '',
          body_en TEXT NOT NULL DEFAULT '',
          body_or TEXT NOT NULL DEFAULT '',
          meta_json TEXT NOT NULL DEFAULT '{}',
          status TEXT NOT NULL DEFAULT 'published',
          sort_order INTEGER NOT NULL DEFAULT 0,
          deleted_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(module_id, slug)
        )`,
        `CREATE INDEX IF NOT EXISTS idx_custom_module_items_mod_status ON custom_module_items (module_id, status, sort_order)`,
        `CREATE TABLE IF NOT EXISTS content_revisions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          post_id TEXT NOT NULL,
          version_no INTEGER NOT NULL DEFAULT 1,
          title TEXT NOT NULL DEFAULT '',
          post_type TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT '',
          snapshot_json TEXT NOT NULL,
          edited_by TEXT NOT NULL DEFAULT '',
          change_note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`,
        `CREATE TABLE IF NOT EXISTS site_redirects (
          old_route TEXT PRIMARY KEY,
          new_route TEXT NOT NULL,
          created_by TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`,
        `CREATE TABLE IF NOT EXISTS search_zero_results (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          query_text TEXT NOT NULL,
          pillar TEXT NOT NULL DEFAULT 'all',
          hit_count INTEGER NOT NULL DEFAULT 1,
          resolved_slug TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'open',
          last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`,
        `CREATE UNIQUE INDEX IF NOT EXISTS idx_search_zero_query_pillar ON search_zero_results (query_text, pillar)`,
        `CREATE INDEX IF NOT EXISTS idx_search_zero_status_hits ON search_zero_results (status, hit_count DESC)`,
        `CREATE TABLE IF NOT EXISTS user_reports_suggestions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          report_type TEXT NOT NULL DEFAULT 'error',
          page_url TEXT NOT NULL DEFAULT '',
          subject TEXT NOT NULL DEFAULT '',
          message TEXT NOT NULL,
          contact_hint TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pending',
          admin_note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`,
        `CREATE INDEX IF NOT EXISTS idx_user_reports_status ON user_reports_suggestions (status, id DESC)`,
        `CREATE TABLE IF NOT EXISTS site_urgent_notice (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          text_en TEXT NOT NULL DEFAULT '',
          text_or TEXT NOT NULL DEFAULT '',
          link_url TEXT NOT NULL DEFAULT '',
          expires_at TEXT,
          is_active INTEGER NOT NULL DEFAULT 0,
          updated_by TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`,
        `INSERT OR IGNORE INTO site_urgent_notice (id, text_en, text_or, link_url, is_active) VALUES (1, '', '', '', 0)`
      ];
      for (const s of stmts) await safeExec(db, s);
      await safeExec(db, `ALTER TABLE job_articles ADD COLUMN deleted_at TEXT`);
      await safeExec(db, `ALTER TABLE job_articles ADD COLUMN corrigendum_json TEXT NOT NULL DEFAULT ''`);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

function slugify(raw, fallback = 'module') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  return s || fallback;
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

async function safeFirst(db, sql, binds = []) {
  try { return await db.prepare(sql).bind(...binds).first(); } catch { return null; }
}

async function safeAll(db, sql, binds = []) {
  try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch { return []; }
}

async function saveRevisionSnapshot(db, entityType, entityId, snapshotObj, note = '', actorEmail = '') {
  if (!db || !entityType || !entityId) return;
  const payload = JSON.stringify(snapshotObj || {});
  const postId = `${String(entityType)}:${String(entityId)}`;
  const verRow = await safeFirst(db, 'SELECT COALESCE(MAX(version_no), 0) AS max_v FROM content_revisions WHERE post_id = ?', [postId]);
  const nextVer = Number((verRow && verRow.max_v) || 0) + 1;
  const title = String((snapshotObj && (snapshotObj.title_en || snapshotObj.title)) || '').slice(0, 180);
  const status = String((snapshotObj && snapshotObj.status) || '').slice(0, 40);
  await db.prepare(
    `INSERT INTO content_revisions (post_id, version_no, title, post_type, status, snapshot_json, edited_by, change_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    postId,
    nextVer,
    title,
    String(entityType).slice(0, 60),
    status,
    payload,
    String(actorEmail || '').slice(0, 120),
    String(note || '').slice(0, 200)
  ).run();
  await safeExec(
    db,
    `DELETE FROM content_revisions WHERE post_id = '${postId.replace(/'/g, '')}' AND id NOT IN (SELECT id FROM content_revisions WHERE post_id = '${postId.replace(/'/g, '')}' ORDER BY id DESC LIMIT 5)`
  );
}

// ============================================================================
// PUBLIC ENDPOINTS & SSR
// ============================================================================
export async function handlePublicUrgentNoticeApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }
  await ensureNeuralStudioSchema(env.DB);
  const row = await safeFirst(env.DB, 'SELECT text_en, text_or, link_url, expires_at, is_active, updated_at FROM site_urgent_notice WHERE id = 1');
  if (!row || Number(row.is_active) !== 1 || (!row.text_en && !row.text_or)) {
    return json({ ok: true, active: false, notice: null }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=60' });
  }
  if (row.expires_at) {
    const exp = Date.parse(row.expires_at);
    if (!Number.isNaN(exp) && exp < Date.now()) {
      return json({ ok: true, active: false, notice: null }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=60' });
    }
  }
  return json({
    ok: true,
    active: true,
    notice: {
      text_en: row.text_en,
      text_or: row.text_or || row.text_en,
      link_url: safeUrl(row.link_url),
      expires_at: row.expires_at || '',
      updated_at: row.updated_at || ''
    }
  }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=60' });
}

export async function handlePublicReportSubmitApi(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureNeuralStudioSchema(env.DB);
  const body = await readJson(request, 12000);
  const reportType = body.report_type === 'suggestion' ? 'suggestion' : 'error';
  const pageUrl = String(body.page_url || '').trim().slice(0, 300);
  const subject = String(body.subject || '').trim().slice(0, 180);
  const message = String(body.message || '').trim().slice(0, 2000);
  const contactHint = String(body.contact_hint || '').trim().slice(0, 120);
  if (message.length < 5) {
    throw validationError({ message: 'Please provide at least 5 characters in your message.' });
  }
  const res = await env.DB.prepare(
    `INSERT INTO user_reports_suggestions (report_type, page_url, subject, message, contact_hint, status) VALUES (?, ?, ?, ?, ?, 'pending')`
  ).bind(reportType, pageUrl, subject, message, contactHint).run();
  return json({ ok: true, id: res.meta && res.meta.last_row_id, status: 'pending' }, 201, { 'Cache-Control': 'no-store' });
}

export async function handlePublicSearchZeroApi(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureNeuralStudioSchema(env.DB);
  const body = await readJson(request, 4000);
  const q = String(body.query_text || body.q || '').trim().toLowerCase().slice(0, 120);
  const pillar = String(body.pillar || 'all').trim().toLowerCase().slice(0, 40) || 'all';
  if (q.length < 3) return json({ ok: true, skipped: true }, 200);
  await env.DB.prepare(
    `INSERT INTO search_zero_results (query_text, pillar, hit_count, status, last_seen_at)
     VALUES (?, ?, 1, 'open', datetime('now'))
     ON CONFLICT(query_text, pillar) DO UPDATE SET hit_count = hit_count + 1, last_seen_at = datetime('now')`
  ).bind(q, pillar).run();
  return json({ ok: true, logged: true }, 200, { 'Cache-Control': 'no-store' });
}

export async function matchDynamicRedirect(env, pathname) {
  if (!env || !env.DB || !pathname) return null;
  await ensureNeuralStudioSchema(env.DB);
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const withSlash = clean === '/' ? '/' : clean + '/';
  const row = await safeFirst(
    env.DB,
    `SELECT old_route, new_route FROM site_redirects WHERE old_route IN (?, ?) LIMIT 1`,
    [clean, withSlash]
  );
  if (!row || !row.new_route) return null;
  return {
    target_path: String(row.new_route),
    status_code: 301
  };
}

export async function renderCustomModuleStandalonePage(request, env, pathname) {
  if (!env || !env.DB || (request.method !== 'GET' && request.method !== 'HEAD')) return null;
  const m = String(pathname || '').match(/^\/([a-z0-9-]+)\/?$/i);
  if (!m) return null;
  const slug = m[1].toLowerCase();
  if (RESERVED_MODULE_SLUGS.has(slug)) return null;

  await ensureNeuralStudioSchema(env.DB);
  const mod = await safeFirst(
    env.DB,
    `SELECT * FROM custom_modules WHERE slug = ? AND status = 'published' AND mount_mode = 'standalone' AND deleted_at IS NULL LIMIT 1`,
    [slug]
  );
  if (!mod) return null;

  const items = await safeAll(
    env.DB,
    `SELECT * FROM custom_module_items WHERE module_id = ? AND status = 'published' AND deleted_at IS NULL ORDER BY sort_order ASC, id DESC LIMIT 100`,
    [mod.id]
  );

  const canonical = `https://csodisha.com/${encodeURIComponent(mod.slug)}/`;
  const title = `${mod.title_en} | Common Sense Odisha`;
  const desc = mod.description_en || `${mod.title_en} — Common Sense Odisha`;

  const cardsHtml = items.length
    ? items.map((it) => `
      <article class="jv-card">
        <div class="jv-card-top"><span class="jv-chip jv-chip--cat">${escHtml(mod.icon || '📄')} ${escHtml(mod.template_type)}</span></div>
        <h2 class="jv-card-title">${escHtml(it.title_en)}</h2>
        ${it.title_or ? `<p class="jv-card-org">${escHtml(it.title_or)}</p>` : ''}
        ${it.summary_en ? `<p>${escHtml(it.summary_en)}</p>` : ''}
        ${it.summary_or ? `<p class="cso-muted">${escHtml(it.summary_or)}</p>` : ''}
      </article>`).join('\n')
    : `<div class="jv-empty" role="status">
        <p class="jv-empty-title">No items published in this module yet.</p>
        <p class="jv-empty-sub">ଏହି ମଡ୍ୟୁଲରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ବିଷୟ ପ୍ରକାଶିତ ହୋଇନାହିଁ।</p>
        <a class="jv-btn jv-btn--primary" href="/">Back to Home →</a>
      </div>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(desc)}">
  <link rel="canonical" href="${canonical}">
  ${CSO_SHELL_HEAD_LINKS}
</head>
<body class="cso-portal-page" data-cso-portal="custom-module" data-cso-module-slug="${escHtml(mod.slug)}">
${CSO_SHELL_HEADER}
<main id="main-content" class="cso-v466-main">
  <section class="ss-hero">
    <h1>${escHtml(mod.icon || '📄')} ${escHtml(mod.title_en)}</h1>
    ${mod.title_or ? `<p>${escHtml(mod.title_or)}</p>` : ''}
    ${mod.description_en ? `<p>${escHtml(mod.description_en)}</p>` : ''}
  </section>
  <section class="jv-grid" aria-label="${escHtml(mod.title_en)}">
    ${cardsHtml}
  </section>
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

// ============================================================================
// ADMIN ENDPOINTS (/api/admin/neural/*)
// ============================================================================
export async function handleNeuralStudioAdminApi(request, env, ctx = null) {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') {
    verifyCsrf(request);
  }
  await ensureNeuralStudioSchema(env.DB);

  const url = new URL(request.url);
  const sub = url.pathname.replace(/^\/api\/admin\/neural\/?/, '').replace(/\/+$/, '');
  const parts = sub ? sub.split('/') : [];

  // 1. Custom Modules CRUD
  if (parts[0] === 'modules') {
    const id = parts[1];
    const action = parts[2];
    if (!id && method === 'GET') {
      const includeTrash = url.searchParams.get('trash') === '1';
      const rows = await safeAll(
        env.DB,
        `SELECT m.*, (SELECT COUNT(*) FROM custom_module_items i WHERE i.module_id = m.id AND i.deleted_at IS NULL) AS items_count
         FROM custom_modules m
         WHERE ${includeTrash ? 'm.deleted_at IS NOT NULL' : 'm.deleted_at IS NULL'}
         ORDER BY m.updated_at DESC`
      );
      return json({ ok: true, modules: rows });
    }
    if (!id && method === 'POST') {
      const body = await readJson(request, 20000);
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) throw validationError({ title_en: 'Module English title is required.' });
      let slug = slugify(body.slug || titleEn, 'custom-module');
      if (RESERVED_MODULE_SLUGS.has(slug)) slug = `${slug}-hub`;
      const tpl = CUSTOM_MODULE_TEMPLATES.includes(body.template_type) ? body.template_type : 'notice-feed';
      const mount = ['standalone', 'dropdown', 'unlisted'].includes(body.mount_mode) ? body.mount_mode : 'standalone';
      const status = ['published', 'draft'].includes(body.status) ? body.status : 'draft';
      const res = await env.DB.prepare(
        `INSERT INTO custom_modules (slug, title_en, title_or, description_en, description_or, template_type, mount_mode, parent_hub, icon, status, config_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        slug,
        titleEn.slice(0, 160),
        String(body.title_or || '').trim().slice(0, 160),
        String(body.description_en || '').trim().slice(0, 600),
        String(body.description_or || '').trim().slice(0, 600),
        tpl,
        mount,
        String(body.parent_hub || '').trim().slice(0, 60),
        String(body.icon || '📄').trim().slice(0, 16),
        status,
        JSON.stringify(body.config || {})
      ).run();
      const created = await safeFirst(env.DB, 'SELECT * FROM custom_modules WHERE id = ?', [res.meta.last_row_id]);
      await audit(env, request, actor, 'neural.module.create', 'custom_modules', String(created.id), { slug });
      return json({ ok: true, module: created }, 201);
    }
    if (id && action === 'items') {
      if (method === 'GET') {
        const items = await safeAll(env.DB, 'SELECT * FROM custom_module_items WHERE module_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC, id DESC', [id]);
        return json({ ok: true, items });
      }
      if (method === 'POST') {
        const body = await readJson(request, 30000);
        const titleEn = String(body.title_en || '').trim();
        if (!titleEn) throw validationError({ title_en: 'Item title is required.' });
        const slug = slugify(body.slug || titleEn, `item-${Date.now().toString(36)}`);
        const status = body.status === 'draft' ? 'draft' : 'published';
        const res = await env.DB.prepare(
          `INSERT INTO custom_module_items (module_id, slug, title_en, title_or, summary_en, summary_or, body_en, body_or, meta_json, status, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          id, slug, titleEn.slice(0, 200),
          String(body.title_or || '').trim().slice(0, 200),
          String(body.summary_en || '').trim().slice(0, 800),
          String(body.summary_or || '').trim().slice(0, 800),
          String(body.body_en || '').trim().slice(0, 20000),
          String(body.body_or || '').trim().slice(0, 20000),
          JSON.stringify(body.meta || {}),
          status,
          Number(body.sort_order || 0)
        ).run();
        const item = await safeFirst(env.DB, 'SELECT * FROM custom_module_items WHERE id = ?', [res.meta.last_row_id]);
        return json({ ok: true, item }, 201);
      }
    }
    if (id && action === 'restore' && method === 'POST') {
      await env.DB.prepare("UPDATE custom_modules SET deleted_at = NULL, status = 'draft', updated_at = datetime('now') WHERE id = ?").bind(id).run();
      return json({ ok: true, restored: true });
    }
    if (id && (method === 'PUT' || method === 'PATCH')) {
      const prev = await safeFirst(env.DB, 'SELECT * FROM custom_modules WHERE id = ?', [id]);
      if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Module not found');
      await saveRevisionSnapshot(env.DB, 'custom_modules', id, prev, 'Auto-snapshot before edit', actor.email);
      const body = await readJson(request, 20000);
      const nextStatus = ['published', 'draft', 'trash'].includes(body.status) ? body.status : prev.status;
      await env.DB.prepare(
        `UPDATE custom_modules SET title_en = ?, title_or = ?, description_en = ?, description_or = ?, template_type = ?, mount_mode = ?, parent_hub = ?, icon = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
      ).bind(
        String(body.title_en !== undefined ? body.title_en : prev.title_en).trim().slice(0, 160),
        String(body.title_or !== undefined ? body.title_or : prev.title_or).trim().slice(0, 160),
        String(body.description_en !== undefined ? body.description_en : prev.description_en).trim().slice(0, 600),
        String(body.description_or !== undefined ? body.description_or : prev.description_or).trim().slice(0, 600),
        CUSTOM_MODULE_TEMPLATES.includes(body.template_type) ? body.template_type : prev.template_type,
        ['standalone', 'dropdown', 'unlisted'].includes(body.mount_mode) ? body.mount_mode : prev.mount_mode,
        String(body.parent_hub !== undefined ? body.parent_hub : prev.parent_hub).trim().slice(0, 60),
        String(body.icon !== undefined ? body.icon : prev.icon).trim().slice(0, 16),
        nextStatus,
        id
      ).run();
      await invalidateAllPublicCaches(request).catch(() => {});
      const updated = await safeFirst(env.DB, 'SELECT * FROM custom_modules WHERE id = ?', [id]);
      return json({ ok: true, module: updated });
    }
    if (id && method === 'DELETE') {
      if (url.searchParams.get('purge') === '1') {
        await env.DB.prepare('DELETE FROM custom_module_items WHERE module_id = ?').bind(id).run();
        await env.DB.prepare('DELETE FROM custom_modules WHERE id = ?').bind(id).run();
      } else {
        await env.DB.prepare("UPDATE custom_modules SET deleted_at = datetime('now'), status = 'trash', updated_at = datetime('now') WHERE id = ?").bind(id).run();
      }
      await invalidateAllPublicCaches(request).catch(() => {});
      return json({ ok: true, deleted: true });
    }
  }

  if (parts[0] === 'module-items' && parts[1]) {
    const itemId = parts[1];
    if (method === 'PUT' || method === 'PATCH') {
      const prev = await safeFirst(env.DB, 'SELECT * FROM custom_module_items WHERE id = ?', [itemId]);
      if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Module item not found');
      await saveRevisionSnapshot(env.DB, 'custom_module_items', itemId, prev, 'Auto-snapshot before edit', actor.email);
      const body = await readJson(request, 30000);
      await env.DB.prepare(
        `UPDATE custom_module_items SET title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, body_en = ?, body_or = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
      ).bind(
        String(body.title_en !== undefined ? body.title_en : prev.title_en).trim().slice(0, 200),
        String(body.title_or !== undefined ? body.title_or : prev.title_or).trim().slice(0, 200),
        String(body.summary_en !== undefined ? body.summary_en : prev.summary_en).trim().slice(0, 800),
        String(body.summary_or !== undefined ? body.summary_or : prev.summary_or).trim().slice(0, 800),
        String(body.body_en !== undefined ? body.body_en : prev.body_en).trim().slice(0, 20000),
        String(body.body_or !== undefined ? body.body_or : prev.body_or).trim().slice(0, 20000),
        body.status === 'draft' ? 'draft' : 'published',
        itemId
      ).run();
      return json({ ok: true, updated: true });
    }
    if (method === 'DELETE') {
      await env.DB.prepare("UPDATE custom_module_items SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").bind(itemId).run();
      return json({ ok: true, deleted: true });
    }
  }

  // 2. Content Revisions (Last 5 + Rollback)
  if (parts[0] === 'revisions') {
    if (!parts[1] && method === 'GET') {
      const et = String(url.searchParams.get('entity_type') || '').trim();
      const eid = String(url.searchParams.get('entity_id') || '').trim();
      if (!et || !eid) return json({ ok: true, revisions: [] });
      const postId = `${et}:${eid}`;
      const rows = await safeAll(
        env.DB,
        'SELECT id, post_id, version_no, title, post_type, status, snapshot_json, edited_by, change_note, created_at FROM content_revisions WHERE post_id = ? OR (post_type = ? AND post_id = ?) ORDER BY id DESC LIMIT 5',
        [postId, et, eid]
      );
      return json({
        ok: true,
        revisions: rows.map((r) => ({
          ...r,
          entity_type: r.post_type || et,
          entity_id: eid,
          note: r.change_note || '',
          created_by: r.edited_by || ''
        }))
      });
    }
    if (!parts[1] && method === 'POST') {
      const body = await readJson(request, 50000);
      await saveRevisionSnapshot(env.DB, body.entity_type, body.entity_id, body.snapshot || {}, body.note || 'Manual snapshot', actor.email);
      return json({ ok: true }, 201);
    }
    if ((parts[1] === 'rollback' || parts[2] === 'rollback') && method === 'POST') {
      let body = {};
      try { body = await readJson(request, 8000); } catch {}
      const revId = parts[1] === 'rollback' ? body.revision_id : parts[1];
      const rev = await safeFirst(env.DB, 'SELECT * FROM content_revisions WHERE id = ?', [revId]);
      if (!rev) throw new HttpError(404, 'NOT_FOUND', 'Revision not found');
      let snap = {};
      try { snap = JSON.parse(rev.snapshot_json || '{}'); } catch {}
      const et = rev.post_type || String(rev.post_id || '').split(':')[0];
      const eid = String(rev.post_id || '').includes(':') ? String(rev.post_id).split(':').slice(1).join(':') : rev.post_id;
      if (et === 'custom_modules') {
        await env.DB.prepare("UPDATE custom_modules SET title_en = ?, title_or = ?, description_en = ?, description_or = ?, status = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(snap.title_en || '', snap.title_or || '', snap.description_en || '', snap.description_or || '', snap.status || 'draft', eid).run();
      } else if (et === 'job_articles' || et === 'job') {
        await env.DB.prepare("UPDATE job_articles SET title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, last_date = ?, corrigendum_json = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(snap.title_en || '', snap.title_or || '', snap.summary_en || '', snap.summary_or || '', snap.last_date || '', snap.corrigendum_json || '', eid).run();
      }
      return json({ ok: true, restored: true, snapshot: snap });
    }
  }

  // 3. Dynamic D1 301 Redirects CRUD
  if (parts[0] === 'redirects') {
    if (!parts[1] && method === 'GET') {
      const rows = await safeAll(env.DB, 'SELECT old_route, new_route, created_by, created_at FROM site_redirects ORDER BY created_at DESC LIMIT 200');
      return json({
        ok: true,
        redirects: rows.map((r) => ({
          id: r.old_route,
          old_route: r.old_route,
          new_route: r.new_route,
          source_path: r.old_route,
          target_path: r.new_route,
          status_code: 301,
          is_active: 1,
          created_by: r.created_by || '',
          created_at: r.created_at || ''
        }))
      });
    }
    if (!parts[1] && method === 'POST') {
      const body = await readJson(request, 8000);
      const src = '/' + String(body.source_path || body.old_route || '').trim().replace(/^\/+/, '');
      const tgt = String(body.target_path || body.new_route || '').trim();
      if (src.length < 2 || !tgt.startsWith('/')) throw validationError({ source_path: 'Both source_path and target_path must start with /' });
      await env.DB.prepare(
        `INSERT INTO site_redirects (old_route, new_route, created_by) VALUES (?, ?, ?)
         ON CONFLICT(old_route) DO UPDATE SET new_route = excluded.new_route, created_by = excluded.created_by`
      ).bind(src, tgt, actor.email || 'admin').run();
      return json({ ok: true, id: src, source_path: src, target_path: tgt, status_code: 301 }, 201);
    }
    if (parts[1] && (method === 'PUT' || method === 'PATCH')) {
      const oldRoute = decodeURIComponent(parts.slice(1).join('/'));
      const body = await readJson(request, 8000);
      const tgt = String(body.target_path || body.new_route || '').trim();
      if (tgt.startsWith('/')) {
        await env.DB.prepare('UPDATE site_redirects SET new_route = ? WHERE old_route = ?').bind(tgt, oldRoute).run();
      }
      return json({ ok: true });
    }
    if (parts[1] && method === 'DELETE') {
      const oldRoute = decodeURIComponent(parts.slice(1).join('/'));
      const withLeading = oldRoute.startsWith('/') ? oldRoute : '/' + oldRoute;
      await env.DB.prepare('DELETE FROM site_redirects WHERE old_route IN (?, ?)').bind(oldRoute, withLeading).run();
      return json({ ok: true });
    }
  }

  // 4. Zero-Result Search Queries & Analytics
  if (parts[0] === 'search-zero' || parts[0] === 'zero-results') {
    if (!parts[1] && method === 'GET') {
      const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') || 100)));
      const rows = await safeAll(env.DB, 'SELECT * FROM search_zero_results ORDER BY hit_count DESC, last_seen_at DESC LIMIT ?', [limit]);
      return json({ ok: true, items: rows, queries: rows });
    }
    if (parts[1] === 'clear-noise' && method === 'POST') {
      const r = await env.DB.prepare(
        `DELETE FROM search_zero_results
         WHERE length(trim(query_text)) < 3
            OR lower(trim(query_text)) IN ('test', 'testing', 'asdf', 'aaa', '123', '1234', 'qqq', 'xxx', 'st', 'sts', 'stsc')`
      ).run();
      return json({ ok: true, deleted: (r.meta && r.meta.changes) || 0 });
    }
    if (parts[1] && (method === 'PATCH' || method === 'PUT')) {
      const body = await readJson(request, 4000);
      await env.DB.prepare('UPDATE search_zero_results SET status = ?, resolved_slug = ? WHERE id = ?')
        .bind(String(body.status || 'resolved'), String(body.resolved_slug || '').slice(0, 120), parts[1]).run();
      return json({ ok: true });
    }
  }

  if (parts[0] === 'analytics' && method === 'GET') {
    const [topJobs, zeroRows, recentPubs] = await Promise.all([
      safeAll(env.DB, 'SELECT id, slug, title_en, views_count, apply_clicks_count, pdf_downloads_count FROM job_articles WHERE deleted_at IS NULL ORDER BY views_count DESC LIMIT 8'),
      safeAll(env.DB, "SELECT query_text, pillar, hit_count, status, last_seen_at FROM search_zero_results WHERE status = 'open' ORDER BY hit_count DESC LIMIT 12"),
      safeAll(env.DB, "SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS cnt FROM job_articles WHERE created_at >= date('now', '-30 days') GROUP BY substr(created_at, 1, 10) ORDER BY day ASC")
    ]);
    return json({ ok: true, top_jobs: topJobs, zero_results: zeroRows, velocity_30d: recentPubs });
  }

  // 5. User Reports & Suggestions Inbox
  if (parts[0] === 'reports') {
    if (!parts[1] && method === 'GET') {
      const rows = await safeAll(env.DB, 'SELECT * FROM user_reports_suggestions ORDER BY id DESC LIMIT 150');
      return json({ ok: true, reports: rows });
    }
    if (parts[1] && (method === 'PATCH' || method === 'PUT')) {
      const body = await readJson(request, 4000);
      await env.DB.prepare("UPDATE user_reports_suggestions SET status = ?, admin_note = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(String(body.status || 'resolved'), String(body.admin_note || '').slice(0, 400), parts[1]).run();
      return json({ ok: true });
    }
    if (parts[1] && method === 'DELETE') {
      await env.DB.prepare('DELETE FROM user_reports_suggestions WHERE id = ?').bind(parts[1]).run();
      return json({ ok: true });
    }
  }

  // 6. Global Urgent Notice Bar
  if (parts[0] === 'urgent-notice') {
    if (method === 'GET') {
      const row = await safeFirst(env.DB, 'SELECT * FROM site_urgent_notice WHERE id = 1');
      return json({ ok: true, notice: row || { id: 1, text_en: '', text_or: '', link_url: '', expires_at: '', is_active: 0 } });
    }
    if (method === 'PUT' || method === 'POST') {
      const body = await readJson(request, 8000);
      await env.DB.prepare(
        `UPDATE site_urgent_notice SET text_en = ?, text_or = ?, link_url = ?, expires_at = ?, is_active = ?, updated_by = ?, updated_at = datetime('now') WHERE id = 1`
      ).bind(
        String(body.text_en || '').trim().slice(0, 260),
        String(body.text_or || '').trim().slice(0, 260),
        safeUrl(body.link_url),
        body.expires_at ? String(body.expires_at).trim().slice(0, 40) : null,
        body.is_active ? 1 : 0,
        actor.email || 'admin'
      ).run();
      await invalidateAllPublicCaches(request).catch(() => {});
      return json({ ok: true, saved: true });
    }
  }

  // 7. Job Articles Soft-Delete Trash, Corrigendum & Bulk Archive Overdue
  if (parts[0] === 'jobs') {
    if (parts[1] === 'trash' && method === 'GET') {
      const rows = await safeAll(env.DB, 'SELECT id, slug, title_en, organisation_en, last_date, deleted_at FROM job_articles WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 100');
      return json({ ok: true, items: rows });
    }
    if (parts[1] === 'archive-overdue' && method === 'POST') {
      const r = await env.DB.prepare(
        `UPDATE job_articles SET is_published = 0, lifecycle_stage = 'closed', updated_at = datetime('now')
         WHERE deleted_at IS NULL AND is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND substr(last_date, 1, 10) < date('now')`
      ).run();
      await invalidateAllPublicCaches(request).catch(() => {});
      return json({ ok: true, archived: (r.meta && r.meta.changes) || 0 });
    }
    if (parts[1] && parts[2] === 'trash' && method === 'POST') {
      await env.DB.prepare("UPDATE job_articles SET deleted_at = datetime('now'), is_published = 0, updated_at = datetime('now') WHERE id = ?").bind(parts[1]).run();
      await invalidateAllPublicCaches(request).catch(() => {});
      return json({ ok: true, trashed: true });
    }
    if (parts[1] && parts[2] === 'restore' && method === 'POST') {
      await env.DB.prepare("UPDATE job_articles SET deleted_at = NULL, updated_at = datetime('now') WHERE id = ?").bind(parts[1]).run();
      return json({ ok: true, restored: true });
    }
    if (parts[1] && parts[2] === 'purge' && method === 'DELETE') {
      await env.DB.prepare('DELETE FROM job_articles WHERE id = ?').bind(parts[1]).run();
      return json({ ok: true, purged: true });
    }
    if (parts[1] && parts[2] === 'corrigendum' && method === 'POST') {
      const prev = await safeFirst(env.DB, 'SELECT * FROM job_articles WHERE id = ?', [parts[1]]);
      if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Job not found');
      await saveRevisionSnapshot(env.DB, 'job_articles', parts[1], prev, 'Before corrigendum', actor.email);
      const body = await readJson(request, 12000);
      const corr = {
        date: new Date().toISOString().slice(0, 10),
        note_en: String(body.note_en || '').trim().slice(0, 400),
        note_or: String(body.note_or || '').trim().slice(0, 400),
        extended_last_date: String(body.extended_last_date || '').trim().slice(0, 20)
      };
      await env.DB.prepare(
        `UPDATE job_articles SET corrigendum_json = ?, last_date = COALESCE(NULLIF(?, ''), last_date), corrigendum_note_en = COALESCE(NULLIF(?, ''), corrigendum_note_en), corrigendum_note_or = COALESCE(NULLIF(?, ''), corrigendum_note_or), updated_at = datetime('now') WHERE id = ?`
      ).bind(JSON.stringify(corr), corr.extended_last_date, corr.note_en, corr.note_or, parts[1]).run();
      await invalidateAllPublicCaches(request).catch(() => {});
      return json({ ok: true, corrigendum: corr, slug: prev.slug });
    }
  }

  // 8. External .gov.in / PDF Link-Rot HEAD Probe
  if (parts[0] === 'link-check' && method === 'POST') {
    let body = {};
    try { body = await readJson(request, 20000); } catch {}
    let targets = Array.isArray(body.urls) ? body.urls.slice(0, 25).map((u) => ({ url: String(u), source: 'manual' })) : [];
    if (!targets.length) {
      const jobUrls = await safeAll(env.DB, "SELECT title_en, official_apply_url, notification_pdf_url FROM job_articles WHERE is_published = 1 AND deleted_at IS NULL LIMIT 15");
      jobUrls.forEach((j) => {
        if (j.official_apply_url && /^https?:\/\//i.test(j.official_apply_url)) targets.push({ url: j.official_apply_url, source: j.title_en });
        if (j.notification_pdf_url && /^https?:\/\//i.test(j.notification_pdf_url)) targets.push({ url: j.notification_pdf_url, source: j.title_en + ' (PDF)' });
      });
      targets = targets.slice(0, 20);
    }
    const results = await Promise.all(targets.map(async (item) => {
      const t0 = Date.now();
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 4000);
      try {
        let res = await fetch(item.url, { method: 'HEAD', redirect: 'follow', signal: ac.signal });
        if (res.status === 405 || res.status === 403) {
          res = await fetch(item.url, { method: 'GET', redirect: 'follow', signal: ac.signal });
        }
        clearTimeout(timer);
        return { url: item.url, source: item.source, status: res.status, ok: res.ok, ms: Date.now() - t0 };
      } catch (err) {
        clearTimeout(timer);
        return { url: item.url, source: item.source, status: 0, ok: false, ms: Date.now() - t0, error: String(err && err.name || 'fetch_error') };
      }
    }));
    return json({ ok: true, checked: results.length, results });
  }

  // 9. Media Used-In Lookup
  if (parts[0] === 'media-used-in' && method === 'GET') {
    const target = String(url.searchParams.get('url') || '').trim();
    if (!target) return json({ ok: true, used_in: [] });
    const pat = `%${target}%`;
    const [jobs, schemes, study] = await Promise.all([
      safeAll(env.DB, 'SELECT id, slug, title_en FROM job_articles WHERE notification_pdf_url LIKE ? OR syllabus_pdf_url LIKE ? OR cover_image_url LIKE ? LIMIT 10', [pat, pat, pat]),
      safeAll(env.DB, 'SELECT id, slug, title_en FROM scheme_articles WHERE official_pdf_url LIKE ? OR cover_image_url LIKE ? LIMIT 10', [pat, pat]),
      safeAll(env.DB, 'SELECT id, slug, title_en FROM study_articles WHERE notes_pdf_url LIKE ? OR pyq_pdf_url LIKE ? OR syllabus_pdf_url LIKE ? LIMIT 10', [pat, pat, pat])
    ]);
    const usedIn = [
      ...jobs.map((r) => ({ hub: 'Jobs', id: r.id, slug: r.slug, title: r.title_en })),
      ...schemes.map((r) => ({ hub: 'Schemes', id: r.id, slug: r.slug, title: r.title_en })),
      ...study.map((r) => ({ hub: 'Study', id: r.id, slug: r.slug, title: r.title_en }))
    ];
    return json({ ok: true, used_in: usedIn });
  }

  // 10. Bucket A Live Row Counts & JSON Snapshot Backup Export
  if (parts[0] === 'backup-summary' && method === 'GET') {
    const tables = ['job_articles', 'informative_guides', 'cso_current_affairs', 'scheme_articles', 'media_files', 'media_assets', 'custom_modules', 'site_redirects', 'user_reports_suggestions'];
    const counts = {};
    for (const tbl of tables) {
      const r = await safeFirst(env.DB, `SELECT COUNT(*) AS n FROM ${tbl}`);
      counts[tbl] = Number((r && r.n) || 0);
    }
    return json({ ok: true, generated_at: new Date().toISOString(), counts });
  }

  if (parts[0] === 'backup-export' && method === 'GET') {
    const tables = ['job_articles', 'informative_guides', 'cso_current_affairs', 'scheme_articles', 'media_files', 'media_assets', 'custom_modules', 'custom_module_items', 'site_redirects', 'site_urgent_notice'];
    const dump = { exported_at: new Date().toISOString(), actor: actor.email || 'admin', tables: {} };
    for (const tbl of tables) {
      dump.tables[tbl] = await safeAll(env.DB, `SELECT * FROM ${tbl} LIMIT 2000`);
    }
    return new Response(JSON.stringify(dump, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="csodisha-d1-snapshot-${new Date().toISOString().slice(0, 10)}.json"`,
        'Cache-Control': 'no-store'
      }
    });
  }

  throw new HttpError(404, 'NOT_FOUND', `Unknown neural studio endpoint: /api/admin/neural/${sub}`);
}

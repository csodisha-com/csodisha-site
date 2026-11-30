/**
 * Common Sense Odisha — Utilities & 30-District Atlas Engine (v478)
 * Powers:
 *  - Public read APIs: /api/public/utilities/districts, /portals, /holidays
 *  - Admin Studio #8 APIs: /api/admin/utilities/districts*, /portals*, /holidays*
 *  - Canonical 24 flat utility slugs (extensionless URLs)
 * Strict CSP-compliant, zero Bucket A mutations.
 */
import { HttpError, json, readJson, validationError } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';

export const UTILITY_SLUGS = [
  'odisha-atlas', 'pincode-finder', 'odisha-land-converter',
  'photo-resizer', 'passport-photo-sheet', 'pdf-compressor', 'images-to-pdf', 'media-converter', 'document-scanner', 'resume-maker',
  'age-calculator', 'negative-marking-calculator', 'cgpa-percentage-converter', 'odisha-salary-calculator', 'pet-physical-checker', 'odia-typing-counter', 'electricity-solar-calculator',
  'govt-portals', 'edistrict-certificate-helper', 'dbt-ifsc-lookup', 'apaar-abc-id-helper',
  'calendar',
  'helplines', 'otr-document-checklist'
];

let schemaReady = null;
async function safeExec(db, sql) { try { await db.prepare(sql).run(); } catch {} }
async function safeFirst(db, sql, binds = []) { try { return await db.prepare(sql).bind(...binds).first(); } catch { return null; } }
async function safeAll(db, sql, binds = []) { try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch { return []; } }

export async function ensureUtilitiesSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await safeExec(db, `CREATE TABLE IF NOT EXISTS odisha_districts (
        slug TEXT PRIMARY KEY,
        name_en TEXT NOT NULL,
        name_or TEXT NOT NULL DEFAULT '',
        division TEXT NOT NULL DEFAULT 'Central',
        hq_en TEXT NOT NULL DEFAULT '',
        hq_or TEXT NOT NULL DEFAULT '',
        area_sqkm INTEGER NOT NULL DEFAULT 0,
        subdivisions_json TEXT NOT NULL DEFAULT '[]',
        blocks_json TEXT NOT NULL DEFAULT '[]',
        tehsils_json TEXT NOT NULL DEFAULT '[]',
        rivers_en TEXT NOT NULL DEFAULT '',
        gi_tags_en TEXT NOT NULL DEFAULT '',
        collectorate_url TEXT NOT NULL DEFAULT '',
        pin_prefixes TEXT NOT NULL DEFAULT '',
        deleted_at TEXT DEFAULT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`);
      await safeExec(db, `CREATE TABLE IF NOT EXISTS govt_portals_directory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL DEFAULT 'citizen-services',
        title_en TEXT NOT NULL,
        title_or TEXT NOT NULL DEFAULT '',
        domain_badge TEXT NOT NULL DEFAULT '.gov.in',
        official_url TEXT NOT NULL UNIQUE,
        helpline TEXT NOT NULL DEFAULT '',
        summary_en TEXT NOT NULL DEFAULT '',
        summary_or TEXT NOT NULL DEFAULT '',
        is_featured INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        deleted_at TEXT DEFAULT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`);
      await safeExec(db, `CREATE TABLE IF NOT EXISTS odisha_holidays (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        holiday_date TEXT NOT NULL,
        year_num INTEGER NOT NULL DEFAULT 2026,
        title_en TEXT NOT NULL,
        title_or TEXT NOT NULL DEFAULT '',
        holiday_type TEXT NOT NULL DEFAULT 'gazetted',
        notes_en TEXT NOT NULL DEFAULT '',
        deleted_at TEXT DEFAULT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(holiday_date, title_en)
      )`);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

function safeHttpsUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString().slice(0, 500);
  } catch {}
  return '';
}

function detectDomainBadge(urlStr) {
  try {
    const h = new URL(urlStr).hostname.toLowerCase();
    if (h.endsWith('.gov.in')) return '.gov.in';
    if (h.endsWith('.nic.in')) return '.nic.in';
    if (h.endsWith('.org.in')) return '.org.in';
  } catch {}
  return '';
}

function parseArr(raw) {
  if (Array.isArray(raw)) return raw;
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

async function purgeUtilitiesCaches(request, ctx = null) {
  const paths = [
    '/utilities/', '/utilities/odisha-atlas', '/utilities/govt-portals', '/utilities/calendar',
    '/api/public/utilities/districts', '/api/public/utilities/portals', '/api/public/utilities/holidays',
    '/api/public/search-index', '/sitemap.xml'
  ];
  const task = invalidateAllPublicCaches(request, paths).catch(() => {});
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
  await task;
}

function dedupeDistrictRows(rows) {
  const map = new Map();
  for (const r of (rows || [])) {
    const key = String(r.slug || r.name_en || '').trim().toLowerCase().replace(/^nabrangpur$/, 'nabarangpur');
    if (!key) continue;
    const prev = map.get(key);
    const curBlocks = parseArr(r.blocks_json);
    if (!prev || curBlocks.length > prev.blocks.length) {
      map.set(key, {
        ...r,
        slug: key,
        subdivisions: parseArr(r.subdivisions_json),
        blocks: curBlocks,
        tehsils: parseArr(r.tehsils_json)
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    const dc = String(a.division || '').localeCompare(String(b.division || ''));
    return dc !== 0 ? dc : String(a.name_en || '').localeCompare(String(b.name_en || ''));
  });
}

// ============================================================================
// PUBLIC READ ENDPOINTS
// ============================================================================
export async function handlePublicUtilitiesApi(request, env, sub) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureUtilitiesSchema(env.DB);
  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

  if (sub === 'districts') {
    const division = String(url.searchParams.get('division') || '').trim().toLowerCase();
    const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
    const rawRows = await safeAll(env.DB, `SELECT * FROM odisha_districts WHERE deleted_at IS NULL ORDER BY division ASC, name_en ASC`);
    const rows = dedupeDistrictRows(rawRows).filter((r) => {
      if (slug && r.slug !== slug) return false;
      if (division && division !== 'all' && r.division.toLowerCase() !== division) return false;
      if (q) {
        const hay = `${r.name_en} ${r.name_or} ${r.hq_en} ${r.blocks_json} ${r.rivers_en} ${r.gi_tags_en} ${r.pin_prefixes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return json({ ok: true, count: rows.length, items: rows }, 200, { 'Cache-Control': 'public, max-age=120, s-maxage=600' });
  }

  if (sub === 'portals') {
    const cat = String(url.searchParams.get('category') || '').trim().toLowerCase();
    let rows = await safeAll(env.DB, `SELECT * FROM govt_portals_directory WHERE deleted_at IS NULL ORDER BY is_featured DESC, sort_order ASC, id ASC`);
    rows = rows.filter((r) => {
      if (cat && cat !== 'all' && r.category.toLowerCase() !== cat) return false;
      if (q && !`${r.title_en} ${r.title_or} ${r.official_url} ${r.summary_en} ${r.helpline}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return json({ ok: true, count: rows.length, items: rows }, 200, { 'Cache-Control': 'public, max-age=120, s-maxage=600' });
  }

  if (sub === 'holidays') {
    const year = String(url.searchParams.get('year') || '').trim();
    const type = String(url.searchParams.get('type') || '').trim().toLowerCase();
    let rows = await safeAll(env.DB, `SELECT * FROM odisha_holidays WHERE deleted_at IS NULL ORDER BY holiday_date ASC`);
    rows = rows.filter((r) => {
      if (year && year !== 'all' && String(r.year_num) !== year) return false;
      if (type && type !== 'all' && r.holiday_type.toLowerCase() !== type) return false;
      if (q && !`${r.title_en} ${r.title_or} ${r.notes_en} ${r.holiday_date}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return json({ ok: true, count: rows.length, items: rows }, 200, { 'Cache-Control': 'public, max-age=120, s-maxage=600' });
  }

  throw new HttpError(404, 'NOT_FOUND', 'Unknown public utilities endpoint');
}

// ============================================================================
// ADMIN ENDPOINTS — #8 Utilities & Atlas (3 Tabs)
// ============================================================================
export async function handleAdminUtilitiesApi(request, env, ctx = null, subPath = '') {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureUtilitiesSchema(env.DB);

  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');
  const parts = cleanSub ? cleanSub.split('/') : [];
  const area = parts[0] || 'districts';
  const id = parts[1] ? decodeURIComponent(parts[1]) : '';
  const action = parts[2] || '';

  // --- TAB 1: 30-DISTRICT ODISHA ATLAS & BLOCKS ---
  if (area === 'districts') {
    if (!id && method === 'GET') {
      const rawRows = await safeAll(env.DB, `SELECT * FROM odisha_districts WHERE deleted_at IS NULL ORDER BY division ASC, name_en ASC`);
      const items = dedupeDistrictRows(rawRows);
      return json({ ok: true, count: items.length, items });
    }
    if (id && (method === 'PUT' || method === 'PATCH')) {
      const prev = await safeFirst(env.DB, `SELECT * FROM odisha_districts WHERE slug = ?`, [id]);
      if (!prev) throw new HttpError(404, 'NOT_FOUND', 'District not found');
      const body = await readJson(request, 25000);
      const blocksJson = Array.isArray(body.blocks) ? JSON.stringify(body.blocks) : (body.blocks_json !== undefined ? String(body.blocks_json) : prev.blocks_json);
      const tehsilsJson = Array.isArray(body.tehsils) ? JSON.stringify(body.tehsils) : (body.tehsils_json !== undefined ? String(body.tehsils_json) : prev.tehsils_json);
      const subsJson = Array.isArray(body.subdivisions) ? JSON.stringify(body.subdivisions) : (body.subdivisions_json !== undefined ? String(body.subdivisions_json) : prev.subdivisions_json);
      await env.DB.prepare(
        `UPDATE odisha_districts SET name_en = ?, name_or = ?, division = ?, hq_en = ?, hq_or = ?, area_sqkm = ?, subdivisions_json = ?, blocks_json = ?, tehsils_json = ?, rivers_en = ?, gi_tags_en = ?, collectorate_url = ?, pin_prefixes = ?, updated_at = datetime('now') WHERE slug = ?`
      ).bind(
        String(body.name_en !== undefined ? body.name_en : prev.name_en).slice(0, 80),
        String(body.name_or !== undefined ? body.name_or : prev.name_or).slice(0, 100),
        ['Central', 'Northern', 'Southern'].includes(body.division) ? body.division : prev.division,
        String(body.hq_en !== undefined ? body.hq_en : prev.hq_en).slice(0, 100),
        String(body.hq_or !== undefined ? body.hq_or : prev.hq_or).slice(0, 100),
        Number(body.area_sqkm !== undefined ? body.area_sqkm : prev.area_sqkm),
        subsJson, blocksJson, tehsilsJson,
        String(body.rivers_en !== undefined ? body.rivers_en : prev.rivers_en).slice(0, 260),
        String(body.gi_tags_en !== undefined ? body.gi_tags_en : prev.gi_tags_en).slice(0, 320),
        body.collectorate_url !== undefined ? safeHttpsUrl(body.collectorate_url) : prev.collectorate_url,
        String(body.pin_prefixes !== undefined ? body.pin_prefixes : prev.pin_prefixes).slice(0, 80),
        id
      ).run();
      await audit(env, request, actor, 'utilities.district.update', 'odisha_districts', id, {});
      await purgeUtilitiesCaches(request, ctx);
      const item = await safeFirst(env.DB, `SELECT * FROM odisha_districts WHERE slug = ?`, [id]);
      return json({ ok: true, item });
    }
  }

  // --- TAB 2: VERIFIED .GOV.IN PORTALS & HELPLINES ---
  if (area === 'portals') {
    if (!id && method === 'GET') {
      const trash = url.searchParams.get('trash') === '1';
      const items = await safeAll(env.DB, `SELECT * FROM govt_portals_directory WHERE ${trash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'} ORDER BY is_featured DESC, sort_order ASC, id ASC`);
      return json({ ok: true, count: items.length, items });
    }
    if (!id && method === 'POST') {
      const body = await readJson(request, 12000);
      const titleEn = String(body.title_en || '').trim();
      const officialUrl = safeHttpsUrl(body.official_url || '');
      if (!titleEn) throw validationError({ title_en: 'Portal title is required.' });
      if (!officialUrl) throw validationError({ official_url: 'Valid official HTTPS URL is required.' });
      const badge = detectDomainBadge(officialUrl);
      if (!badge) throw validationError({ official_url: 'Verified portals must use a .gov.in, .nic.in, or .org.in domain.' });
      const res = await env.DB.prepare(
        `INSERT INTO govt_portals_directory (category, title_en, title_or, domain_badge, official_url, helpline, summary_en, summary_or, is_featured, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        String(body.category || 'citizen-services').slice(0, 60),
        titleEn.slice(0, 180), String(body.title_or || '').slice(0, 200),
        badge, officialUrl, String(body.helpline || '').slice(0, 80),
        String(body.summary_en || '').slice(0, 500), String(body.summary_or || '').slice(0, 500),
        body.is_featured ? 1 : 0, Number(body.sort_order || 10)
      ).run();
      await purgeUtilitiesCaches(request, ctx);
      const item = await safeFirst(env.DB, `SELECT * FROM govt_portals_directory WHERE id = ?`, [res.meta.last_row_id]);
      return json({ ok: true, item }, 201);
    }
    if (id && action === 'restore' && method === 'POST') {
      await env.DB.prepare(`UPDATE govt_portals_directory SET deleted_at = NULL, updated_at = datetime('now') WHERE id = ?`).bind(id).run();
      await purgeUtilitiesCaches(request, ctx);
      return json({ ok: true, restored: true });
    }
    if (id && (method === 'PUT' || method === 'PATCH')) {
      const prev = await safeFirst(env.DB, `SELECT * FROM govt_portals_directory WHERE id = ?`, [id]);
      if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Portal not found');
      const body = await readJson(request, 12000);
      const nextUrl = body.official_url !== undefined ? safeHttpsUrl(body.official_url) : prev.official_url;
      const badge = detectDomainBadge(nextUrl);
      if (!badge) throw validationError({ official_url: 'Verified portals must use a .gov.in, .nic.in, or .org.in domain.' });
      await env.DB.prepare(
        `UPDATE govt_portals_directory SET category = ?, title_en = ?, title_or = ?, domain_badge = ?, official_url = ?, helpline = ?, summary_en = ?, summary_or = ?, is_featured = ?, sort_order = ?, updated_at = datetime('now') WHERE id = ?`
      ).bind(
        String(body.category !== undefined ? body.category : prev.category).slice(0, 60),
        String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 180),
        String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 200),
        badge, nextUrl,
        String(body.helpline !== undefined ? body.helpline : prev.helpline).slice(0, 80),
        String(body.summary_en !== undefined ? body.summary_en : prev.summary_en).slice(0, 500),
        String(body.summary_or !== undefined ? body.summary_or : prev.summary_or).slice(0, 500),
        body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : prev.is_featured,
        Number(body.sort_order !== undefined ? body.sort_order : prev.sort_order),
        id
      ).run();
      await purgeUtilitiesCaches(request, ctx);
      const item = await safeFirst(env.DB, `SELECT * FROM govt_portals_directory WHERE id = ?`, [id]);
      return json({ ok: true, item });
    }
    if (id && method === 'DELETE') {
      if (url.searchParams.get('purge') === '1') {
        await env.DB.prepare(`DELETE FROM govt_portals_directory WHERE id = ?`).bind(id).run();
      } else {
        await env.DB.prepare(`UPDATE govt_portals_directory SET deleted_at = datetime('now') WHERE id = ?`).bind(id).run();
      }
      await purgeUtilitiesCaches(request, ctx);
      return json({ ok: true, deleted: true });
    }
  }

  // --- TAB 3: 2026-27 HOLIDAY & EXAM CALENDAR ---
  if (area === 'holidays') {
    if (id === 'bulk-import' && method === 'POST') {
      const body = await readJson(request, 60000);
      const list = Array.isArray(body.items) ? body.items : [];
      if (!list.length) throw validationError({ items: 'Provide at least 1 holiday or exam window.' });
      let count = 0;
      for (const h of list.slice(0, 100)) {
        const dt = String(h.holiday_date || '').trim().slice(0, 10);
        const title = String(h.title_en || '').trim().slice(0, 180);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || !title) continue;
        const yr = Number(dt.slice(0, 4)) || 2026;
        const hType = ['gazetted', 'optional', 'bank', 'exam-window'].includes(h.holiday_type) ? h.holiday_type : 'gazetted';
        await env.DB.prepare(
          `INSERT OR REPLACE INTO odisha_holidays (holiday_date, year_num, title_en, title_or, holiday_type, notes_en, deleted_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, NULL, datetime('now'))`
        ).bind(dt, yr, title, String(h.title_or || '').slice(0, 200), hType, String(h.notes_en || '').slice(0, 300)).run();
        count += 1;
      }
      await purgeUtilitiesCaches(request, ctx);
      return json({ ok: true, imported: count }, 201);
    }
    if (!id && method === 'GET') {
      const trash = url.searchParams.get('trash') === '1';
      const items = await safeAll(env.DB, `SELECT * FROM odisha_holidays WHERE ${trash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'} ORDER BY holiday_date ASC`);
      return json({ ok: true, count: items.length, items });
    }
    if (!id && method === 'POST') {
      const body = await readJson(request, 12000);
      const dt = String(body.holiday_date || '').trim().slice(0, 10);
      const titleEn = String(body.title_en || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || !titleEn) throw validationError({ holiday_date: 'Valid YYYY-MM-DD date and English title required.' });
      const yr = Number(dt.slice(0, 4)) || 2026;
      const hType = ['gazetted', 'optional', 'bank', 'exam-window'].includes(body.holiday_type) ? body.holiday_type : 'gazetted';
      const res = await env.DB.prepare(
        `INSERT INTO odisha_holidays (holiday_date, year_num, title_en, title_or, holiday_type, notes_en) VALUES (?, ?, ?, ?, ?, ?)`
      ).bind(dt, yr, titleEn.slice(0, 180), String(body.title_or || '').slice(0, 200), hType, String(body.notes_en || '').slice(0, 300)).run();
      await purgeUtilitiesCaches(request, ctx);
      const item = await safeFirst(env.DB, `SELECT * FROM odisha_holidays WHERE id = ?`, [res.meta.last_row_id]);
      return json({ ok: true, item }, 201);
    }
    if (id && (method === 'PUT' || method === 'PATCH')) {
      const prev = await safeFirst(env.DB, `SELECT * FROM odisha_holidays WHERE id = ?`, [id]);
      if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Holiday not found');
      const body = await readJson(request, 12000);
      const dt = String(body.holiday_date !== undefined ? body.holiday_date : prev.holiday_date).slice(0, 10);
      const yr = Number(dt.slice(0, 4)) || prev.year_num;
      const hType = ['gazetted', 'optional', 'bank', 'exam-window'].includes(body.holiday_type) ? body.holiday_type : prev.holiday_type;
      await env.DB.prepare(
        `UPDATE odisha_holidays SET holiday_date = ?, year_num = ?, title_en = ?, title_or = ?, holiday_type = ?, notes_en = ?, updated_at = datetime('now') WHERE id = ?`
      ).bind(dt, yr, String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 180), String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 200), hType, String(body.notes_en !== undefined ? body.notes_en : prev.notes_en).slice(0, 300), id).run();
      await purgeUtilitiesCaches(request, ctx);
      const item = await safeFirst(env.DB, `SELECT * FROM odisha_holidays WHERE id = ?`, [id]);
      return json({ ok: true, item });
    }
    if (id && method === 'DELETE') {
      await env.DB.prepare(`UPDATE odisha_holidays SET deleted_at = datetime('now') WHERE id = ?`).bind(id).run();
      await purgeUtilitiesCaches(request, ctx);
      return json({ ok: true, deleted: true });
    }
  }

  throw new HttpError(404, 'NOT_FOUND', `Unknown admin utilities route: ${cleanSub}`);
}

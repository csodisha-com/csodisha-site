/**
 * Admin Studio & Public Sync — Live Home Page Control Center API (v514)
 * Routes:
 *   GET/POST /api/admin/homepage-studio   (requireAdmin -> clean HTTP 401)
 *   GET      /api/public/homepage-live    (public, or ?preview=draft for admins)
 * Non-destructive CREATE TABLE IF NOT EXISTS. Zero legacy blocks. Zero mock data.
 */
import { requireAdmin } from './ai-providers.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

const DEFAULT_SECTIONS = [
  { section_key: 'hero_command', title_en: 'Hero Command Center', title_or: 'ମୁଖ୍ୟ କମାଣ୍ଡ ସେଣ୍ଟର', is_enabled: 1, max_items: 4, sort_order: 10, config_json: JSON.stringify({ eyebrow: 'Verified Odisha Public Portal', heading: 'COMMON SENSE ODISHA', placeholder: 'Ask CSOdisha — jobs, schemes, admit cards, tools…' }) },
  { section_key: 'latest_updates', title_en: 'Latest Updates', title_or: 'ସଦ୍ୟତମ ଅପଡେଟ୍', is_enabled: 1, max_items: 4, sort_order: 20, config_json: JSON.stringify({ tabs: ['All', 'Jobs', 'Exams', 'Schemes'] }) },
  { section_key: 'on_device_utilities', title_en: 'On-Device Utilities', title_or: 'ଅନ୍-ଡିଭାଇସ୍ ଉପକରଣ', is_enabled: 1, max_items: 6, sort_order: 30, config_json: '{}' },
  { section_key: 'flagship_schemes', title_en: 'Flagship Schemes', title_or: 'ପ୍ରମୁଖ ଯୋଜନା', is_enabled: 1, max_items: 4, sort_order: 40, config_json: JSON.stringify({ audiences: ['Women', 'Students', 'Farmers', 'Seniors'] }) },
  { section_key: 'latest_jobs', title_en: 'Latest Jobs', title_or: 'ସଦ୍ୟତମ ଚାକିରି', is_enabled: 1, max_items: 6, sort_order: 50, config_json: '{}' },
  { section_key: 'admit_keys_results', title_en: 'Admit, Keys & Results', title_or: 'ଆଡମିଟ୍ କାର୍ଡ ଓ ଫଳାଫଳ', is_enabled: 1, max_items: 6, sort_order: 60, config_json: '{}' },
  { section_key: 'aspirant_desk', title_en: 'Aspirant & Citizen Desk', title_or: 'ଆଶାୟୀ ଓ ନାଗରିକ ଡେସ୍କ', is_enabled: 1, max_items: 2, sort_order: 70, config_json: JSON.stringify({ primaryLabel: 'Ask a Doubt', primaryUrl: '/community/ask-doubt', secondaryLabel: 'Join Channels', secondaryUrl: '/community/join' }) },
  { section_key: 'trust_rail', title_en: 'Trust & Verification Rail', title_or: 'ବିଶ୍ୱାସ ଓ ଯାଞ୍ଚ', is_enabled: 1, max_items: 3, sort_order: 80, config_json: '{}' }
];

const DEFAULT_ITEMS = [
  // On-Device Utilities (6 real cards)
  { id: 'hl_util_photo', section_key: 'on_device_utilities', title_en: 'Photo & Sign Resizer', title_or: 'ଫଟୋ ଓ ଦସ୍ତଖତ', subtitle_en: 'Exact KB & pixel presets for OPSC/OSSC', badge_text: 'Instant', icon: '🖼️', target_url: '/utilities/photo-resizer', sort_order: 10 },
  { id: 'hl_util_pdf', section_key: 'on_device_utilities', title_en: 'PDF Compress & Merge', title_or: 'ପିଡିଏଫ୍ କମ୍ପ୍ରେସ୍', subtitle_en: '100% browser-side PDF optimizer', badge_text: 'Private', icon: '📄', target_url: '/utilities/pdf-compressor', sort_order: 20 },
  { id: 'hl_util_age', section_key: 'on_device_utilities', title_en: 'Age-on-Cutoff Calculator', title_or: 'ବୟସ ଗଣନାକାରୀ', subtitle_en: 'Check eligibility for Odisha Govt exams', badge_text: 'OPSC/OSSC', icon: '🎂', target_url: '/utilities/age-calculator', sort_order: 30 },
  { id: 'hl_util_land', section_key: 'on_device_utilities', title_en: 'Odisha Land Converter', title_or: 'ଜମି ମାପ ରୂପାନ୍ତର', subtitle_en: 'Guntha, Decimal, Acre & Sq.ft', badge_text: 'Odisha', icon: '📐', target_url: '/utilities/odisha-land-converter', sort_order: 40 },
  { id: 'hl_util_salary', section_key: 'on_device_utilities', title_en: '7th Pay ORSP Salary', title_or: 'ଦରମା ଗଣନାକାରୀ', subtitle_en: 'Basic, DA, HRA & Net Pay calculator', badge_text: 'ORSP', icon: '💰', target_url: '/utilities/odisha-salary-calculator', sort_order: 50 },
  { id: 'hl_util_atlas', section_key: 'on_device_utilities', title_en: '30-District Atlas', title_or: 'ଜିଲ୍ଲା ମାନଚିତ୍ର', subtitle_en: '30 Districts, 314 Blocks & PIN codes', badge_text: 'Atlas', icon: '🗺️', target_url: '/utilities/odisha-atlas', sort_order: 60 },
  // Flagship Schemes (4 real cards)
  { id: 'hl_sch_subhadra', section_key: 'flagship_schemes', title_en: 'Subhadra Yojana', title_or: 'ସୁଭଦ୍ରା ଯୋଜନା', subtitle_en: '₹10,000/year DBT assistance for eligible women', badge_text: 'Women', icon: '👩', target_url: '/schemes/?domain=women-welfare', sort_order: 10 },
  { id: 'hl_sch_cmkisan', section_key: 'flagship_schemes', title_en: 'CM-KISAN Odisha', title_or: 'ସିଏମ୍-କିଷାନ୍ ଓଡ଼ିଶା', subtitle_en: 'Direct financial support for farmers & landless households', badge_text: 'Farmers', icon: '🌾', target_url: '/schemes/?domain=agriculture-livelihoods', sort_order: 20 },
  { id: 'hl_sch_gjay', section_key: 'flagship_schemes', title_en: 'GJAY Health Assurance', title_or: 'ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ', subtitle_en: 'Cashless healthcare coverage across empanelled hospitals', badge_text: 'Health', icon: '🏥', target_url: '/schemes/?domain=health-housing-protection', sort_order: 30 },
  { id: 'hl_sch_ossp', section_key: 'flagship_schemes', title_en: 'Odisha State Scholarship', title_or: 'ରାଜ୍ୟ ବୃତ୍ତି ପୋର୍ଟାଲ୍', subtitle_en: 'Post-matric & merit scholarships (AY 2026–27)', badge_text: 'Students', icon: '🎓', target_url: '/schemes/scholarship-finder/', sort_order: 40 },
  // Trust Rail (3 real cards)
  { id: 'hl_trust_gov', section_key: 'trust_rail', title_en: 'Verify .gov.in Link', title_or: 'ସରକାରୀ ଲିଙ୍କ୍ ଯାଞ୍ଚ', subtitle_en: 'Every job & scheme links to official portals', badge_text: 'Verified', icon: '🏛️', target_url: '/about/disclaimer', sort_order: 10 },
  { id: 'hl_trust_edit', section_key: 'trust_rail', title_en: 'Editorial Fact-Check', title_or: 'ସମ୍ପାଦକୀୟ ଯାଞ୍ଚ', subtitle_en: 'Human-reviewed dates, PDFs & eligibility', badge_text: 'Policy', icon: '✅', target_url: '/about/editorial-policy', sort_order: 20 },
  { id: 'hl_trust_dpdp', section_key: 'trust_rail', title_en: 'DPDP Privacy & Local Data', title_or: 'ଗୋପନୀୟତା ନୀତି', subtitle_en: 'On-device utilities never upload your files', badge_text: 'DPDP', icon: '🔒', target_url: '/about/privacy-policy', sort_order: 30 }
];

async function ensureLiveHomepageSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS homepage_live_sections (
      section_key TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      is_enabled INTEGER DEFAULT 1,
      max_items INTEGER DEFAULT 6,
      sort_order INTEGER DEFAULT 0,
      config_json TEXT DEFAULT '{}',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS homepage_live_items (
      id TEXT PRIMARY KEY,
      section_key TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      subtitle_en TEXT DEFAULT '',
      subtitle_or TEXT DEFAULT '',
      badge_text TEXT DEFAULT '',
      icon TEXT DEFAULT '',
      target_url TEXT DEFAULT '',
      status TEXT DEFAULT 'published',
      is_enabled INTEGER DEFAULT 1,
      is_pinned INTEGER DEFAULT 0,
      expire_at TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS homepage_revisions (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`)
  ]);

  const cnt = await db.prepare('SELECT COUNT(*) AS n FROM homepage_live_sections').first().catch(() => ({ n: 0 }));
  if (Number(cnt?.n || 0) === 0) {
    const nowIso = new Date().toISOString();
    const stmts = DEFAULT_SECTIONS.map((s) =>
      db.prepare('INSERT OR IGNORE INTO homepage_live_sections (section_key, title_en, title_or, is_enabled, max_items, sort_order, config_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(s.section_key, s.title_en, s.title_or, s.is_enabled, s.max_items, s.sort_order, s.config_json, nowIso)
    );
    DEFAULT_ITEMS.forEach((it) => {
      stmts.push(
        db.prepare('INSERT OR IGNORE INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?)')
          .bind(it.id, it.section_key, it.title_en, it.title_or, it.subtitle_en, '', it.badge_text, it.icon, it.target_url, 'published', '', it.sort_order, '', nowIso)
      );
    });
    await db.batch(stmts);
  }
}

async function saveRevision(db, entityType, entityId, label, snapshotObj) {
  const revId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO homepage_revisions (id, entity_type, entity_id, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(revId, entityType, entityId, label, JSON.stringify(snapshotObj), nowIso).run().catch(() => {});
  // Keep latest 5 revisions per entity
  await db.prepare(`
    DELETE FROM homepage_revisions
    WHERE entity_type = ? AND entity_id = ? AND id NOT IN (
      SELECT id FROM homepage_revisions WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(entityType, entityId, entityType, entityId).run().catch(() => {});
}

export async function handlePublicHomepageLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS });
  if (!env || !env.DB) return json({ ok: false, sections: [], items: [] }, 200);

  await ensureLiveHomepageSchema(env.DB);
  const url = new URL(request.url);
  const wantPreview = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantPreview) {
    try {
      const actor = await requireAdmin(request, env);
      if (actor) isAdminPreview = true;
    } catch {}
  }

  const nowIso = new Date().toISOString();
  const [secRes, itemRes] = await Promise.all([
    env.DB.prepare(
      isAdminPreview
        ? 'SELECT * FROM homepage_live_sections ORDER BY sort_order ASC'
        : 'SELECT * FROM homepage_live_sections WHERE is_enabled = 1 ORDER BY sort_order ASC'
    ).all(),
    env.DB.prepare(
      isAdminPreview
        ? "SELECT * FROM homepage_live_items WHERE deleted_at = '' ORDER BY is_pinned DESC, sort_order ASC"
        : "SELECT * FROM homepage_live_items WHERE deleted_at = '' AND is_enabled = 1 AND status = 'published' AND (expire_at = '' OR expire_at > ?) ORDER BY is_pinned DESC, sort_order ASC"
    ).bind(...(isAdminPreview ? [] : [nowIso])).all()
  ]);

  return json({
    ok: true,
    preview: isAdminPreview,
    sections: secRes.results || [],
    items: itemRes.results || []
  });
}

export async function handleAdminHomepageStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureLiveHomepageSchema(env.DB);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const [secRes, itemRes, revRes] = await Promise.all([
      env.DB.prepare('SELECT * FROM homepage_live_sections ORDER BY sort_order ASC').all(),
      env.DB.prepare('SELECT * FROM homepage_live_items ORDER BY is_pinned DESC, sort_order ASC, updated_at DESC').all(),
      env.DB.prepare('SELECT * FROM homepage_revisions ORDER BY created_at DESC LIMIT 40').all()
    ]);

    const sections = secRes.results || [];
    const allItems = itemRes.results || [];
    const items = allItems.filter((i) => !i.deleted_at);
    const trashedItems = allItems.filter((i) => Boolean(i.deleted_at));
    const revisions = revRes.results || [];

    const kpis = {
      activeSections: sections.filter((s) => Number(s.is_enabled) === 1).length,
      totalSections: sections.length,
      liveCards: items.filter((i) => Number(i.is_enabled) === 1 && i.status === 'published').length,
      draftsOrScheduled: items.filter((i) => i.status === 'draft' || Boolean(i.expire_at)).length,
      trashCount: trashedItems.length,
      missingOdia: items.filter((i) => !String(i.title_or || '').trim()).length
    };

    return json({ ok: true, syncedAt: nowIso, kpis, sections, items, trashedItems, revisions });
  }

  if (request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    if (body.action === 'toggle_section' && body.section_key) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_sections WHERE section_key = ?').bind(body.section_key).first();
      if (!cur) return json({ ok: false, error: 'Section not found' }, 404);
      await saveRevision(env.DB, 'section', cur.section_key, `Toggle ${cur.title_en}`, cur);
      const next = Number(cur.is_enabled) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE homepage_live_sections SET is_enabled = ?, updated_at = ? WHERE section_key = ?').bind(next, nowIso, cur.section_key).run();
      return json({ ok: true, is_enabled: next });
    }

    if (body.action === 'save_section' && body.section_key) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_sections WHERE section_key = ?').bind(body.section_key).first();
      if (cur) await saveRevision(env.DB, 'section', cur.section_key, `Edit ${cur.title_en}`, cur);
      await env.DB.prepare(`
        UPDATE homepage_live_sections
        SET title_en = ?, title_or = ?, is_enabled = ?, max_items = ?, sort_order = ?, config_json = ?, updated_at = ?
        WHERE section_key = ?
      `).bind(
        String(body.title_en || cur?.title_en || ''),
        String(body.title_or || ''),
        Number(body.is_enabled) === 0 ? 0 : 1,
        Math.max(1, Number(body.max_items || 6)),
        Number(body.sort_order || 0),
        typeof body.config_json === 'string' ? body.config_json : JSON.stringify(body.config_json || {}),
        nowIso,
        body.section_key
      ).run();
      return json({ ok: true });
    }

    if (body.action === 'reorder_section' && body.section_key) {
      const delta = body.direction === 'up' ? -15 : 15;
      await env.DB.prepare('UPDATE homepage_live_sections SET sort_order = MAX(0, sort_order + ?), updated_at = ? WHERE section_key = ?')
        .bind(delta, nowIso, body.section_key).run();
      return json({ ok: true });
    }

    if (body.action === 'save_item') {
      const id = (body.id && String(body.id).trim()) || `hl_${String(body.section_key || 'card').slice(0, 8)}_${Date.now()}`;
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_items WHERE id = ?').bind(id).first();
      if (cur) await saveRevision(env.DB, 'item', id, `Edit ${cur.title_en}`, cur);
      const status = body.status === 'draft' ? 'draft' : 'published';
      await env.DB.prepare(`
        INSERT INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(id) DO UPDATE SET
          section_key = excluded.section_key, title_en = excluded.title_en, title_or = excluded.title_or,
          subtitle_en = excluded.subtitle_en, subtitle_or = excluded.subtitle_or, badge_text = excluded.badge_text,
          icon = excluded.icon, target_url = excluded.target_url, status = excluded.status,
          is_enabled = excluded.is_enabled, is_pinned = excluded.is_pinned, expire_at = excluded.expire_at,
          sort_order = excluded.sort_order, updated_at = excluded.updated_at
      `).bind(
        id, String(body.section_key || 'on_device_utilities'), String(body.title_en || '').trim(),
        String(body.title_or || '').trim(), String(body.subtitle_en || '').trim(), String(body.subtitle_or || '').trim(),
        String(body.badge_text || '').trim(), String(body.icon || '').trim(), String(body.target_url || '/').trim(),
        status, Number(body.is_enabled) === 0 ? 0 : 1, Number(body.is_pinned) === 1 ? 1 : 0,
        String(body.expire_at || ''), Number(body.sort_order || 50), nowIso
      ).run();
      return json({ ok: true, id });
    }

    if (body.action === 'toggle_item' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_items WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Item not found' }, 404);
      const next = Number(cur.is_enabled) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE homepage_live_items SET is_enabled = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, body.id).run();
      return json({ ok: true, is_enabled: next });
    }

    if (body.action === 'toggle_pin' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_items WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Item not found' }, 404);
      const next = Number(cur.is_pinned) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE homepage_live_items SET is_pinned = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, body.id).run();
      return json({ ok: true, is_pinned: next });
    }

    if (body.action === 'reorder_item' && body.id) {
      const delta = body.direction === 'up' ? -15 : 15;
      await env.DB.prepare('UPDATE homepage_live_items SET sort_order = MAX(0, sort_order + ?), updated_at = ? WHERE id = ?').bind(delta, nowIso, body.id).run();
      return json({ ok: true });
    }

    if (body.action === 'trash_item' && body.id) {
      await env.DB.prepare('UPDATE homepage_live_items SET deleted_at = ?, is_enabled = 0, updated_at = ? WHERE id = ?').bind(nowIso, nowIso, body.id).run();
      return json({ ok: true });
    }

    if (body.action === 'restore_item' && body.id) {
      await env.DB.prepare("UPDATE homepage_live_items SET deleted_at = '', is_enabled = 1, updated_at = ? WHERE id = ?").bind(nowIso, body.id).run();
      return json({ ok: true });
    }

    if (body.action === 'delete_permanent' && body.id) {
      await env.DB.prepare('DELETE FROM homepage_live_items WHERE id = ?').bind(body.id).run();
      return json({ ok: true });
    }

    if (body.action === 'bulk_action' && Array.isArray(body.ids)) {
      const ids = body.ids.slice(0, 100);
      for (const id of ids) {
        if (body.op === 'publish') await env.DB.prepare("UPDATE homepage_live_items SET status='published', is_enabled=1, updated_at=? WHERE id=?").bind(nowIso, id).run();
        else if (body.op === 'draft') await env.DB.prepare("UPDATE homepage_live_items SET status='draft', updated_at=? WHERE id=?").bind(nowIso, id).run();
        else if (body.op === 'enable') await env.DB.prepare('UPDATE homepage_live_items SET is_enabled=1, updated_at=? WHERE id=?').bind(nowIso, id).run();
        else if (body.op === 'disable') await env.DB.prepare('UPDATE homepage_live_items SET is_enabled=0, updated_at=? WHERE id=?').bind(nowIso, id).run();
        else if (body.op === 'trash') await env.DB.prepare('UPDATE homepage_live_items SET deleted_at=?, is_enabled=0, updated_at=? WHERE id=?').bind(nowIso, nowIso, id).run();
      }
      return json({ ok: true, count: ids.length });
    }

    if (body.action === 'rollback_revision' && body.revision_id) {
      const rev = await env.DB.prepare('SELECT * FROM homepage_revisions WHERE id = ?').bind(body.revision_id).first();
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const snap = JSON.parse(rev.snapshot_json || '{}');
      if (rev.entity_type === 'section') {
        await env.DB.prepare('UPDATE homepage_live_sections SET title_en=?, title_or=?, is_enabled=?, max_items=?, sort_order=?, config_json=?, updated_at=? WHERE section_key=?')
          .bind(snap.title_en || '', snap.title_or || '', Number(snap.is_enabled || 0), Number(snap.max_items || 6), Number(snap.sort_order || 0), snap.config_json || '{}', nowIso, rev.entity_id).run();
      } else if (rev.entity_type === 'item') {
        await env.DB.prepare('UPDATE homepage_live_items SET title_en=?, title_or=?, subtitle_en=?, subtitle_or=?, badge_text=?, icon=?, target_url=?, status=?, is_enabled=?, is_pinned=?, expire_at=?, sort_order=?, updated_at=? WHERE id=?')
          .bind(snap.title_en || '', snap.title_or || '', snap.subtitle_en || '', snap.subtitle_or || '', snap.badge_text || '', snap.icon || '', snap.target_url || '/', snap.status || 'published', Number(snap.is_enabled || 0), Number(snap.is_pinned || 0), snap.expire_at || '', Number(snap.sort_order || 0), nowIso, rev.entity_id).run();
      }
      return json({ ok: true });
    }

    if (body.action === 'verify_links') {
      const origin = new URL(request.url).origin;
      const itemRes = await env.DB.prepare("SELECT id, target_url FROM homepage_live_items WHERE deleted_at = '' LIMIT 40").all();
      const results = {};
      await Promise.all((itemRes.results || []).map(async (it) => {
        const raw = String(it.target_url || '').trim();
        if (!raw) { results[it.id] = 400; return; }
        const fullUrl = raw.startsWith('http') ? raw : `${origin}${raw.startsWith('/') ? raw : '/' + raw}`;
        try {
          const r = await fetch(fullUrl, { method: 'HEAD', redirect: 'follow' });
          results[it.id] = r.status;
        } catch {
          results[it.id] = 0;
        }
      }));
      return json({ ok: true, results });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

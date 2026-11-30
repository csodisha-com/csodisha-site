/**
 * Admin Studio — Home Page Studio API (v513)
 * Route: /api/admin/homepage-studio (GET, POST, OPTIONS)
 * Guarded by requireAdmin (try/catch -> clean HTTP 401). Zero mock data.
 * Non-destructive: uses companion homepage_block_meta table, never drops Bucket A rows.
 */
import { requireAdmin } from './ai-providers.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res?.results) ? res.results : [];
  } catch {
    return [];
  }
}

async function ensureMetaTable(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS homepage_block_meta (
    block_id TEXT PRIMARY KEY,
    workflow_status TEXT NOT NULL DEFAULT 'published',
    publish_at TEXT DEFAULT '',
    expire_at TEXT DEFAULT '',
    media_url TEXT DEFAULT '',
    updated_at TEXT NOT NULL
  )`).run().catch(() => {});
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

  await ensureMetaTable(env.DB);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const [rawBlocks, metaRows] = await Promise.all([
      safeAll(env.DB, 'SELECT * FROM homepage_blocks ORDER BY section_key ASC, sort_order ASC, updated_at DESC LIMIT 300'),
      safeAll(env.DB, 'SELECT * FROM homepage_block_meta')
    ]);
    const metaMap = new Map();
    metaRows.forEach((m) => metaMap.set(m.block_id, m));

    const blocks = rawBlocks.map((b) => {
      const m = metaMap.get(b.id) || {};
      const wf = m.workflow_status || (Number(b.is_published) === 1 ? 'published' : 'draft');
      return {
        id: b.id,
        section_key: b.section_key || 'popular_searches',
        title_en: b.title_en || '',
        title_or: b.title_or || '',
        subtitle_en: b.subtitle_en || '',
        subtitle_or: b.subtitle_or || '',
        badge_en: b.badge_en || '',
        icon: b.icon || '',
        href: b.href || '/',
        cta_label_en: b.cta_label_en || '',
        cta_label_or: b.cta_label_or || '',
        accent_variant: b.accent_variant || '',
        sort_order: Number(b.sort_order || 0),
        is_published: Number(b.is_published) === 1 ? 1 : 0,
        clicks_count: Number(b.clicks_count || 0),
        workflow_status: wf,
        publish_at: m.publish_at || '',
        expire_at: m.expire_at || '',
        media_url: m.media_url || '',
        updated_at: b.updated_at || nowIso
      };
    });

    const heroCards = blocks.filter((b) => b.section_key === 'opportunity_compass' || b.section_key === 'trending_topics').slice(0, 6);
    const totalBlocks = blocks.length;
    const publishedCount = blocks.filter((b) => b.is_published === 1 && b.workflow_status !== 'archived').length;
    const draftOrScheduledCount = blocks.filter((b) => b.is_published === 0 || b.workflow_status === 'draft' || b.workflow_status === 'in_review' || Boolean(b.publish_at)).length;
    const missingOdiaCount = blocks.filter((b) => !String(b.title_or || '').trim()).length;

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis: { totalBlocks, publishedCount, draftOrScheduledCount, missingOdiaCount },
      blocks,
      heroCards
    });
  }

  if (request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    if (body.action === 'save_block' || body.action === 'save_hero_card') {
      const id = (body.id && String(body.id).trim()) || `hb_${String(body.section_key || 'custom').replace(/[^a-z0-9_]/gi, '_')}_${Date.now()}`;
      const wf = ['draft', 'in_review', 'published', 'archived'].includes(body.workflow_status) ? body.workflow_status : (Number(body.is_published) === 1 ? 'published' : 'draft');
      const isPub = wf === 'published' ? 1 : 0;

      await env.DB.prepare(`
        INSERT INTO homepage_blocks (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_en, icon, href, cta_label_en, cta_label_or, accent_variant, sort_order, is_published, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          section_key = excluded.section_key, title_en = excluded.title_en, title_or = excluded.title_or,
          subtitle_en = excluded.subtitle_en, subtitle_or = excluded.subtitle_or, badge_en = excluded.badge_en,
          icon = excluded.icon, href = excluded.href, cta_label_en = excluded.cta_label_en,
          cta_label_or = excluded.cta_label_or, accent_variant = excluded.accent_variant,
          sort_order = excluded.sort_order, is_published = excluded.is_published, updated_at = excluded.updated_at
      `).bind(
        id, String(body.section_key || 'popular_searches'), String(body.title_en || '').trim(),
        String(body.title_or || '').trim(), String(body.subtitle_en || '').trim(),
        String(body.subtitle_or || '').trim(), String(body.badge_en || '').trim(),
        String(body.icon || '').trim(), String(body.href || '/').trim(),
        String(body.cta_label_en || '').trim(), String(body.cta_label_or || '').trim(),
        String(body.accent_variant || '').trim(), Number(body.sort_order || 0), isPub, nowIso
      ).run();

      await env.DB.prepare(`
        INSERT INTO homepage_block_meta (block_id, workflow_status, publish_at, expire_at, media_url, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(block_id) DO UPDATE SET
          workflow_status = excluded.workflow_status, publish_at = excluded.publish_at,
          expire_at = excluded.expire_at, media_url = excluded.media_url, updated_at = excluded.updated_at
      `).bind(
        id, wf, String(body.publish_at || ''), String(body.expire_at || ''), String(body.media_url || ''), nowIso
      ).run();

      return json({ ok: true, id });
    }

    if (body.action === 'duplicate_block' && body.id) {
      const orig = await env.DB.prepare('SELECT * FROM homepage_blocks WHERE id = ?').bind(body.id).first();
      if (!orig) return json({ ok: false, error: 'Block not found' }, 404);
      const newId = `${orig.id}_copy_${Date.now().toString(36)}`;
      await env.DB.prepare(`
        INSERT INTO homepage_blocks (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_en, icon, href, cta_label_en, cta_label_or, accent_variant, sort_order, is_published, clicks_count, meta_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)
      `).bind(
        newId, orig.section_key, `${orig.title_en} (Copy)`, orig.title_or, orig.subtitle_en, orig.subtitle_or,
        orig.badge_en, orig.icon, orig.href, orig.cta_label_en, orig.cta_label_or, orig.accent_variant,
        Number(orig.sort_order || 0) + 5, orig.meta_json || '{}', nowIso
      ).run();
      await env.DB.prepare(`INSERT OR REPLACE INTO homepage_block_meta (block_id, workflow_status, updated_at) VALUES (?, 'draft', ?)`).bind(newId, nowIso).run();
      return json({ ok: true, id: newId });
    }

    if (body.action === 'reorder_block' && body.id) {
      const delta = body.direction === 'up' ? -10 : 10;
      await env.DB.prepare('UPDATE homepage_blocks SET sort_order = MAX(0, sort_order + ?), updated_at = ? WHERE id = ?').bind(delta, nowIso, body.id).run();
      return json({ ok: true });
    }

    if (body.action === 'archive_block' && body.id) {
      await env.DB.prepare('UPDATE homepage_blocks SET is_published = 0, updated_at = ? WHERE id = ?').bind(nowIso, body.id).run();
      await env.DB.prepare(`INSERT OR REPLACE INTO homepage_block_meta (block_id, workflow_status, updated_at) VALUES (?, 'archived', ?)`).bind(body.id, nowIso).run();
      return json({ ok: true });
    }

    if (body.action === 'bulk_status' && Array.isArray(body.ids)) {
      const wf = ['published', 'draft', 'archived'].includes(body.status) ? body.status : 'draft';
      const isPub = wf === 'published' ? 1 : 0;
      for (const id of body.ids.slice(0, 100)) {
        await env.DB.prepare('UPDATE homepage_blocks SET is_published = ?, updated_at = ? WHERE id = ?').bind(isPub, nowIso, id).run();
        await env.DB.prepare(`INSERT OR REPLACE INTO homepage_block_meta (block_id, workflow_status, updated_at) VALUES (?, ?, ?)`).bind(id, wf, nowIso).run();
      }
      return json({ ok: true, count: body.ids.length });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

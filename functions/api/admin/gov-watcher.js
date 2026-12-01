/**
 * Admin Studio — Automated .gov.in Watcher & Ingestion Queue API (v557)
 * Route: GET/POST /api/admin/gov-watcher
 * Guarded by requireAdmin (HTTP 401 JSON) + X-CSO-CSRF: 1 on POST.
 * Also exports `runGovWatcherScan(env)` for Cloudflare Workers Cron `scheduled()`.
 * Uses ONLY permanent $0 free-tier AI stack via studio-ai-router.js.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import {
  sha256HexStr,
  formatIstTimestamp,
  appendTamperEvidentAudit,
  getClientIp
} from '../../_lib/security-waf-v556.js';

const NO_STORE = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE });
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

const DEFAULT_GOV_SOURCES = [
  { id: 'gw_opsc', name: 'OPSC (Odisha Public Service Commission)', url: 'https://www.opsc.gov.in/', default_kind: 'Job', is_enabled: 1 },
  { id: 'gw_ossc', name: 'OSSC (Odisha Staff Selection Commission)', url: 'https://www.ossc.gov.in/', default_kind: 'Job', is_enabled: 1 },
  { id: 'gw_osssc', name: 'OSSSC (Sub-Ordinate Staff Selection)', url: 'https://www.osssc.gov.in/', default_kind: 'Job', is_enabled: 1 },
  { id: 'gw_sams', name: 'SAMS Odisha (Higher Education & Admissions)', url: 'https://samsodisha.gov.in/', default_kind: 'Exam Update', is_enabled: 1 },
  { id: 'gw_odisha', name: 'Odisha Govt Portal (Welfare & Gazettes)', url: 'https://odisha.gov.in/', default_kind: 'Scheme', is_enabled: 1 },
  { id: 'gw_bse', name: 'BSE Odisha (Matric / OTET / OSSTET)', url: 'https://www.bseodisha.ac.in/', default_kind: 'Exam Update', is_enabled: 1 },
  { id: 'gw_chse', name: 'CHSE Odisha (+2 Exam & Results)', url: 'https://chseodisha.nic.in/', default_kind: 'Exam Update', is_enabled: 1 },
  { id: 'gw_nta', name: 'NTA (National Testing Agency)', url: 'https://www.nta.ac.in/', default_kind: 'Exam Update', is_enabled: 1 }
];

let schemaReady = null;
export async function ensureGovWatcherSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS gov_watcher_sources (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          url TEXT NOT NULL,
          default_kind TEXT DEFAULT 'Job',
          is_enabled INTEGER DEFAULT 1,
          last_checked_at TEXT,
          last_status INTEGER DEFAULT 0,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS gov_watcher_queue (
          id TEXT PRIMARY KEY,
          source_id TEXT NOT NULL,
          source_name TEXT NOT NULL,
          url_hash TEXT UNIQUE NOT NULL,
          notice_url TEXT NOT NULL,
          title_en TEXT NOT NULL,
          title_or TEXT DEFAULT '',
          summary_en TEXT DEFAULT '',
          summary_or TEXT DEFAULT '',
          classified_kind TEXT DEFAULT 'Job',
          status TEXT DEFAULT 'pending',
          promoted_target TEXT DEFAULT '',
          promoted_id TEXT DEFAULT '',
          discovered_at TEXT NOT NULL,
          discovered_ist TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_gov_watcher_queue_status ON gov_watcher_queue(status, discovered_at DESC)`)
      ]);

      const cnt = await safeFirst(db, 'SELECT COUNT(*) AS n FROM gov_watcher_sources');
      if (Number(cnt?.n || 0) === 0) {
        const nowIso = new Date().toISOString();
        for (const s of DEFAULT_GOV_SOURCES) {
          await db.prepare(`
            INSERT OR IGNORE INTO gov_watcher_sources (id, name, url, default_kind, is_enabled, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
          `).bind(s.id, s.name, s.url, s.default_kind, s.is_enabled, nowIso).run();
        }
      }
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

function extractNoticeLinks(html, baseUrl) {
  const out = [];
  const seen = new Set();
  const re = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(String(html || ''))) !== null && out.length < 15) {
    const rawHref = String(m[1] || '').trim();
    const text = String(m[2] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!rawHref || /^(javascript|mailto|tel):/i.test(rawHref)) continue;
    if (text.length < 14 && !/\.pdf(\?|$)/i.test(rawHref)) continue;
    if (!/(\.pdf|notice|advt|recruit|result|admit|exam|schedule|tender|scheme|scholarship|corrigendum|syllabus|answer\s*key)/i.test(rawHref + ' ' + text)) {
      continue;
    }
    let abs = '';
    try {
      abs = new URL(rawHref, baseUrl).toString();
    } catch {
      continue;
    }
    if (seen.has(abs)) continue;
    seen.add(abs);
    out.push({ url: abs, title: (text || abs.split('/').pop() || 'Official Circular').slice(0, 180) });
  }
  return out.slice(0, 5);
}

function classifyDeterministic(title, defaultKind) {
  const t = String(title || '').toLowerCase();
  if (/admit\s*card|result|answer\s*key|exam\s*date|schedule|timetable|merit\s*list/.test(t)) return 'Exam Update';
  if (/scheme|yojana|scholarship|pension|dbt|beneficiary|ration/.test(t)) return 'Scheme';
  if (/recruit|advt|vacancy|post|walk-in|application|engagement|opsc|ossc|osssc/.test(t)) return 'Job';
  return defaultKind || 'Job';
}

export async function runGovWatcherScan(env, opts = {}) {
  if (!env || !env.DB) return { ok: false, error: 'Database unavailable' };
  await ensureGovWatcherSchema(env.DB);
  const nowIso = new Date().toISOString();
  const nowIst = formatIstTimestamp(nowIso);
  const sources = await safeAll(env.DB, 'SELECT * FROM gov_watcher_sources WHERE is_enabled = 1 ORDER BY id ASC LIMIT 12');

  const scanned = [];
  const freshCandidates = [];

  await Promise.all(sources.map(async (src) => {
    let status = 0;
    let found = 0;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(src.url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'CSOdisha-GovWatcher/557 (+https://csodisha.com)' },
        signal: ctrl.signal
      });
      status = res.status;
      const html = res.ok ? (await res.text()).slice(0, 160000) : '';
      clearTimeout(timer);
      const links = extractNoticeLinks(html, src.url);
      found = links.length;
      for (const l of links) {
        const urlHash = (await sha256HexStr(l.url.toLowerCase())).slice(0, 32);
        const exists = await safeFirst(env.DB, 'SELECT id FROM gov_watcher_queue WHERE url_hash = ?', [urlHash]);
        if (!exists) {
          freshCandidates.push({
            source_id: src.id,
            source_name: src.name,
            default_kind: src.default_kind,
            url_hash: urlHash,
            notice_url: l.url,
            title_en: l.title
          });
        }
      }
    } catch {
      status = 0;
    }
    await env.DB.prepare('UPDATE gov_watcher_sources SET last_checked_at = ?, last_status = ? WHERE id = ?')
      .bind(nowIso, status, src.id).run().catch(() => {});
    scanned.push({ id: src.id, name: src.name, status, found });
  }));

  const limitedNew = freshCandidates.slice(0, 12);
  let aiByHash = new Map();
  let providerUsed = 'deterministic_fallback';

  if (limitedNew.length > 0) {
    try {
      const ai = await invokeStudioAi(env, {
        task: 'parse_and_structure',
        structuredJson: true,
        maxTokens: 1600,
        temperature: 0.2,
        systemPrompt: 'You classify Odisha/India official .gov.in notices for CSOdisha.com. Return STRICT JSON: {"items":[{"url_hash":"...","classified_kind":"Job|Exam Update|Scheme","title_en":"clean concise EN title <=100 chars","title_or":"Odia script title <=100 chars","summary_en":"1-sentence factual EN summary","summary_or":"1-sentence factual Odia summary"}]}.',
        userPrompt: `Classify and summarize these ${limitedNew.length} official .gov.in circulars:\n${JSON.stringify(limitedNew.map((x) => ({ url_hash: x.url_hash, source: x.source_name, title: x.title_en, url: x.notice_url })))}`
      });
      if (ai && ai.ok && ai.parsed && Array.isArray(ai.parsed.items)) {
        providerUsed = ai.provider || providerUsed;
        for (const it of ai.parsed.items) {
          if (it && it.url_hash) aiByHash.set(String(it.url_hash), it);
        }
      }
    } catch {}
  }

  let inserted = 0;
  for (const item of limitedNew) {
    const ai = aiByHash.get(item.url_hash) || {};
    const kind = ['Job', 'Exam Update', 'Scheme'].includes(ai.classified_kind)
      ? ai.classified_kind
      : classifyDeterministic(item.title_en, item.default_kind);
    const qid = `gwq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    await env.DB.prepare(`
      INSERT OR IGNORE INTO gov_watcher_queue (
        id, source_id, source_name, url_hash, notice_url, title_en, title_or,
        summary_en, summary_or, classified_kind, status, discovered_at, discovered_ist
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `).bind(
      qid,
      item.source_id,
      item.source_name,
      item.url_hash,
      item.notice_url,
      String(ai.title_en || item.title_en).slice(0, 180),
      String(ai.title_or || `${item.source_name} ଅଫିସିଆଲ୍ ବିଜ୍ଞପ୍ତି`).slice(0, 180),
      String(ai.summary_en || `Official circular detected on ${item.source_name}. Verify directly on the primary .gov.in link before publishing.`).slice(0, 400),
      String(ai.summary_or || `${item.source_name} ପୋର୍ଟାଲରେ ନୂତନ ଅଫିସିଆଲ୍ ବିଜ୍ଞପ୍ତି ପ୍ରକାଶିତ ହୋଇଛି।`).slice(0, 400),
      kind,
      nowIso,
      nowIst
    ).run().catch(() => {});
    inserted += 1;
  }

  return { ok: true, sourcesScanned: scanned.length, newItems: inserted, provider: providerUsed, scanned, scannedAt: nowIso, scannedIst: nowIst };
}

function slugify(text) {
  return String(text || 'notice').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) + '-' + Date.now().toString(36).slice(-4);
}

export async function handleAdminGovWatcherApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Admin authentication required' }, err?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureGovWatcherSchema(env.DB);
  const nowIso = new Date().toISOString();
  const actorLabel = String(actor.email || actor.username || actor.id || 'Admin');
  const ip = getClientIp(request);

  if (request.method === 'GET') {
    const [sources, queue] = await Promise.all([
      safeAll(env.DB, 'SELECT * FROM gov_watcher_sources ORDER BY name ASC'),
      safeAll(env.DB, 'SELECT * FROM gov_watcher_queue ORDER BY CASE status WHEN "pending" THEN 0 ELSE 1 END ASC, discovered_at DESC LIMIT 120')
    ]);
    return json({
      ok: true,
      syncedAt: nowIso,
      syncedIst: formatIstTimestamp(nowIso),
      kpis: {
        sourcesEnabled: sources.filter((s) => Number(s.is_enabled) === 1).length,
        pendingQueue: queue.filter((q) => q.status === 'pending').length,
        promotedTotal: queue.filter((q) => q.status === 'promoted').length
      },
      sources,
      queue
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    if (action === 'run_watcher_scan') {
      const result = await runGovWatcherScan(env, { actor: actorLabel });
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'gov_watcher_scan',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: '/api/admin/gov-watcher',
        summary: `Scanned ${result.sourcesScanned} .gov.in sources; queued ${result.newItems} new circular(s) via ${result.provider}.`
      });
      return json(result);
    }

    if (action === 'toggle_source' && body.id) {
      const row = await safeFirst(env.DB, 'SELECT is_enabled FROM gov_watcher_sources WHERE id = ?', [String(body.id)]);
      if (!row) return json({ ok: false, error: 'Source not found.' }, 404);
      const next = Number(row.is_enabled) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE gov_watcher_sources SET is_enabled = ? WHERE id = ?').bind(next, String(body.id)).run();
      return json({ ok: true, id: body.id, is_enabled: next });
    }

    if (action === 'save_source') {
      const name = String(body.name || '').trim().slice(0, 120);
      const url = String(body.url || '').trim();
      if (!name || !/^https?:\/\//i.test(url)) return json({ ok: false, error: 'Valid source name and https:// URL required.' }, 400);
      const id = `gw_${Date.now().toString(36)}`;
      const kind = ['Job', 'Exam Update', 'Scheme'].includes(String(body.default_kind || '')) ? String(body.default_kind) : 'Job';
      await env.DB.prepare('INSERT INTO gov_watcher_sources (id, name, url, default_kind, is_enabled, created_at) VALUES (?, ?, ?, ?, 1, ?)')
        .bind(id, name, url.slice(0, 300), kind, nowIso).run();
      return json({ ok: true, id });
    }

    if (action === 'promote_item' && body.id) {
      const item = await safeFirst(env.DB, 'SELECT * FROM gov_watcher_queue WHERE id = ?', [String(body.id)]);
      if (!item) return json({ ok: false, error: 'Queue item not found.' }, 404);
      const target = ['job', 'exam', 'scheme'].includes(String(body.target || '')) ? String(body.target) : 'job';
      const slug = slugify(item.title_en);
      let draftId = `drf_${Date.now().toString(36)}`;

      if (target === 'job') {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO job_articles (id, slug, title_en, title_or, summary_en, summary_or, official_apply_url, status, is_published, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', 0, ?, ?)
        `).bind(draftId, slug, item.title_en, item.title_or, item.summary_en, item.summary_or, item.notice_url, nowIso, nowIso).run().catch(() => {});
      } else if (target === 'exam') {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO exam_updates (id, slug, title_en, title_or, summary_en, summary_or, official_url, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
        `).bind(draftId, slug, item.title_en, item.title_or, item.summary_en, item.summary_or, item.notice_url, nowIso, nowIso).run().catch(() => {});
      } else {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO scheme_articles (id, slug, title_en, title_or, summary_en, summary_or, apply_url, status, is_published, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', 0, ?, ?)
        `).bind(draftId, slug, item.title_en, item.title_or, item.summary_en, item.summary_or, item.notice_url, nowIso, nowIso).run().catch(() => {});
      }

      await env.DB.prepare("UPDATE gov_watcher_queue SET status = 'promoted', promoted_target = ?, promoted_id = ? WHERE id = ?")
        .bind(target, draftId, item.id).run();
      await invalidateAllPublicCaches(request).catch(() => {});

      return json({ ok: true, id: item.id, target, draftId, slug });
    }

    if (action === 'dismiss_item' && body.id) {
      await env.DB.prepare("UPDATE gov_watcher_queue SET status = 'dismissed' WHERE id = ?").bind(String(body.id)).run();
      return json({ ok: true, id: body.id, status: 'dismissed' });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

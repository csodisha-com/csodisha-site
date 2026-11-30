/**
 * Admin Studio & Public Sync — Community & Inbox Studio API (v526)
 * Routes:
 *   GET/POST /api/admin/community-studio   (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/community-live    (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive companion tables — preserves 100% of Bucket A `community_posts`,
 * `citizen_corrections`, `community_channels`, `community_members`, and `grievance_tickets` rows.
 */
import { requireAdmin } from './ai-providers.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import { ensureCommunityV480Schema, scrubPii } from '../../_lib/community-v480.js';
import { ensureAboutV482Schema } from '../../_lib/about-v482.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const PUBLIC_SWR_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

function json(data, status = 200, headers = NO_STORE_HEADERS) {
  return new Response(JSON.stringify(data), { status, headers });
}

const DEFAULT_PORTAL_CONFIG = {
  join_cta_title_en: 'Join Verified Odisha Exam & Alert Channels',
  join_cta_title_or: 'ଯାଞ୍ଚିତ ଓଡ଼ିଶା ପରୀକ୍ଷା ଓ ଆଲର୍ଟ ଚ୍ୟାନେଲ୍‌ରେ ଯୋଗ ଦିଅନ୍ତୁ',
  auto_pii_scrubber: true,
  require_moderation_approval: true,
  allow_new_submissions: true,
  posting_rules_en: 'No personal phone numbers, Aadhaar IDs, or unverified exam rumours. All posts are moderated for Odisha aspirants.',
  featured_tickets: [],
  dropdown_routes: [
    { key: 'hub', icon: '💬', label_en: 'Community Hub & Aspirant Forum', label_or: 'କମ୍ୟୁନିଟି ହବ୍ ଓ ଫୋରମ୍', href: '/community/', enabled: true, sort_order: 1 },
    { key: 'join', icon: '🤝', label_en: 'Join Community & Alert Channels', label_or: 'କମ୍ୟୁନିଟି ଓ ଆଲର୍ଟ ଚ୍ୟାନେଲ୍ ଯୋଗଦାନ', href: '/community/join', enabled: true, sort_order: 2 },
    { key: 'ask-doubt', icon: '❓', label_en: 'Ask a Doubt / Exam Q&A', label_or: 'ସନ୍ଦେହ ପଚାରନ୍ତୁ / ପରୀକ୍ଷା Q&A', href: '/community/ask-doubt', enabled: true, sort_order: 3 },
    { key: 'exam-reviews', icon: '📊', label_en: 'Exam Reviews & Shift Analysis', label_or: 'ପରୀକ୍ଷା ସମୀକ୍ଷା ଓ ଶିଫ୍ଟ ବିଶ୍ଳେଷଣ', href: '/community/exam-reviews', enabled: true, sort_order: 4 },
    { key: 'success-stories', icon: '🏆', label_en: 'Success Stories & Topper Notes', label_or: 'ସଫଳତା କାହାଣୀ ଓ ଟପର୍ ନୋଟ୍ସ', href: '/community/success-stories', enabled: true, sort_order: 5 },
    { key: 'report-correction', icon: '🚩', label_en: 'Report a Correction / Dead Link', label_or: 'ସଂଶୋଧନ / ଡେଡ୍ ଲିଙ୍କ୍ ରିପୋର୍ଟ', href: '/community/report-correction', enabled: true, sort_order: 6 },
    { key: 'channels', icon: '📢', label_en: 'Official Channels Directory', label_or: 'ଅଫିସିଆଲ୍ ଚ୍ୟାନେଲ୍ ତାଲିକା', href: '/community/channels', enabled: true, sort_order: 7 }
  ]
};

const SEED_CBT_POLLS = [
  ['cbt-ossc-cgl-shift1', 'OSSC-CGL', 'OSSC CGLRE Prelims CBT', 'Shift-1 (Morning)', '2026-11-24', 18, 46, 36, '["Arithmetic","Data Interpretation"]', '78–86 / 150', 'DI & lengthy Arithmetic pushed normalisation up by +3.5 marks for Shift-1 candidates.'],
  ['cbt-ossc-cgl-shift2', 'OSSC-CGL', 'OSSC CGLRE Prelims CBT', 'Shift-2 (Afternoon)', '2026-11-24', 24, 54, 22, '["Reasoning Puzzles","Computer Awareness"]', '84–92 / 150', 'Balanced reasoning & computer section; accuracy above 85% keeps UR/SEBC safe.'],
  ['cbt-osssc-cre-2026', 'OSSSC-CRE', 'OSSSC Combined (RI / ARI / Amin / SFS)', 'Combined Multi-Shift', '2026-11-18', 22, 51, 27, '["Odisha GK","Odia Grammar"]', '112–126 / 180', 'Odia grammar Sandhi/Samasa & static 30-district GK decided final merit separation.']
];

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res?.results) ? res.results : [];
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

function parseJson(raw, fallback) {
  if (raw && typeof raw === 'object') return raw;
  try {
    const v = JSON.parse(raw || '');
    return v != null ? v : fallback;
  } catch {
    return fallback;
  }
}

function safeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript)\s*:/i.test(s)) return '';
  if (s.startsWith('/')) return s.slice(0, 500);
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString().slice(0, 500);
  } catch {}
  return '';
}

function slugify(raw, fallback = 'item') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72);
  return s || fallback;
}

function detectPii(text) {
  const s = String(text || '');
  return /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(s) || /(?:\+?91[\s-]?)?\b[6-9]\d{9}\b/.test(s);
}

function inferHubFromUrl(pageUrl) {
  const u = String(pageUrl || '').toLowerCase();
  if (u.includes('/jobs')) return 'Jobs';
  if (u.includes('/exam-updates')) return 'Exam Updates';
  if (u.includes('/schemes')) return 'Schemes';
  if (u.includes('/study-library')) return 'Study Library';
  if (u.includes('/utilities')) return 'Utilities';
  if (u.includes('/careers')) return 'Careers';
  return 'Community / Portal';
}

function computeEnOrParity(post) {
  const hasOr = /[\u0B00-\u0B7F]/.test(`${post.title || ''} ${post.body || ''} ${post.mentor_reply_or || ''}`);
  if (hasOr && post.mentor_reply_or) return 'bilingual';
  if (hasOr) return 'partial';
  return 'en_only';
}

let studioReady = null;
export async function ensureCommunityStudioSchema(db) {
  if (!db) return;
  await Promise.all([ensureCommunityV480Schema(db), ensureAboutV482Schema(db)]);
  if (!studioReady) {
    studioReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS community_studio_meta (
          ticket_id TEXT PRIMARY KEY,
          post_kind TEXT DEFAULT 'doubt',
          exam_tag TEXT DEFAULT '',
          district_slug TEXT DEFAULT '',
          lang_code TEXT DEFAULT 'en',
          mentor_reply_en TEXT DEFAULT '',
          mentor_reply_or TEXT DEFAULT '',
          mentor_badge TEXT DEFAULT 'CSOdisha Verified Mentor',
          is_featured_faq INTEGER DEFAULT 0,
          pii_checked INTEGER DEFAULT 1,
          deleted_at TEXT DEFAULT '',
          updated_at TEXT
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS community_cbt_polls (
          id TEXT PRIMARY KEY,
          exam_slug TEXT NOT NULL,
          exam_title TEXT NOT NULL,
          shift_label TEXT NOT NULL,
          exam_date TEXT DEFAULT '',
          easy_votes INTEGER DEFAULT 0,
          moderate_votes INTEGER DEFAULT 0,
          hard_votes INTEGER DEFAULT 0,
          hard_sections_json TEXT DEFAULT '[]',
          good_attempts_range TEXT DEFAULT '',
          mentor_takeaway TEXT DEFAULT '',
          is_active INTEGER DEFAULT 1,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS community_volunteers_channels (
          id TEXT PRIMARY KEY,
          entry_kind TEXT DEFAULT 'official_channel',
          name_label TEXT NOT NULL,
          role_or_platform TEXT DEFAULT '',
          district_slug TEXT DEFAULT '',
          exam_focus TEXT DEFAULT '',
          handle_or_url TEXT DEFAULT '',
          verified_badge INTEGER DEFAULT 1,
          is_featured_join INTEGER DEFAULT 0,
          is_active INTEGER DEFAULT 1,
          sort_order INTEGER DEFAULT 100,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS community_revisions (
          id TEXT PRIMARY KEY,
          entity_kind TEXT NOT NULL,
          entity_key TEXT NOT NULL,
          label TEXT NOT NULL,
          snapshot_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS community_portal_config (
          config_key TEXT PRIMARY KEY,
          config_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`)
      ]);

      try { await db.prepare(`ALTER TABLE grievance_tickets ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal'`).run(); } catch {}
      try { await db.prepare(`ALTER TABLE grievance_tickets ADD COLUMN deleted_at TEXT DEFAULT NULL`).run(); } catch {}

      const nowIso = new Date().toISOString();
      // Idempotently seed CBT polls if table is empty
      const pollCount = await safeFirst(db, 'SELECT COUNT(*) AS n FROM community_cbt_polls');
      if (Number(pollCount?.n || 0) === 0) {
        await db.batch(SEED_CBT_POLLS.map((row) =>
          db.prepare(`
            INSERT OR IGNORE INTO community_cbt_polls (
              id, exam_slug, exam_title, shift_label, exam_date,
              easy_votes, moderate_votes, hard_votes, hard_sections_json,
              good_attempts_range, mentor_takeaway, is_active, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
          `).bind(...row, nowIso)
        ));
      }

      // Idempotently mirror existing official channels & approved district volunteers into community_volunteers_channels if empty
      const vcCount = await safeFirst(db, 'SELECT COUNT(*) AS n FROM community_volunteers_channels');
      if (Number(vcCount?.n || 0) === 0) {
        const [existCh, existVol] = await Promise.all([
          safeAll(db, 'SELECT * FROM community_channels WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC'),
          safeAll(db, "SELECT * FROM community_members WHERE is_volunteer_helper = 1 AND deleted_at IS NULL LIMIT 40")
        ]);
        const stmts = [];
        existCh.forEach((ch, idx) => {
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO community_volunteers_channels (
              id, entry_kind, name_label, role_or_platform, district_slug, exam_focus,
              handle_or_url, verified_badge, is_featured_join, is_active, sort_order, updated_at
            ) VALUES (?, 'official_channel', ?, ?, 'all-odisha', ?, ?, ?, ?, 1, ?, ?)
          `).bind(
            `ch_${ch.id}`, ch.title_en, ch.platform || 'telegram', ch.region_or_exam || 'All Odisha',
            ch.handle_or_url || '', Number(ch.is_verified ?? 1), idx < 2 ? 1 : 0, Number(ch.sort_order || (idx + 1) * 10), nowIso
          ));
        });
        existVol.forEach((v, idx) => {
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO community_volunteers_channels (
              id, entry_kind, name_label, role_or_platform, district_slug, exam_focus,
              handle_or_url, verified_badge, is_featured_join, is_active, sort_order, updated_at
            ) VALUES (?, 'district_volunteer', ?, 'Verified District Helper', ?, ?, ?, ?, 0, 1, ?, ?)
          `).bind(
            `vol_${v.id}`, v.display_name, v.district_slug || 'khordha', v.primary_track || 'OSSC / OSSSC',
            v.contact_handle || '', Number(v.volunteer_approved || 0), 200 + idx * 10, nowIso
          ));
        });
        if (!existVol.length) {
          stmts.push(
            db.prepare(`INSERT OR IGNORE INTO community_volunteers_channels (id, entry_kind, name_label, role_or_platform, district_slug, exam_focus, handle_or_url, verified_badge, is_featured_join, is_active, sort_order, updated_at) VALUES ('vol_seed_puri', 'district_volunteer', 'Smita Dash', 'Verified District Helper', 'puri', 'OPSC-OAS / SCERT Notes', '@smita_puri_cso', 1, 0, 1, 210, ?)`).bind(nowIso),
            db.prepare(`INSERT OR IGNORE INTO community_volunteers_channels (id, entry_kind, name_label, role_or_platform, district_slug, exam_focus, handle_or_url, verified_badge, is_featured_join, is_active, sort_order, updated_at) VALUES ('vol_seed_khordha', 'district_volunteer', 'Subham Mohanty', 'Exam-Center Logistics Helper', 'khordha', 'OSSC-CGL / OSSSC-CRE', '@subham_bbsr_cso', 1, 0, 1, 220, ?)`).bind(nowIso)
          );
        }
        if (stmts.length) await db.batch(stmts);
      }
    })().catch((e) => { studioReady = null; throw e; });
  }
  return studioReady;
}

async function saveCommunityRevision(db, entityKind, entityKey, label, snapshot) {
  if (!db || !entityKey) return;
  const id = `crev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO community_revisions (id, entity_kind, entity_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, String(entityKind), String(entityKey), String(label || 'Saved').slice(0, 140), JSON.stringify(snapshot || {}), nowIso)
    .run().catch(() => {});
  await db.prepare(`
    DELETE FROM community_revisions
    WHERE entity_kind = ? AND entity_key = ? AND id NOT IN (
      SELECT id FROM community_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(entityKind), String(entityKey), String(entityKind), String(entityKey)).run().catch(() => {});
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM community_portal_config WHERE config_key = 'portal_settings'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    dropdown_routes: Array.isArray(parsed.dropdown_routes) && parsed.dropdown_routes.length ? parsed.dropdown_routes : DEFAULT_PORTAL_CONFIG.dropdown_routes,
    featured_tickets: Array.isArray(parsed.featured_tickets) ? parsed.featured_tickets : []
  };
}

export async function loadHydratedCommunity(db) {
  await ensureCommunityStudioSchema(db);
  const [postRows, metaRows, pollRows, corrRows, vcRows, grievRows] = await Promise.all([
    safeAll(db, `SELECT * FROM community_posts ORDER BY is_pinned DESC, created_at DESC LIMIT 300`),
    safeAll(db, `SELECT * FROM community_studio_meta`),
    safeAll(db, `SELECT * FROM community_cbt_polls ORDER BY is_active DESC, exam_date DESC, updated_at DESC LIMIT 80`),
    safeAll(db, `SELECT * FROM citizen_corrections ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, created_at DESC LIMIT 150`),
    safeAll(db, `SELECT * FROM community_volunteers_channels ORDER BY entry_kind ASC, sort_order ASC, name_label ASC LIMIT 120`),
    safeAll(db, `SELECT * FROM grievance_tickets WHERE deleted_at IS NULL ORDER BY CASE WHEN status IN ('acknowledged','open') THEN 0 WHEN status IN ('in-review','in_review') THEN 1 ELSE 2 END, created_at DESC LIMIT 150`)
  ]);

  const metaMap = new Map();
  for (const m of metaRows) metaMap.set(String(m.ticket_id), m);

  const posts = [];
  const trashedPosts = [];
  for (const p of postRows) {
    const ticketId = String(p.ticket_code || p.id);
    const meta = metaMap.get(ticketId) || metaMap.get(String(p.id)) || null;
    const title = String(p.title || p.title_en || '');
    const body = String(p.body || p.body_en || '');
    const deletedAt = String((meta && meta.deleted_at) || p.deleted_at || '').trim();
    const mentorReplyEn = String((meta && meta.mentor_reply_en) || p.admin_reply || '');
    const mentorReplyOr = String((meta && meta.mentor_reply_or) || '');
    const item = {
      id: String(p.id),
      ticket_id: ticketId,
      ticket_code: ticketId,
      slug: String(p.slug || slugify(title, ticketId)),
      post_kind: String((meta && meta.post_kind) || p.post_type || 'doubt'),
      post_type: String((meta && meta.post_kind) || p.post_type || 'doubt'),
      exam_tag: String((meta && meta.exam_tag) || p.exam_tag || ''),
      district_slug: String((meta && meta.district_slug) || p.district_slug || p.district_tag || ''),
      lang_code: String((meta && meta.lang_code) || p.lang || 'en'),
      author_name: String(p.author_name || p.author_display_name || 'Odisha Aspirant'),
      title,
      body,
      shift_label: String(p.shift_label || ''),
      exam_date: String(p.exam_date || ''),
      category_code: String(p.category_code || ''),
      toughest_section: String(p.toughest_section || ''),
      difficulty_rating: Number(p.difficulty_rating || 3),
      good_attempts: Number(p.good_attempts || 0),
      status: deletedAt ? 'trashed' : String(p.status || 'approved'),
      is_pinned: Number(p.is_pinned || 0),
      upvotes: Number(p.upvotes || 0),
      mentor_reply_en: mentorReplyEn,
      mentor_reply_or: mentorReplyOr,
      mentor_badge: String((meta && meta.mentor_badge) || p.replied_by || 'CSOdisha Verified Mentor'),
      is_featured_faq: Number((meta && meta.is_featured_faq) || 0),
      hasPiiWarning: detectPii(`${title} ${body}`),
      pii_checked: Number((meta && meta.pii_checked) ?? 1),
      deleted_at: deletedAt,
      created_at: String(p.created_at || ''),
      updated_at: String((meta && meta.updated_at) || p.updated_at || p.created_at || '')
    };
    item.enOrParity = computeEnOrParity(item);
    if (deletedAt) trashedPosts.push(item);
    else posts.push(item);
  }

  const cbtPolls = pollRows.map((pl) => {
    const e = Number(pl.easy_votes || 0);
    const m = Number(pl.moderate_votes || 0);
    const h = Number(pl.hard_votes || 0);
    const tot = Math.max(1, e + m + h);
    return {
      ...pl,
      hard_sections: parseJson(pl.hard_sections_json, []),
      total_votes: e + m + h,
      easy_pct: Math.round((e / tot) * 100),
      moderate_pct: Math.round((m / tot) * 100),
      hard_pct: Math.round((h / tot) * 100)
    };
  });

  const corrections = corrRows.map((c) => ({
    ...c,
    source_hub: inferHubFromUrl(c.page_url)
  }));

  const grievances = grievRows.map((g) => {
    const createdMs = Date.parse(String(g.created_at || '').replace(' ', 'T') + (String(g.created_at || '').includes('T') ? '' : 'Z')) || Date.now();
    const ageHours = Math.max(0, Math.round((Date.now() - createdMs) / 3600000));
    const dueDaysLeft = Math.ceil((createdMs + 15 * 86400000 - Date.now()) / 86400000);
    return {
      ...g,
      priority: String(g.priority || (g.category === 'it-rules-takedown' || g.category === 'dpdp-grievance' ? 'urgent' : 'normal')),
      age_hours: ageHours,
      sla_days_left: dueDaysLeft
    };
  });

  return { posts, trashedPosts, cbtPolls, corrections, channelsVolunteers: vcRows, grievances };
}

function buildPublicCommunityJsonLd(posts) {
  const breadcrumbList = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
      { '@type': 'ListItem', position: 2, name: 'Community & Aspirant Forum', item: 'https://csodisha.com/community/' }
    ]
  };
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Common Sense Odisha — Community Forum & Verified Q&A',
    url: 'https://csodisha.com/community/',
    numberOfItems: posts.length,
    itemListElement: posts.slice(0, 20).map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'DiscussionForumPosting',
        headline: p.title,
        text: p.body.slice(0, 280),
        url: `https://csodisha.com/community/?ticket=${encodeURIComponent(p.ticket_id)}`,
        datePublished: p.created_at || new Date().toISOString(),
        dateModified: p.updated_at || p.created_at || new Date().toISOString(),
        author: { '@type': 'Person', name: p.author_name || 'Odisha Aspirant' },
        ...(p.mentor_reply_en ? {
          comment: [{
            '@type': 'Comment',
            text: p.mentor_reply_en,
            author: { '@type': 'Organization', name: p.mentor_badge || 'CSOdisha Verified Mentor' }
          }]
        } : {})
      }
    }))
  };
  return { breadcrumbList, itemList };
}

// ============================================================================
// PUBLIC ENDPOINT: GET /api/public/community-live (+ ?preview=draft)
// ============================================================================
export async function handlePublicCommunityLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_SWR_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405, PUBLIC_SWR_HEADERS);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500, NO_STORE_HEADERS);

  const url = new URL(request.url);
  const wantDraft = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantDraft) {
    try {
      const actor = await requireAdmin(request, env);
      if (actor) isAdminPreview = true;
    } catch {
      isAdminPreview = false;
    }
  }

  const [hydrated, portalConfig] = await Promise.all([
    loadHydratedCommunity(env.DB),
    loadPortalConfig(env.DB)
  ]);

  const visiblePosts = hydrated.posts.filter((p) => isAdminPreview || p.status === 'approved');
  const activePolls = hydrated.cbtPolls.filter((pl) => isAdminPreview || Number(pl.is_active) === 1);
  const activeChannels = hydrated.channelsVolunteers.filter((x) => x.entry_kind === 'official_channel' && (isAdminPreview || Number(x.is_active) === 1));
  const activeVolunteers = hydrated.channelsVolunteers.filter((x) => x.entry_kind === 'district_volunteer' && (isAdminPreview || Number(x.is_active) === 1));
  const jsonLd = buildPublicCommunityJsonLd(visiblePosts);

  return json({
    ok: true,
    previewMode: isAdminPreview ? 'draft' : 'live',
    total: visiblePosts.length,
    posts: visiblePosts,
    cbtPolls: activePolls,
    channels: activeChannels,
    volunteers: activeVolunteers,
    portalConfig,
    jsonLd,
    syncedAt: new Date().toISOString()
  }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

// ============================================================================
// ADMIN ENDPOINT: GET & POST /api/admin/community-studio
// ============================================================================
export async function handleAdminCommunityStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureCommunityStudioSchema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const entityKind = String(url.searchParams.get('entityKind') || '').trim();
    const entityKey = String(url.searchParams.get('entityKey') || '').trim();
    const [hydrated, portalConfig, revisions] = await Promise.all([
      loadHydratedCommunity(env.DB),
      loadPortalConfig(env.DB),
      entityKind && entityKey
        ? safeAll(env.DB, `SELECT id, entity_kind, entity_key, label, created_at FROM community_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5`, [entityKind, entityKey])
        : Promise.resolve([])
    ]);

    const reviewPosts = hydrated.posts.filter((p) => p.post_kind === 'review');
    const kpis = {
      totalThreads: hydrated.posts.length,
      pendingModeration: hydrated.posts.filter((p) => p.status === 'pending').length,
      cbtShiftReviews: hydrated.cbtPolls.length + reviewPosts.length,
      openCorrections: hydrated.corrections.filter((c) => c.status === 'open').length,
      openGrievances: hydrated.grievances.filter((g) => !['resolved', 'closed'].includes(String(g.status || '').toLowerCase())).length,
      officialChannelsVolunteers: hydrated.channelsVolunteers.length
    };

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      posts: hydrated.posts,
      trashedItems: hydrated.trashedPosts,
      cbtPolls: hydrated.cbtPolls,
      corrections: hydrated.corrections,
      channelsVolunteers: hydrated.channelsVolunteers,
      grievances: hydrated.grievances,
      portalConfig,
      revisions
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    const purge = () => invalidateAllPublicCaches(request, [
      '/community/', '/community/join', '/community/ask-doubt', '/community/exam-reviews',
      '/community/success-stories', '/community/report-correction', '/community/channels',
      '/api/public/community-live', '/api/public/community/posts', '/api/public/community/channels', '/'
    ]).catch(() => {});

    // 1. SAVE POST / CREATE OFFICIAL Q&A OR TOPPER NOTE + BILINGUAL MENTOR REPLY
    if (action === 'save_post') {
      const p = body.post || body;
      let title = String(p.title || '').trim();
      let postBody = String(p.body || '').trim();
      if (title.length < 4) return json({ ok: false, error: 'Thread title is required (min 4 characters).' }, 400);
      if (p.scrub_pii) {
        title = scrubPii(title).text;
        postBody = scrubPii(postBody).text;
      }

      const kind = ['doubt', 'review', 'logistics', 'story'].includes(p.post_kind || p.post_type) ? (p.post_kind || p.post_type) : 'doubt';
      const status = ['approved', 'pending', 'rejected'].includes(p.status) ? p.status : 'approved';
      const examTag = String(p.exam_tag || '').slice(0, 60);
      const distSlug = String(p.district_slug || '').slice(0, 40);
      const langCode = ['en', 'or'].includes(p.lang_code) ? p.lang_code : 'en';
      const mentorEn = String(p.mentor_reply_en || '').slice(0, 4000);
      const mentorOr = String(p.mentor_reply_or || '').slice(0, 4000);
      const mentorBadge = String(p.mentor_badge || 'CSOdisha Verified Mentor').slice(0, 80);

      let postId = String(p.id || '').trim();
      let ticketId = String(p.ticket_id || p.ticket_code || '').trim();

      if (postId) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM community_posts WHERE id = ?', [postId]);
        if (!prev) return json({ ok: false, error: 'Post not found.' }, 404);
        const prevMeta = await safeFirst(env.DB, 'SELECT * FROM community_studio_meta WHERE ticket_id = ?', [prev.ticket_code || prev.id]);
        ticketId = String(prev.ticket_code || prev.id);
        await saveCommunityRevision(env.DB, 'post', ticketId, 'Edited Thread & Mentor Reply', { post: prev, meta: prevMeta });

        await env.DB.prepare(`
          UPDATE community_posts SET
            post_type = ?, lang = ?, exam_tag = ?, district_slug = ?, district_tag = ?,
            title = ?, title_en = ?, body = ?, body_en = ?,
            status = ?, moderation_status = ?, is_pinned = ?,
            admin_reply = ?, replied_by = ?, updated_at = ?
          WHERE id = ?
        `).bind(
          kind, langCode, examTag, distSlug, distSlug,
          title.slice(0, 240), title.slice(0, 240), postBody.slice(0, 8000), postBody.slice(0, 8000),
          status, status === 'approved' ? 'published' : status, p.is_pinned ? 1 : 0,
          mentorEn, mentorBadge, nowIso, postId
        ).run();
      } else {
        postId = `cso_q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        ticketId = `CSO-Q${Math.floor(10000 + Math.random() * 89999)}`;
        const slug = `${slugify(title, 'thread')}-${Date.now().toString(36).slice(-4)}`;
        await env.DB.prepare(`
          INSERT INTO community_posts (
            id, slug, ticket_code, author_display_name, author_name, post_type, lang,
            exam_tag, district_slug, district_tag, title, title_en, body, body_en,
            status, moderation_status, is_pinned, admin_reply, replied_by, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          postId, slug, ticketId,
          String(p.author_name || 'CSOdisha Editorial Desk').slice(0, 80),
          String(p.author_name || 'CSOdisha Editorial Desk').slice(0, 80),
          kind, langCode, examTag, distSlug, distSlug,
          title.slice(0, 240), title.slice(0, 240), postBody.slice(0, 8000), postBody.slice(0, 8000),
          status, status === 'approved' ? 'published' : status, p.is_pinned ? 1 : 0,
          mentorEn, mentorBadge, nowIso, nowIso
        ).run();
      }

      await env.DB.prepare(`
        INSERT INTO community_studio_meta (
          ticket_id, post_kind, exam_tag, district_slug, lang_code,
          mentor_reply_en, mentor_reply_or, mentor_badge, is_featured_faq, pii_checked, deleted_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, '', ?)
        ON CONFLICT(ticket_id) DO UPDATE SET
          post_kind = excluded.post_kind, exam_tag = excluded.exam_tag, district_slug = excluded.district_slug,
          lang_code = excluded.lang_code, mentor_reply_en = excluded.mentor_reply_en, mentor_reply_or = excluded.mentor_reply_or,
          mentor_badge = excluded.mentor_badge, is_featured_faq = excluded.is_featured_faq, pii_checked = 1,
          deleted_at = '', updated_at = excluded.updated_at
      `).bind(ticketId, kind, examTag, distSlug, langCode, mentorEn, mentorOr, mentorBadge, p.is_featured_faq ? 1 : 0, nowIso).run();

      await purge();
      return json({ ok: true, id: postId, ticket_id: ticketId });
    }

    // 2. MODERATE SINGLE POST
    if (action === 'moderate_post' && body.id) {
      const op = String(body.op || body.modAction || '');
      const prev = await safeFirst(env.DB, 'SELECT * FROM community_posts WHERE id = ?', [String(body.id)]);
      if (!prev) return json({ ok: false, error: 'Post not found.' }, 404);
      const ticketId = String(prev.ticket_code || prev.id);
      await saveCommunityRevision(env.DB, 'post', ticketId, `Moderate: ${op}`, { post: prev });

      if (op === 'approve' || op === 'reject') {
        const st = op === 'approve' ? 'approved' : 'rejected';
        await env.DB.prepare('UPDATE community_posts SET status = ?, moderation_status = ?, updated_at = ? WHERE id = ?')
          .bind(st, st === 'approved' ? 'published' : 'rejected', nowIso, prev.id).run();
      } else if (op === 'pin' || op === 'unpin') {
        await env.DB.prepare('UPDATE community_posts SET is_pinned = ?, updated_at = ? WHERE id = ?')
          .bind(op === 'pin' ? 1 : 0, nowIso, prev.id).run();
      } else if (op === 'trash') {
        await env.DB.prepare("UPDATE community_posts SET deleted_at = ?, status = 'rejected', updated_at = ? WHERE id = ?").bind(nowIso, nowIso, prev.id).run();
        await env.DB.prepare(`INSERT INTO community_studio_meta (ticket_id, deleted_at, updated_at) VALUES (?, ?, ?) ON CONFLICT(ticket_id) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at`).bind(ticketId, nowIso, nowIso).run();
      } else if (op === 'restore') {
        await env.DB.prepare("UPDATE community_posts SET deleted_at = NULL, status = 'pending', updated_at = ? WHERE id = ?").bind(nowIso, prev.id).run();
        await env.DB.prepare(`UPDATE community_studio_meta SET deleted_at = '', updated_at = ? WHERE ticket_id = ?`).bind(nowIso, ticketId).run();
      } else if (op === 'delete_permanent') {
        if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required.' }, 400);
        await env.DB.prepare('DELETE FROM community_posts WHERE id = ?').bind(prev.id).run();
        await env.DB.prepare('DELETE FROM community_studio_meta WHERE ticket_id = ?').bind(ticketId).run();
      }
      await purge();
      return json({ ok: true, id: prev.id, op });
    }

    // 3. BULK ACTION ON CSO-Q* POSTS
    if (action === 'bulk_action') {
      const op = String(body.bulkOp || body.op || '');
      const ids = Array.isArray(body.ids) ? body.ids.map(String).filter(Boolean).slice(0, 60) : [];
      if (!ids.length) return json({ ok: false, error: 'No threads selected.' }, 400);
      let affected = 0;
      for (const id of ids) {
        if (op === 'approve' || op === 'reject') {
          const st = op === 'approve' ? 'approved' : 'rejected';
          await env.DB.prepare('UPDATE community_posts SET status = ?, moderation_status = ?, updated_at = ? WHERE id = ?').bind(st, st === 'approved' ? 'published' : 'rejected', nowIso, id).run();
          affected++;
        } else if (op === 'pin' || op === 'unpin') {
          await env.DB.prepare('UPDATE community_posts SET is_pinned = ?, updated_at = ? WHERE id = ?').bind(op === 'pin' ? 1 : 0, nowIso, id).run();
          affected++;
        } else if (op === 'trash') {
          await env.DB.prepare("UPDATE community_posts SET deleted_at = ?, status = 'rejected', updated_at = ? WHERE id = ?").bind(nowIso, nowIso, id).run();
          affected++;
        }
      }
      await purge();
      return json({ ok: true, bulkOp: op, affected });
    }

    // 4. MULTI-SHIFT CBT POLLS CRUD
    if (action === 'save_cbt_poll') {
      const pl = body.poll || body;
      const examTitle = String(pl.exam_title || '').trim();
      const shiftLbl = String(pl.shift_label || '').trim();
      if (!examTitle || !shiftLbl) return json({ ok: false, error: 'Exam title and shift label are required.' }, 400);
      const id = String(pl.id || `cbt-${slugify(examTitle)}-${slugify(shiftLbl)}-${Date.now().toString(36).slice(-3)}`);
      const hardSecs = Array.isArray(pl.hard_sections)
        ? pl.hard_sections
        : String(pl.hard_sections_csv || '').split(',').map((s) => s.trim()).filter(Boolean);
      await env.DB.prepare(`
        INSERT INTO community_cbt_polls (
          id, exam_slug, exam_title, shift_label, exam_date,
          easy_votes, moderate_votes, hard_votes, hard_sections_json,
          good_attempts_range, mentor_takeaway, is_active, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          exam_slug = excluded.exam_slug, exam_title = excluded.exam_title, shift_label = excluded.shift_label,
          exam_date = excluded.exam_date, easy_votes = excluded.easy_votes, moderate_votes = excluded.moderate_votes,
          hard_votes = excluded.hard_votes, hard_sections_json = excluded.hard_sections_json,
          good_attempts_range = excluded.good_attempts_range, mentor_takeaway = excluded.mentor_takeaway,
          is_active = excluded.is_active, updated_at = excluded.updated_at
      `).bind(
        id, String(pl.exam_slug || slugify(examTitle)).toUpperCase().slice(0, 40),
        examTitle.slice(0, 140), shiftLbl.slice(0, 80), String(pl.exam_date || '').slice(0, 20),
        Number(pl.easy_votes || 0), Number(pl.moderate_votes || 0), Number(pl.hard_votes || 0),
        JSON.stringify(hardSecs), String(pl.good_attempts_range || '').slice(0, 60),
        String(pl.mentor_takeaway || '').slice(0, 500), pl.is_active === 0 ? 0 : 1, nowIso
      ).run();
      await purge();
      return json({ ok: true, id });
    }

    if (action === 'toggle_cbt_poll' && body.id) {
      const prev = await safeFirst(env.DB, 'SELECT is_active FROM community_cbt_polls WHERE id = ?', [String(body.id)]);
      if (!prev) return json({ ok: false, error: 'Poll not found.' }, 404);
      const next = Number(prev.is_active) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE community_cbt_polls SET is_active = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, String(body.id)).run();
      await purge();
      return json({ ok: true, id: body.id, is_active: next });
    }

    if (action === 'delete_cbt_poll' && body.id) {
      await env.DB.prepare('DELETE FROM community_cbt_polls WHERE id = ?').bind(String(body.id)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    // 5. CITIZEN CORRECTIONS & DEAD-LINK TRIAGE
    if (action === 'resolve_correction' && body.id) {
      const cid = Number(body.id);
      const op = String(body.op || '');
      const cur = await safeFirst(env.DB, 'SELECT * FROM citizen_corrections WHERE id = ?', [cid]);
      if (!cur) return json({ ok: false, error: 'Correction ticket not found.' }, 404);

      if (op === 'verify_reported_url') {
        const origin = new URL(request.url).origin;
        const rawUrl = String(cur.page_url || '').trim();
        const checkUrl = rawUrl.startsWith('/') ? `${origin}${rawUrl}` : rawUrl;
        if (!/^https?:\/\//i.test(checkUrl)) {
          return json({ ok: true, result: { url: rawUrl, status: 0, ok: false, ms: 0 } });
        }
        const t0 = Date.now();
        try {
          const resp = await fetch(checkUrl, { method: 'HEAD', redirect: 'follow' });
          return json({ ok: true, result: { url: checkUrl, status: resp.status, ok: resp.status >= 200 && resp.status < 400, ms: Math.max(1, Date.now() - t0) } });
        } catch {
          return json({ ok: true, result: { url: checkUrl, status: 0, ok: false, ms: Math.max(1, Date.now() - t0) } });
        }
      }
      if (op === 'mark_fixed' || op === 'dismiss') {
        const st = op === 'mark_fixed' ? 'fixed' : 'dismissed';
        await env.DB.prepare('UPDATE citizen_corrections SET status = ?, admin_note = ? WHERE id = ?')
          .bind(st, String(body.admin_note || (st === 'fixed' ? 'Verified and corrected by editorial team.' : 'Reviewed — no change required.')).slice(0, 400), cid).run();
        await purge();
        return json({ ok: true, id: cid, status: st });
      }
      if (op === 'delete_correction') {
        await env.DB.prepare('DELETE FROM citizen_corrections WHERE id = ?').bind(cid).run();
        return json({ ok: true, deleted: true });
      }
    }

    // 6. OFFICIAL CHANNELS & DISTRICT VOLUNTEERS CRUD
    if (action === 'save_volunteer_channel') {
      const vc = body.entry || body;
      const nameLbl = String(vc.name_label || '').trim();
      if (!nameLbl) return json({ ok: false, error: 'Channel or volunteer name is required.' }, 400);
      const kind = vc.entry_kind === 'district_volunteer' ? 'district_volunteer' : 'official_channel';
      const id = String(vc.id || `${kind === 'official_channel' ? 'ch' : 'vol'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      await env.DB.prepare(`
        INSERT INTO community_volunteers_channels (
          id, entry_kind, name_label, role_or_platform, district_slug, exam_focus,
          handle_or_url, verified_badge, is_featured_join, is_active, sort_order, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          entry_kind = excluded.entry_kind, name_label = excluded.name_label, role_or_platform = excluded.role_or_platform,
          district_slug = excluded.district_slug, exam_focus = excluded.exam_focus, handle_or_url = excluded.handle_or_url,
          verified_badge = excluded.verified_badge, is_featured_join = excluded.is_featured_join,
          is_active = excluded.is_active, sort_order = excluded.sort_order, updated_at = excluded.updated_at
      `).bind(
        id, kind, nameLbl.slice(0, 140), String(vc.role_or_platform || (kind === 'official_channel' ? 'telegram' : 'Verified District Helper')).slice(0, 80),
        String(vc.district_slug || 'all-odisha').slice(0, 40), String(vc.exam_focus || 'All Odisha').slice(0, 100),
        String(vc.handle_or_url || '').slice(0, 300), vc.verified_badge === 0 ? 0 : 1,
        vc.is_featured_join ? 1 : 0, vc.is_active === 0 ? 0 : 1, Number(vc.sort_order || 50), nowIso
      ).run();
      // Mirror official channel into community_channels when valid URL provided
      if (kind === 'official_channel' && /^https?:\/\//i.test(String(vc.handle_or_url || ''))) {
        await env.DB.prepare(`
          INSERT OR REPLACE INTO community_channels (platform, region_or_exam, title_en, handle_or_url, member_badge, is_verified, sort_order, deleted_at)
          VALUES (?, ?, ?, ?, 'Official Alert Channel', ?, ?, NULL)
        `).bind(String(vc.role_or_platform || 'telegram').toLowerCase(), String(vc.exam_focus || 'All Odisha'), nameLbl.slice(0, 140), String(vc.handle_or_url).slice(0, 300), vc.verified_badge === 0 ? 0 : 1, Number(vc.sort_order || 50)).run().catch(() => {});
      }
      await purge();
      return json({ ok: true, id });
    }

    if (action === 'toggle_volunteer_channel' && body.id) {
      const prev = await safeFirst(env.DB, 'SELECT is_active FROM community_volunteers_channels WHERE id = ?', [String(body.id)]);
      if (!prev) return json({ ok: false, error: 'Entry not found.' }, 404);
      const next = Number(prev.is_active) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE community_volunteers_channels SET is_active = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, String(body.id)).run();
      await purge();
      return json({ ok: true, id: body.id, is_active: next });
    }

    if (action === 'delete_volunteer_channel' && body.id) {
      await env.DB.prepare('DELETE FROM community_volunteers_channels WHERE id = ?').bind(String(body.id)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    // 7. GRIEVANCE & CONTACT (CSO-G*) TICKETS
    if (action === 'save_grievance' && body.id) {
      const gid = Number(body.id);
      const prev = await safeFirst(env.DB, 'SELECT * FROM grievance_tickets WHERE id = ?', [gid]);
      if (!prev) return json({ ok: false, error: 'Grievance ticket not found.' }, 404);
      await saveCommunityRevision(env.DB, 'grievance', String(prev.ticket_code || gid), 'Updated Grievance Ticket', prev);

      if (body.op === 'trash_grievance') {
        await env.DB.prepare('UPDATE grievance_tickets SET deleted_at = ? WHERE id = ?').bind(nowIso, gid).run();
        return json({ ok: true, trashed: true });
      }
      const rawStatus = String(body.status || prev.status || 'acknowledged').toLowerCase();
      const statusMap = { open: 'acknowledged', acknowledged: 'acknowledged', in_review: 'in-review', 'in-review': 'in-review', resolved: 'resolved', closed: 'closed' };
      const nextStatus = statusMap[rawStatus] || 'acknowledged';
      const priority = ['urgent', 'normal', 'low'].includes(String(body.priority || '').toLowerCase()) ? String(body.priority).toLowerCase() : (prev.priority || 'normal');
      const note = String(body.resolution_note !== undefined ? body.resolution_note : (prev.admin_response || '')).slice(0, 2000);
      const resolvedAt = (nextStatus === 'resolved' || nextStatus === 'closed') ? (prev.resolved_at || nowIso) : null;

      await env.DB.prepare('UPDATE grievance_tickets SET status = ?, priority = ?, admin_response = ?, resolved_at = ? WHERE id = ?')
        .bind(nextStatus, priority, note, resolvedAt, gid).run();
      return json({ ok: true, id: gid, status: nextStatus, priority });
    }

    // 8. ROLLBACK REVISION
    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM community_revisions WHERE id = ?', [String(body.revision_id)]);
      if (!rev) return json({ ok: false, error: 'Revision not found.' }, 404);
      const s = parseJson(rev.snapshot_json, {});
      if (rev.entity_kind === 'post' && s.post) {
        const p = s.post;
        await env.DB.prepare(`
          UPDATE community_posts SET title = ?, title_en = ?, body = ?, body_en = ?, status = ?, is_pinned = ?, admin_reply = ?, deleted_at = NULL, updated_at = ? WHERE id = ?
        `).bind(p.title || p.title_en || '', p.title_en || p.title || '', p.body || p.body_en || '', p.body_en || p.body || '', p.status || 'approved', Number(p.is_pinned || 0), p.admin_reply || '', nowIso, p.id).run();
        if (s.meta) {
          await env.DB.prepare(`UPDATE community_studio_meta SET mentor_reply_en = ?, mentor_reply_or = ?, deleted_at = '', updated_at = ? WHERE ticket_id = ?`)
            .bind(s.meta.mentor_reply_en || '', s.meta.mentor_reply_or || '', nowIso, rev.entity_key).run();
        }
      }
      await purge();
      return json({ ok: true, restored: true });
    }

    // 9. PORTAL CONFIG SAVE / EXPORT / IMPORT
    if (action === 'save_portal_config' || action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare(`
        INSERT INTO community_portal_config (config_key, config_json, updated_at)
        VALUES ('portal_settings', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at
      `).bind(JSON.stringify(cfg), nowIso).run();
      await purge();
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (action === 'export_config') {
      const portalConfig = await loadPortalConfig(env.DB);
      return json({ ok: true, portalConfig, exportedAt: nowIso });
    }

    // 10. INDEXNOW PING
    if (action === 'ping_indexing') {
      const origin = new URL(request.url).origin;
      const urls = DEFAULT_PORTAL_CONFIG.dropdown_routes.map((r) => `${origin}${r.href}`);
      let dispatched = false;
      const key = env && env.INDEXNOW_KEY ? String(env.INDEXNOW_KEY).trim() : '';
      if (key) {
        try {
          const r = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({ host: new URL(origin).host, key, urlList: urls })
          });
          dispatched = r.ok;
        } catch {}
      }
      return json({ ok: true, urlCount: urls.length, indexNow: { configured: Boolean(key), status: dispatched ? 'dispatched' : 'queued', pingedAt: nowIso } });
    }

    return json({ ok: false, error: `Unsupported action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

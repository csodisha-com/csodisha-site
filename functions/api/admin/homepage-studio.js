/**
 * Admin Studio & Public Sync — 11-Zone Live Home Page Control Center API (v516)
 * Routes:
 *   GET/POST /api/admin/homepage-studio   (requireAdmin -> clean HTTP 401; CSRF guarded on POST)
 *   GET      /api/public/homepage-live    (public SWR cache, or ?preview=draft no-store for admins)
 * Non-destructive CREATE TABLE IF NOT EXISTS. Zero legacy blocks. Zero mock data.
 */
import { requireAdmin } from './ai-providers.js';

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

const DEFAULT_SECTIONS = [
  {
    section_key: 'breaking_ribbon',
    title_en: 'Breaking Alert Ribbon',
    title_or: 'ଜରୁରୀ ସୂଚନା ପଟ୍ଟିକା',
    is_enabled: 0,
    max_items: 1,
    sort_order: 5,
    config_json: JSON.stringify({
      style: 'deadline',
      message_en: '',
      message_or: '',
      cta_label: 'Check Now →',
      cta_url: '/exam-updates/',
      expire_at: ''
    })
  },
  {
    section_key: 'header_nav',
    title_en: 'Header & Nav Bar',
    title_or: 'ହେଡର୍ ଓ ନାଭିଗେସନ୍',
    is_enabled: 1,
    max_items: 9,
    sort_order: 8,
    config_json: JSON.stringify({
      brand_title: 'Common Sense Odisha',
      global_search: true,
      active_languages: ['en', 'or', 'hi'],
      theme_toggle: true,
      a11y_toggle: true
    })
  },
  {
    section_key: 'hero_command',
    title_en: 'Hero Command Center',
    title_or: 'ମୁଖ୍ୟ କମାଣ୍ଡ ସେଣ୍ଟର',
    is_enabled: 1,
    max_items: 4,
    sort_order: 10,
    config_json: JSON.stringify({
      eyebrow: 'Verified Odisha Public Portal',
      heading: 'COMMON SENSE ODISHA',
      ask_widget_enabled: true,
      placeholder_en: 'Ask CSOdisha — jobs, schemes, admit cards, tools…',
      placeholder_or: 'CSOdisha କୁ ପଚାରନ୍ତୁ — ଚାକିରି, ଯୋଜନା, ଆଡମିଟ୍ କାର୍ଡ…',
      watchlist_banner_enabled: true,
      watchlist_placement: 'below_hero'
    })
  },
  {
    section_key: 'latest_updates',
    title_en: 'Latest Updates',
    title_or: 'ସଦ୍ୟତମ ଅପଡେଟ୍',
    is_enabled: 1,
    max_items: 4,
    sort_order: 20,
    config_json: JSON.stringify({
      cta_label: 'View All →',
      cta_url: '/exam-updates/',
      tabs: ['All', 'Jobs', 'Admit Cards', 'Schemes'],
      sort_mode: 'latest',
      auto_hide_expired: true,
      show_urgency_badges: true
    })
  },
  {
    section_key: 'on_device_utilities',
    title_en: 'On-Device Utilities',
    title_or: 'ଅନ୍-ଡିଭାଇସ୍ ଉପକରଣ',
    is_enabled: 1,
    max_items: 6,
    sort_order: 30,
    config_json: JSON.stringify({
      privacy_badge_enabled: true,
      privacy_badge_en: '100% Local · Zero Uploads',
      privacy_badge_or: '୧୦୦% ଲୋକାଲ୍ · କୌଣସି ଅପଲୋଡ୍ ନାହିଁ',
      cta_label: 'All 24 Tools →',
      cta_url: '/utilities/'
    })
  },
  {
    section_key: 'flagship_schemes',
    title_en: 'Flagship Schemes & Audience Pills',
    title_or: 'ପ୍ରମୁଖ ଯୋଜନା',
    is_enabled: 1,
    max_items: 4,
    sort_order: 40,
    config_json: JSON.stringify({
      cta_label: 'All Schemes →',
      cta_url: '/schemes/',
      audiences: ['Women', 'Students', 'Farmers', 'Seniors']
    })
  },
  {
    section_key: 'latest_jobs',
    title_en: 'Latest Jobs',
    title_or: 'ସଦ୍ୟତମ ଚାକିରି',
    is_enabled: 1,
    max_items: 4,
    sort_order: 50,
    config_json: JSON.stringify({
      cta_label: 'All Jobs →',
      cta_url: '/jobs/',
      sort_mode: 'latest',
      jobs_only_filter: true,
      show_vacancy_badge: true,
      show_countdown_badge: true,
      auto_hide_expired: true
    })
  },
  {
    section_key: 'admit_keys_results',
    title_en: 'Admit, Keys & Results',
    title_or: 'ଆଡମିଟ୍ କାର୍ଡ ଓ ଫଳାଫଳ',
    is_enabled: 1,
    max_items: 4,
    sort_order: 60,
    config_json: JSON.stringify({
      cta_label: 'All Updates →',
      cta_url: '/exam-updates/',
      default_tab: 'admit',
      tab_admit: true,
      tab_keys: true,
      tab_results: true,
      show_board_badge: true
    })
  },
  {
    section_key: 'aspirant_desk',
    title_en: 'Aspirant & Citizen Desk',
    title_or: 'ଆଶାୟୀ ଓ ନାଗରିକ ଡେସ୍କ',
    is_enabled: 1,
    max_items: 4,
    sort_order: 70,
    config_json: JSON.stringify({
      cta_label: 'Community Hub →',
      cta_url: '/community/',
      sort_mode: 'upvotes',
      show_helper_badge: true,
      show_upvotes: true,
      primaryLabel: 'Ask a Doubt',
      primaryUrl: '/community/ask-doubt',
      secondaryLabel: 'Join Channels',
      secondaryUrl: '/community/join'
    })
  },
  {
    section_key: 'trust_rail',
    title_en: 'Trust & Verification Rail',
    title_or: 'ବିଶ୍ୱାସ ଓ ଯାଞ୍ଚ',
    is_enabled: 1,
    max_items: 3,
    sort_order: 80,
    config_json: '{}'
  },
  {
    section_key: 'global_footer',
    title_en: 'Global Footer & Social',
    title_or: 'ଫୁଟର୍ ଓ ସୋସିଆଲ୍ ଲିଙ୍କ୍',
    is_enabled: 1,
    max_items: 18,
    sort_order: 90,
    config_json: JSON.stringify({
      tagline: 'Be Self-Reliant · Build a Better Tomorrow',
      contact_email: 'contact@csodisha.com',
      active_languages: ['en', 'or', 'hi'],
      socials: {
        instagram: 'https://www.instagram.com/csodisha.official/',
        facebook: 'https://www.facebook.com/profile.php?id=61596187936770',
        x: 'https://x.com/csodisha',
        telegram: 'https://t.me/csodisha',
        whatsapp: 'https://whatsapp.com/channel/0029Vb9aQYZ1Hspy0nfzRe0w',
        youtube: 'https://www.youtube.com/@CSOdisha'
      }
    })
  }
];

const DEFAULT_ITEMS = [
  // Hero Stat Tiles (4)
  { id: 'hl_hero_jobs', section_key: 'hero_command', title_en: 'Jobs', title_or: 'ଚାକିରି', subtitle_en: 'Verified Odisha & Central vacancies', badge_text: 'Live', icon: '💼', target_url: '/jobs/', sort_order: 10 },
  { id: 'hl_hero_tools', section_key: 'hero_command', title_en: '24 Tools', title_or: '୨୪ ଉପକରଣ', subtitle_en: '100% browser-side citizen utilities', badge_text: '24', icon: '🛠️', target_url: '/utilities/', sort_order: 20 },
  { id: 'hl_hero_schemes', section_key: 'hero_command', title_en: 'Schemes', title_or: 'ଯୋଜନା', subtitle_en: 'State welfare & scholarships', badge_text: '12+', icon: '🏛️', target_url: '/schemes/', sort_order: 30 },
  { id: 'hl_hero_districts', section_key: 'hero_command', title_en: '30 Districts', title_or: '୩୦ ଜିଲ୍ଲା', subtitle_en: 'District atlas & walk-ins', badge_text: '30', icon: '🗺️', target_url: '/utilities/odisha-atlas', sort_order: 40 },
  // On-Device Utilities (6)
  { id: 'hl_util_photo', section_key: 'on_device_utilities', title_en: 'Photo & Sign Resizer', title_or: 'ଫଟୋ ଓ ଦସ୍ତଖତ', subtitle_en: 'Exact KB & pixel presets for OPSC/OSSC', badge_text: 'Instant', icon: '🖼️', target_url: '/utilities/photo-resizer', sort_order: 10 },
  { id: 'hl_util_pdf', section_key: 'on_device_utilities', title_en: 'PDF Compress & Merge', title_or: 'ପିଡିଏଫ୍ କମ୍ପ୍ରେସ୍', subtitle_en: '100% browser-side PDF optimizer', badge_text: 'Private', icon: '📄', target_url: '/utilities/pdf-compressor', sort_order: 20 },
  { id: 'hl_util_age', section_key: 'on_device_utilities', title_en: 'Age-on-Cutoff Calculator', title_or: 'ବୟସ ଗଣନାକାରୀ', subtitle_en: 'Check eligibility for Odisha Govt exams', badge_text: 'OPSC/OSSC', icon: '🎂', target_url: '/utilities/age-calculator', sort_order: 30 },
  { id: 'hl_util_land', section_key: 'on_device_utilities', title_en: 'Odisha Land Converter', title_or: 'ଜମି ମାପ ରୂପାନ୍ତର', subtitle_en: 'Guntha, Decimal, Acre & Sq.ft', badge_text: 'Odisha', icon: '📐', target_url: '/utilities/odisha-land-converter', sort_order: 40 },
  { id: 'hl_util_salary', section_key: 'on_device_utilities', title_en: '7th Pay ORSP Salary', title_or: 'ଦରମା ଗଣନାକାରୀ', subtitle_en: 'Basic, DA, HRA & Net Pay calculator', badge_text: 'ORSP', icon: '💰', target_url: '/utilities/odisha-salary-calculator', sort_order: 50 },
  { id: 'hl_util_atlas', section_key: 'on_device_utilities', title_en: '30-District Atlas', title_or: 'ଜିଲ୍ଲା ମାନଚିତ୍ର', subtitle_en: '30 Districts, 314 Blocks & PIN codes', badge_text: 'Atlas', icon: '🗺️', target_url: '/utilities/odisha-atlas', sort_order: 60 },
  // Flagship Schemes (4 cards + 4 audience pills)
  { id: 'hl_sch_subhadra', section_key: 'flagship_schemes', title_en: 'Subhadra Yojana', title_or: 'ସୁଭଦ୍ରା ଯୋଜନା', subtitle_en: '₹10,000/year DBT assistance for eligible women', badge_text: 'Women', icon: '👩', target_url: '/schemes/?domain=women-welfare', sort_order: 10 },
  { id: 'hl_sch_cmkisan', section_key: 'flagship_schemes', title_en: 'CM-KISAN Odisha', title_or: 'ସିଏମ୍-କିଷାନ୍ ଓଡ଼ିଶା', subtitle_en: 'Direct financial support for farmers & landless households', badge_text: 'Farmers', icon: '🌾', target_url: '/schemes/?domain=agriculture-livelihoods', sort_order: 20 },
  { id: 'hl_sch_gjay', section_key: 'flagship_schemes', title_en: 'GJAY Health Assurance', title_or: 'ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ', subtitle_en: 'Cashless healthcare coverage across empanelled hospitals', badge_text: 'Health', icon: '🏥', target_url: '/schemes/?domain=health-housing-protection', sort_order: 30 },
  { id: 'hl_sch_ossp', section_key: 'flagship_schemes', title_en: 'Odisha State Scholarship', title_or: 'ରାଜ୍ୟ ବୃତ୍ତି ପୋର୍ଟାଲ୍', subtitle_en: 'Post-matric & merit scholarships (AY 2026–27)', badge_text: 'Students', icon: '🎓', target_url: '/schemes/scholarship-finder/', sort_order: 40 },
  { id: 'hl_aud_women', section_key: 'flagship_schemes', title_en: 'Women', title_or: 'ମହିଳା', subtitle_en: 'Audience Filter Pill', badge_text: 'Pill', icon: '👩', target_url: '/schemes/?domain=women-welfare', sort_order: 50 },
  { id: 'hl_aud_students', section_key: 'flagship_schemes', title_en: 'Students', title_or: 'ଛାତ୍ରଛାତ୍ରୀ', subtitle_en: 'Audience Filter Pill', badge_text: 'Pill', icon: '🎓', target_url: '/schemes/?domain=education-scholarships', sort_order: 60 },
  { id: 'hl_aud_farmers', section_key: 'flagship_schemes', title_en: 'Farmers', title_or: 'କୃଷକ', subtitle_en: 'Audience Filter Pill', badge_text: 'Pill', icon: '🌾', target_url: '/schemes/?domain=agriculture-livelihoods', sort_order: 70 },
  { id: 'hl_aud_seniors', section_key: 'flagship_schemes', title_en: 'Seniors', title_or: 'ବରିଷ୍ଠ ନାଗରିକ', subtitle_en: 'Audience Filter Pill', badge_text: 'Pill', icon: '🧓', target_url: '/schemes/?domain=health-housing-protection', sort_order: 80 },
  // Trust Rail (3)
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

  // Non-destructively insert any of the 11 zones & default items that are missing (INSERT OR IGNORE)
  const nowIso = new Date().toISOString();
  const stmts = DEFAULT_SECTIONS.map((s) =>
    db.prepare('INSERT OR IGNORE INTO homepage_live_sections (section_key, title_en, title_or, is_enabled, max_items, sort_order, config_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(s.section_key, s.title_en, s.title_or, s.is_enabled, s.max_items, s.sort_order, s.config_json, nowIso)
  );
  const itemCnt = await db.prepare('SELECT COUNT(*) AS n FROM homepage_live_items').first().catch(() => ({ n: 0 }));
  if (Number(itemCnt?.n || 0) < 15) {
    DEFAULT_ITEMS.forEach((it) => {
      stmts.push(
        db.prepare('INSERT OR IGNORE INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?)')
          .bind(it.id, it.section_key, it.title_en, it.title_or, it.subtitle_en, '', it.badge_text, it.icon, it.target_url, 'published', '', it.sort_order, '', nowIso)
      );
    });
  }
  await db.batch(stmts);
}

async function saveRevision(db, entityType, entityId, label, snapshotObj) {
  const revId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO homepage_revisions (id, entity_type, entity_id, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(revId, entityType, entityId, label, JSON.stringify(snapshotObj), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM homepage_revisions
    WHERE entity_type = ? AND entity_id = ? AND id NOT IN (
      SELECT id FROM homepage_revisions WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(entityType, entityId, entityType, entityId).run().catch(() => {});
}

export async function handlePublicHomepageLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, sections: [], items: [] }, 200, NO_STORE_HEADERS);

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
    env.DB.prepare('SELECT * FROM homepage_live_sections ORDER BY sort_order ASC').all(),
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
  }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

export async function handleAdminHomepageStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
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
      env.DB.prepare('SELECT * FROM homepage_revisions ORDER BY created_at DESC LIMIT 60').all()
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

    if (body.action === 'export_config') {
      const [s, i] = await Promise.all([
        env.DB.prepare('SELECT * FROM homepage_live_sections ORDER BY sort_order ASC').all(),
        env.DB.prepare("SELECT * FROM homepage_live_items WHERE deleted_at = '' ORDER BY sort_order ASC").all()
      ]);
      return json({ ok: true, exportedAt: nowIso, version: 'v516', sections: s.results || [], items: i.results || [] });
    }

    if (body.action === 'import_config' && Array.isArray(body.sections)) {
      const curS = await env.DB.prepare('SELECT * FROM homepage_live_sections').all();
      await saveRevision(env.DB, 'global', 'all', 'Pre-Import Snapshot', { sections: curS.results || [] });
      for (const s of body.sections) {
        if (!s || !s.section_key) continue;
        await env.DB.prepare(`
          INSERT INTO homepage_live_sections (section_key, title_en, title_or, is_enabled, max_items, sort_order, config_json, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(section_key) DO UPDATE SET
            title_en=excluded.title_en, title_or=excluded.title_or, is_enabled=excluded.is_enabled,
            max_items=excluded.max_items, sort_order=excluded.sort_order, config_json=excluded.config_json, updated_at=excluded.updated_at
        `).bind(s.section_key, s.title_en || '', s.title_or || '', Number(s.is_enabled) === 0 ? 0 : 1, Number(s.max_items || 6), Number(s.sort_order || 0), typeof s.config_json === 'string' ? s.config_json : JSON.stringify(s.config_json || {}), nowIso).run();
      }
      if (Array.isArray(body.items)) {
        for (const it of body.items) {
          if (!it || !it.id || !it.section_key) continue;
          await env.DB.prepare(`
            INSERT INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
            ON CONFLICT(id) DO UPDATE SET
              section_key=excluded.section_key, title_en=excluded.title_en, title_or=excluded.title_or,
              subtitle_en=excluded.subtitle_en, subtitle_or=excluded.subtitle_or, badge_text=excluded.badge_text,
              icon=excluded.icon, target_url=excluded.target_url, status=excluded.status, is_enabled=excluded.is_enabled,
              is_pinned=excluded.is_pinned, expire_at=excluded.expire_at, sort_order=excluded.sort_order, deleted_at='', updated_at=excluded.updated_at
          `).bind(it.id, it.section_key, it.title_en || '', it.title_or || '', it.subtitle_en || '', it.subtitle_or || '', it.badge_text || '', it.icon || '', it.target_url || '/', it.status === 'draft' ? 'draft' : 'published', Number(it.is_enabled) === 0 ? 0 : 1, Number(it.is_pinned) === 1 ? 1 : 0, it.expire_at || '', Number(it.sort_order || 50), nowIso).run();
        }
      }
      return json({ ok: true, importedSections: body.sections.length });
    }

    if (body.action === 'reset_zone' && body.section_key) {
      const def = DEFAULT_SECTIONS.find((s) => s.section_key === body.section_key);
      if (!def) return json({ ok: false, error: 'Unknown zone' }, 404);
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_sections WHERE section_key = ?').bind(body.section_key).first();
      if (cur) await saveRevision(env.DB, 'section', cur.section_key, `Pre-Reset ${cur.title_en}`, cur);
      await env.DB.prepare('UPDATE homepage_live_sections SET title_en=?, title_or=?, is_enabled=?, max_items=?, sort_order=?, config_json=?, updated_at=? WHERE section_key=?')
        .bind(def.title_en, def.title_or, def.is_enabled, def.max_items, def.sort_order, def.config_json, nowIso, def.section_key).run();
      return json({ ok: true });
    }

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
      const cfgStr = typeof body.config_json === 'string' ? body.config_json : JSON.stringify(body.config_json || {});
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
        cfgStr,
        nowIso,
        body.section_key
      ).run();
      // Sync active_languages between header_nav and global_footer
      if (body.section_key === 'header_nav' || body.section_key === 'global_footer') {
        try {
          const parsed = JSON.parse(cfgStr);
          if (Array.isArray(parsed.active_languages)) {
            const peerKey = body.section_key === 'header_nav' ? 'global_footer' : 'header_nav';
            const peer = await env.DB.prepare('SELECT config_json FROM homepage_live_sections WHERE section_key = ?').bind(peerKey).first();
            if (peer) {
              const pCfg = JSON.parse(peer.config_json || '{}');
              pCfg.active_languages = parsed.active_languages;
              await env.DB.prepare('UPDATE homepage_live_sections SET config_json = ?, updated_at = ? WHERE section_key = ?')
                .bind(JSON.stringify(pCfg), nowIso, peerKey).run();
            }
          }
        } catch {}
      }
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

/**
 * Common Sense Odisha — Schemes & Benefits Hub, Interactive Finders & SSR Reader Engine (v476)
 * Supports:
 *  - /schemes/ (unstacked hub)
 *  - /schemes/eligibility-checker/ & /schemes/scholarship-finder/ (dedicated finders)
 *  - /schemes/<slug> SSR Detail Reader (4-cell Key Facts, interactive Documents Checklist,
 *    Article + FAQPage JSON-LD, .ics deadline reminder, WhatsApp Share, Related Schemes)
 *  - /api/public/schemes-hub/list & /api/public/schemes-hub/finder-rules
 *  - /api/admin/schemes-hub/guides* & /api/admin/schemes-hub/catalog*
 * Strict CSP-compliant: zero inline style= or on*=, zero innerHTML.
 */
import { HttpError, json, readJson, validationError } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER } from './ssr-shell.js';
import { buildSchemeDetailJsonLdBlocks, serializeJsonLd } from './rich-results-jsonld.js';

export const RESERVED_SCHEME_SLUGS = [
  'eligibility-checker',
  'scholarship-finder',
  'women-welfare',
  'education-scholarships',
  'agriculture-livelihoods',
  'health-housing-protection',
  'skill-startup-msme',
  'citizen-services',
  'central-govt'
];

export const SCHEME_DOMAINS = {
  'women-welfare': { en: 'Women, Child & Social Welfare', or: 'ମହିଳା, ଶିଶୁ ଓ ସାମାଜିକ କଲ୍ୟାଣ', icon: '👩' },
  'education-scholarships': { en: 'Education & Scholarships', or: 'ଶିକ୍ଷା ଓ ଛାତ୍ରବୃତ୍ତି', icon: '🎓' },
  'agriculture-livelihoods': { en: 'Agriculture & Farmers', or: 'କୃଷି ଓ କୃଷକ', icon: '🌾' },
  'health-housing-protection': { en: 'Health, Housing & Protection', or: 'ସ୍ୱାସ୍ଥ୍ୟ, ଗୃହ ଓ ସୁରକ୍ଷା', icon: '🏥' },
  'skill-startup-msme': { en: 'Skill, Startup & MSME', or: 'ଦକ୍ଷତା, ଷ୍ଟାର୍ଟଅପ୍ ଓ MSME', icon: '🚀' },
  'citizen-services': { en: 'Citizen Services & e-District', or: 'ନାଗରିକ ସେବା ଓ ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ', icon: '🪪' },
  'central-govt': { en: 'Central & National Schemes', or: 'କେନ୍ଦ୍ର ଓ ଜାତୀୟ ଯୋଜନା', icon: '🇮🇳' }
};

export const BENEFICIARY_LABELS = {
  'all-citizens': { en: 'All Citizens', or: 'ସମସ୍ତ ନାଗରିକ' },
  students: { en: 'Students', or: 'ଛାତ୍ରଛାତ୍ରୀ' },
  women: { en: 'Women', or: 'ମହିଳା' },
  farmers: { en: 'Farmers', or: 'କୃଷକ' },
  'senior-pwbd': { en: 'Senior Citizens / PwBD', or: 'ବରିଷ୍ଠ ନାଗରିକ / ଦିବ୍ୟାଙ୍ଗ' },
  entrepreneurs: { en: 'Entrepreneurs', or: 'ଉଦ୍ୟୋଗୀ' }
};

export const GOVT_LEVEL_LABELS = {
  state: { en: 'Odisha State', or: 'ଓଡ଼ିଶା ରାଜ୍ୟ' },
  central: { en: 'Central Govt', or: 'କେନ୍ଦ୍ର ସରକାର' },
  joint: { en: 'State + Central', or: 'ରାଜ୍ୟ + କେନ୍ଦ୍ର' }
};

let schemaReady = null;
async function safeExec(db, sql) { try { await db.prepare(sql).run(); } catch {} }
async function safeFirst(db, sql, binds = []) { try { return await db.prepare(sql).bind(...binds).first(); } catch { return null; } }
async function safeAll(db, sql, binds = []) { try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch { return []; } }

export async function ensureSchemesHubSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const colSql of [
        `ALTER TABLE scheme_articles ADD COLUMN scheme_domain TEXT NOT NULL DEFAULT 'women-welfare'`,
        `ALTER TABLE scheme_articles ADD COLUMN govt_level TEXT NOT NULL DEFAULT 'state'`,
        `ALTER TABLE scheme_articles ADD COLUMN beneficiary_group TEXT NOT NULL DEFAULT 'all-citizens'`,
        `ALTER TABLE scheme_articles ADD COLUMN benefit_summary_en TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE scheme_articles ADD COLUMN benefit_summary_or TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE scheme_articles ADD COLUMN income_ceiling_en TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE scheme_articles ADD COLUMN income_ceiling_or TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE scheme_articles ADD COLUMN application_window_en TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE scheme_articles ADD COLUMN application_window_or TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE scheme_articles ADD COLUMN docs_checklist_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE scheme_articles ADD COLUMN faqs_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE scheme_articles ADD COLUMN corrigendum_json TEXT NOT NULL DEFAULT '{}'`,
        `ALTER TABLE scheme_articles ADD COLUMN deleted_at TEXT DEFAULT NULL`
      ]) {
        await safeExec(db, colSql);
      }
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_scheme_articles_v476_domain ON scheme_articles (scheme_domain, govt_level, is_published, deleted_at)`);
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_scheme_articles_v476_beneficiary ON scheme_articles (beneficiary_group, is_published, deleted_at)`);
      await safeExec(db, `CREATE TABLE IF NOT EXISTS scheme_finder_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        finder_type TEXT NOT NULL DEFAULT 'eligibility',
        rule_code TEXT NOT NULL UNIQUE,
        scheme_slug TEXT DEFAULT '',
        domain_key TEXT NOT NULL DEFAULT 'women-welfare',
        govt_level TEXT NOT NULL DEFAULT 'state',
        beneficiary_group TEXT NOT NULL DEFAULT 'all-citizens',
        social_categories TEXT NOT NULL DEFAULT 'all',
        course_levels TEXT NOT NULL DEFAULT 'all',
        max_income_inr INTEGER DEFAULT NULL,
        min_age INTEGER DEFAULT NULL,
        max_age INTEGER DEFAULT NULL,
        title_en TEXT NOT NULL,
        title_or TEXT DEFAULT '',
        benefit_en TEXT DEFAULT '',
        benefit_or TEXT DEFAULT '',
        eligibility_en TEXT DEFAULT '',
        eligibility_or TEXT DEFAULT '',
        deadline_iso TEXT DEFAULT '',
        window_label_en TEXT DEFAULT '',
        window_label_or TEXT DEFAULT '',
        official_url TEXT DEFAULT '',
        stackable_note TEXT DEFAULT '',
        academic_year TEXT DEFAULT 'AY 2026-27',
        sort_order INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'published',
        deleted_at TEXT DEFAULT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`);
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_sfr_type_status ON scheme_finder_rules (finder_type, status, deleted_at, sort_order)`);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

function slugify(raw, fallback = 'scheme-guide') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 88);
  return s || fallback;
}

export function sanitizeSchemeSlug(raw, fallback = 'scheme-guide') {
  const s = slugify(raw, fallback);
  if (RESERVED_SCHEME_SLUGS.includes(s) || ['admin', 'api', 'index-html', 'new', 'assets'].includes(s)) {
    return `${s}-scheme-guide`;
  }
  return s;
}

function safePortalUrl(raw) {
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

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function parseJsonArr(raw) {
  if (Array.isArray(raw)) return raw;
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

function parseJsonObj(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  try { const v = JSON.parse(raw || '{}'); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; } catch { return {}; }
}

function normalizeSchemeRow(r) {
  if (!r) return null;
  const domain = SCHEME_DOMAINS[r.scheme_domain] ? r.scheme_domain : inferDomainFromRow(r);
  const govtLevel = ['state', 'central', 'joint'].includes(String(r.govt_level || '').toLowerCase())
    ? String(r.govt_level).toLowerCase()
    : (/nsp|central/i.test(`${r.slug || ''} ${r.gov_badge || ''}`) ? 'central' : 'state');
  const ben = BENEFICIARY_LABELS[r.beneficiary_group] ? r.beneficiary_group : inferBeneficiaryFromRow(r);
  const benefitEn = String(r.benefit_summary_en || r.benefit_amount_summary || '').trim() || 'Verified Govt. Welfare Benefit';
  const benefitOr = String(r.benefit_summary_or || '').trim();
  const incomeEn = String(r.income_ceiling_en || '').trim() ||
    (Number(r.max_annual_income) > 0 ? `Up to ₹${(Number(r.max_annual_income) / 100000).toFixed(2)} Lakh / year` : 'As per official scheme norms');
  const incomeOr = String(r.income_ceiling_or || '').trim();
  const windowEn = String(r.application_window_en || '').trim() ||
    (r.last_date ? `Apply by ${r.last_date}` : (Number(r.is_ongoing) ? 'Open Year-Round' : (r.application_mode || 'Online Portal')));
  const windowOr = String(r.application_window_or || '').trim();
  const docs = parseJsonArr(r.docs_checklist_json);
  const fallbackDocs = docs.length ? docs : parseJsonArr(r.required_documents_json);
  const faqs = parseJsonArr(r.faqs_json);
  const fallbackFaqs = faqs.length ? faqs : parseJsonArr(r.faq_items_json);
  const corrigendum = parseJsonObj(r.corrigendum_json);

  return {
    id: r.id,
    slug: r.slug,
    scheme_domain: domain,
    govt_level: govtLevel,
    beneficiary_group: ben,
    gov_badge: r.gov_badge || '',
    title_en: r.title_en || '',
    title_or: r.title_or || '',
    summary_en: r.summary_en || '',
    summary_or: r.summary_or || '',
    department_en: r.department_en || '',
    department_or: r.department_or || '',
    benefit_summary_en: benefitEn,
    benefit_summary_or: benefitOr,
    income_ceiling_en: incomeEn,
    income_ceiling_or: incomeOr,
    application_window_en: windowEn,
    application_window_or: windowOr,
    target_beneficiaries: r.target_beneficiaries || (BENEFICIARY_LABELS[ben] ? BENEFICIARY_LABELS[ben].en : 'Eligible Citizens'),
    official_apply_url: safePortalUrl(r.official_apply_url || r.official_portal_url || ''),
    official_portal_url: safePortalUrl(r.official_portal_url || r.official_apply_url || ''),
    last_date: r.last_date || '',
    is_ongoing: Number(r.is_ongoing || 0),
    is_featured: Number(r.is_featured || 0),
    is_published: Number(r.is_published || 0),
    docs_checklist: fallbackDocs,
    faqs: fallbackFaqs,
    corrigendum,
    article_body_en: r.article_body_en || '',
    article_body_or: r.article_body_or || '',
    application_steps: parseJsonArr(r.application_steps_json),
    eligibility_rules: parseJsonArr(r.eligibility_rules_json),
    benefits_breakdown: parseJsonArr(r.benefits_breakdown_json),
    helpline_number: r.helpline_number || '',
    guidelines_pdf_url: safePortalUrl(r.guidelines_pdf_url || ''),
    deleted_at: r.deleted_at || null,
    published_at: r.published_at || '',
    updated_at: r.updated_at || ''
  };
}

function inferDomainFromRow(r) {
  const s = `${r.slug || ''} ${r.title_en || ''} ${r.gov_badge || ''}`.toLowerCase();
  if (/scholarship|medhabruti|brutti|stipend|sikhya|education/.test(s)) return 'education-scholarships';
  if (/kisan|farmer|krushi|kalia/.test(s)) return 'agriculture-livelihoods';
  if (/arogya|health|ayushman|awas|gruha|surya/.test(s)) return 'health-housing-protection';
  if (/startup|msme|skill|vishwakarma|mkuy/.test(s)) return 'skill-startup-msme';
  if (/edistrict|citizen|ration|seba/.test(s)) return 'citizen-services';
  if (/central|nsp|national/.test(s)) return 'central-govt';
  return 'women-welfare';
}

function inferBeneficiaryFromRow(r) {
  const s = `${r.slug || ''} ${r.title_en || ''} ${r.target_beneficiaries || ''}`.toLowerCase();
  if (/scholarship|student|matric|brutti|stipend/.test(s)) return 'students';
  if (/subhadra|mamata|women|girl|mahila/.test(s)) return 'women';
  if (/kisan|farmer|krushi|agri/.test(s)) return 'farmers';
  if (/pension|mbpy|senior|widow|pwbd|divyang/.test(s)) return 'senior-pwbd';
  if (/startup|msme|entrepreneur|artisan/.test(s)) return 'entrepreneurs';
  return 'all-citizens';
}

async function saveSchemeRevision(db, id, snap, note, actorEmail) {
  if (!db || !id) return;
  const postId = `scheme_articles:${id}`;
  const verRow = await safeFirst(db, 'SELECT COALESCE(MAX(version_no), 0) AS max_v FROM content_revisions WHERE post_id = ?', [postId]);
  const nextVer = Number((verRow && verRow.max_v) || 0) + 1;
  await db.prepare(
    `INSERT INTO content_revisions (post_id, version_no, title, post_type, status, snapshot_json, edited_by, change_note)
     VALUES (?, ?, ?, 'scheme_article', ?, ?, ?, ?)`
  ).bind(
    postId, nextVer, String(snap.title_en || '').slice(0, 180),
    Number(snap.is_published) ? 'published' : 'draft',
    JSON.stringify(snap || {}), String(actorEmail || 'admin').slice(0, 120),
    String(note || 'Updated').slice(0, 200)
  ).run().catch(() => {});
  const safePid = postId.replace(/'/g, '');
  await safeExec(db, `DELETE FROM content_revisions WHERE post_id = '${safePid}' AND id NOT IN (SELECT id FROM content_revisions WHERE post_id = '${safePid}' ORDER BY id DESC LIMIT 5)`);
}

async function purgeSchemesCaches(request, slug = '', ctx = null) {
  const paths = [
    '/schemes/', '/schemes/eligibility-checker/', '/schemes/scholarship-finder/',
    '/api/public/schemes-hub/list', '/api/public/schemes-hub/finder-rules',
    '/api/public/schemes/list', '/api/public/schemes/bootstrap',
    '/api/public/search-index', '/sitemap.xml', '/sitemap-schemes.xml', '/'
  ];
  if (slug) paths.push(`/schemes/${encodeURIComponent(slug)}`);
  const task = invalidateAllPublicCaches(request, paths).catch(() => {});
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
  await task;
}

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================
export async function handlePublicSchemesHubListApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureSchemesHubSchema(env.DB);
  const url = new URL(request.url);
  const domain = String(url.searchParams.get('domain') || '').trim().toLowerCase();
  const beneficiary = String(url.searchParams.get('beneficiary') || '').trim().toLowerCase();
  const govtLevel = String(url.searchParams.get('govt_level') || '').trim().toLowerCase();
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

  const rows = await safeAll(
    env.DB,
    `SELECT * FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL ORDER BY is_featured DESC, updated_at DESC LIMIT 250`
  );
  const allNorm = rows.map(normalizeSchemeRow).filter(Boolean);

  const domainCounts = { all: allNorm.length };
  for (const key of Object.keys(SCHEME_DOMAINS)) domainCounts[key] = 0;
  for (const item of allNorm) {
    if (domainCounts[item.scheme_domain] !== undefined) domainCounts[item.scheme_domain] += 1;
    if (item.scheme_domain !== 'central-govt' && (item.govt_level === 'central' || item.govt_level === 'joint')) {
      domainCounts['central-govt'] += 1;
    }
  }

  const filtered = allNorm.filter((it) => {
    if (domain && domain !== 'all') {
      if (domain === 'central-govt') {
        if (it.scheme_domain !== 'central-govt' && it.govt_level !== 'central' && it.govt_level !== 'joint') return false;
      } else if (it.scheme_domain !== domain) {
        return false;
      }
    }
    if (beneficiary && beneficiary !== 'all' && beneficiary !== 'all-citizens') {
      if (it.beneficiary_group !== beneficiary && it.beneficiary_group !== 'all-citizens') return false;
    }
    if (govtLevel && govtLevel !== 'all' && it.govt_level !== govtLevel) return false;
    if (q) {
      const hay = `${it.title_en} ${it.title_or} ${it.summary_en} ${it.summary_or} ${it.benefit_summary_en} ${it.department_en} ${it.income_ceiling_en}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return json({
    ok: true,
    total_published: allNorm.length,
    count: filtered.length,
    domain_counts: domainCounts,
    items: filtered
  }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=120' });
}

export async function handlePublicSchemesFinderRulesApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureSchemesHubSchema(env.DB);
  const url = new URL(request.url);
  const finderType = String(url.searchParams.get('type') || '').trim().toLowerCase();
  const domain = String(url.searchParams.get('domain') || '').trim().toLowerCase();
  const beneficiary = String(url.searchParams.get('beneficiary') || '').trim().toLowerCase();
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

  let sql = `SELECT * FROM scheme_finder_rules WHERE status = 'published' AND deleted_at IS NULL`;
  const binds = [];
  if (finderType && ['eligibility', 'scholarship'].includes(finderType)) {
    sql += ` AND finder_type = ?`;
    binds.push(finderType);
  }
  if (domain && domain !== 'all') {
    sql += ` AND domain_key = ?`;
    binds.push(domain);
  }
  sql += ` ORDER BY sort_order ASC, id ASC LIMIT 300`;

  const [rules, pubGuides] = await Promise.all([
    safeAll(env.DB, sql, binds),
    safeAll(env.DB, `SELECT slug, title_en, title_or, official_apply_url, official_portal_url, scheme_domain, govt_level, beneficiary_group, benefit_summary_en, benefit_summary_or, income_ceiling_en, last_date FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL LIMIT 200`)
  ]);

  const guideBySlug = new Map();
  for (const g of pubGuides) guideBySlug.set(g.slug, g);

  const enriched = rules.map((r) => {
    const linked = r.scheme_slug ? guideBySlug.get(r.scheme_slug) : null;
    return {
      ...r,
      guide_url: linked ? `/schemes/${encodeURIComponent(linked.slug)}` : '',
      official_url: safePortalUrl(r.official_url || (linked && (linked.official_apply_url || linked.official_portal_url)) || '')
    };
  }).filter((r) => {
    if (beneficiary && beneficiary !== 'all' && beneficiary !== 'all-citizens') {
      if (r.beneficiary_group !== beneficiary && r.beneficiary_group !== 'all-citizens') return false;
    }
    if (q) {
      const hay = `${r.title_en} ${r.title_or} ${r.benefit_en} ${r.eligibility_en} ${r.window_label_en} ${r.stackable_note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return json({
    ok: true,
    count: enriched.length,
    rules: enriched,
    published_guides_count: pubGuides.length
  }, 200, { 'Cache-Control': 'public, max-age=60, s-maxage=300' });
}

// ============================================================================
// ADMIN ENDPOINTS — #6 Schemes & Benefits (2-Tab Workspace)
// ============================================================================
export async function handleAdminSchemesHubGuidesApi(request, env, ctx = null, subPath = '') {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureSchemesHubSchema(env.DB);

  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');
  const parts = cleanSub ? cleanSub.split('/') : [];

  if (!parts[0] && method === 'GET') {
    const showTrash = url.searchParams.get('trash') === '1';
    const domain = String(url.searchParams.get('domain') || '').trim().toLowerCase();
    const govtLevel = String(url.searchParams.get('govt_level') || '').trim().toLowerCase();
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    let sql = `SELECT * FROM scheme_articles WHERE ${showTrash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'}`;
    const binds = [];
    if (domain && SCHEME_DOMAINS[domain]) { sql += ` AND scheme_domain = ?`; binds.push(domain); }
    if (govtLevel && ['state', 'central', 'joint'].includes(govtLevel)) { sql += ` AND govt_level = ?`; binds.push(govtLevel); }
    sql += ` ORDER BY is_featured DESC, updated_at DESC LIMIT 300`;
    let items = (await safeAll(env.DB, sql, binds)).map(normalizeSchemeRow);
    if (q) {
      items = items.filter((it) => `${it.title_en} ${it.title_or} ${it.slug} ${it.benefit_summary_en}`.toLowerCase().includes(q));
    }
    return json({ ok: true, count: items.length, items });
  }

  if (!parts[0] && method === 'POST') {
    const body = await readJson(request, 80000);
    const titleEn = String(body.title_en || '').trim();
    if (!titleEn) throw validationError({ title_en: 'English scheme title is required.' });
    const rawSlug = String(body.slug || titleEn).trim().toLowerCase();
    if (RESERVED_SCHEME_SLUGS.includes(slugify(rawSlug, ''))) {
      throw validationError({ slug: `Slug "${rawSlug}" is reserved for a Schemes Hub route.` });
    }
    const slug = sanitizeSchemeSlug(body.slug || titleEn, `scheme-${Date.now().toString(36)}`);
    const id = `sch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const domain = SCHEME_DOMAINS[body.scheme_domain] ? body.scheme_domain : 'women-welfare';
    const govtLevel = ['state', 'central', 'joint'].includes(body.govt_level) ? body.govt_level : 'state';
    const beneficiary = BENEFICIARY_LABELS[body.beneficiary_group] ? body.beneficiary_group : 'all-citizens';
    const docsStr = typeof body.docs_checklist_json === 'string' ? body.docs_checklist_json : JSON.stringify(body.docs_checklist || []);
    const faqsStr = typeof body.faqs_json === 'string' ? body.faqs_json : JSON.stringify(body.faqs || []);
    const corrStr = typeof body.corrigendum_json === 'string' ? body.corrigendum_json : JSON.stringify(body.corrigendum || {});
    const officialUrl = safePortalUrl(body.official_apply_url || body.official_portal_url || '');
    const isPub = body.is_published === false || body.status === 'draft' ? 0 : 1;

    await env.DB.prepare(
      `INSERT INTO scheme_articles (
        id, slug, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or,
        benefit_amount_summary, target_beneficiaries, last_date, article_body_en, article_body_or,
        required_documents_json, faq_items_json, official_apply_url, official_portal_url,
        scheme_domain, govt_level, beneficiary_group, benefit_summary_en, benefit_summary_or,
        income_ceiling_en, income_ceiling_or, application_window_en, application_window_or,
        docs_checklist_json, faqs_json, corrigendum_json, is_featured, is_published, published_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    ).bind(
      id, slug,
      String(body.gov_badge || (GOVT_LEVEL_LABELS[govtLevel] ? GOVT_LEVEL_LABELS[govtLevel].en : 'Govt. of Odisha')).slice(0, 100),
      titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
      String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
      String(body.department_en || '').slice(0, 180), String(body.department_or || '').slice(0, 180),
      String(body.benefit_summary_en || '').slice(0, 240),
      String(body.target_beneficiaries || (BENEFICIARY_LABELS[beneficiary] ? BENEFICIARY_LABELS[beneficiary].en : '')).slice(0, 240),
      String(body.last_date || '').slice(0, 32),
      String(body.article_body_en || '').slice(0, 50000), String(body.article_body_or || '').slice(0, 50000),
      docsStr, faqsStr, officialUrl, officialUrl,
      domain, govtLevel, beneficiary,
      String(body.benefit_summary_en || '').slice(0, 240), String(body.benefit_summary_or || '').slice(0, 240),
      String(body.income_ceiling_en || '').slice(0, 240), String(body.income_ceiling_or || '').slice(0, 240),
      String(body.application_window_en || '').slice(0, 240), String(body.application_window_or || '').slice(0, 240),
      docsStr, faqsStr, corrStr,
      body.is_featured ? 1 : 0, isPub
    ).run();

    const item = normalizeSchemeRow(await safeFirst(env.DB, 'SELECT * FROM scheme_articles WHERE id = ?', [id]));
    await audit(env, request, actor, 'scheme_guide.create', 'scheme_articles', id, { slug, domain });
    await purgeSchemesCaches(request, slug, ctx);
    return json({ ok: true, item }, 201);
  }

  const id = decodeURIComponent(parts[0] || '');
  const subAction = parts[1] || '';

  if (id && subAction === 'revisions' && method === 'GET') {
    const rows = await safeAll(env.DB, 'SELECT id, version_no, title, status, snapshot_json, edited_by, change_note, created_at FROM content_revisions WHERE post_id = ? ORDER BY id DESC LIMIT 5', [`scheme_articles:${id}`]);
    return json({ ok: true, revisions: rows });
  }
  if (id && subAction === 'rollback' && method === 'POST') {
    const body = await readJson(request, 4000);
    const rev = await safeFirst(env.DB, 'SELECT * FROM content_revisions WHERE id = ? AND post_id = ?', [body.revision_id, `scheme_articles:${id}`]);
    if (!rev) throw new HttpError(404, 'NOT_FOUND', 'Revision not found');
    const s = JSON.parse(rev.snapshot_json || '{}');
    await env.DB.prepare(
      `UPDATE scheme_articles SET title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, article_body_en = ?, article_body_or = ?, scheme_domain = ?, govt_level = ?, beneficiary_group = ?, benefit_summary_en = ?, benefit_summary_or = ?, income_ceiling_en = ?, income_ceiling_or = ?, application_window_en = ?, application_window_or = ?, docs_checklist_json = ?, faqs_json = ?, corrigendum_json = ?, official_apply_url = ?, is_published = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(
      s.title_en || '', s.title_or || '', s.summary_en || '', s.summary_or || '',
      s.article_body_en || '', s.article_body_or || '',
      s.scheme_domain || 'women-welfare', s.govt_level || 'state', s.beneficiary_group || 'all-citizens',
      s.benefit_summary_en || '', s.benefit_summary_or || '',
      s.income_ceiling_en || '', s.income_ceiling_or || '',
      s.application_window_en || '', s.application_window_or || '',
      s.docs_checklist_json || '[]', s.faqs_json || '[]', s.corrigendum_json || '{}',
      s.official_apply_url || '', Number(s.is_published || 0), id
    ).run();
    await purgeSchemesCaches(request, s.slug || '', ctx);
    return json({ ok: true, restored: true });
  }
  if (id && subAction === 'restore' && method === 'POST') {
    await env.DB.prepare("UPDATE scheme_articles SET deleted_at = NULL, is_published = 0, updated_at = datetime('now') WHERE id = ?").bind(id).run();
    await purgeSchemesCaches(request, '', ctx);
    return json({ ok: true, restored: true });
  }
  if (id && !subAction && (method === 'PATCH' || method === 'PUT')) {
    const prev = await safeFirst(env.DB, 'SELECT * FROM scheme_articles WHERE id = ?', [id]);
    if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Scheme guide not found');
    await saveSchemeRevision(env.DB, id, prev, 'Auto-snapshot before edit', actor.email);
    const body = await readJson(request, 80000);
    const domain = SCHEME_DOMAINS[body.scheme_domain] ? body.scheme_domain : (prev.scheme_domain || 'women-welfare');
    const govtLevel = ['state', 'central', 'joint'].includes(body.govt_level) ? body.govt_level : (prev.govt_level || 'state');
    const beneficiary = BENEFICIARY_LABELS[body.beneficiary_group] ? body.beneficiary_group : (prev.beneficiary_group || 'all-citizens');
    const docsStr = body.docs_checklist_json !== undefined ? String(body.docs_checklist_json)
      : (Array.isArray(body.docs_checklist) ? JSON.stringify(body.docs_checklist) : (prev.docs_checklist_json || '[]'));
    const faqsStr = body.faqs_json !== undefined ? String(body.faqs_json)
      : (Array.isArray(body.faqs) ? JSON.stringify(body.faqs) : (prev.faqs_json || '[]'));
    const corrStr = body.corrigendum_json !== undefined ? String(body.corrigendum_json)
      : (body.corrigendum && typeof body.corrigendum === 'object' ? JSON.stringify(body.corrigendum) : (prev.corrigendum_json || '{}'));
    const officialUrl = body.official_apply_url !== undefined ? safePortalUrl(body.official_apply_url) : (prev.official_apply_url || '');
    const isPub = body.is_published !== undefined ? (body.is_published ? 1 : 0)
      : (body.status === 'published' ? 1 : (body.status === 'draft' ? 0 : prev.is_published));
    const benefitEn = body.benefit_summary_en !== undefined ? String(body.benefit_summary_en).slice(0, 240) : (prev.benefit_summary_en || prev.benefit_amount_summary || '');

    await env.DB.prepare(
      `UPDATE scheme_articles SET
        title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, department_en = ?, department_or = ?,
        article_body_en = ?, article_body_or = ?, scheme_domain = ?, govt_level = ?, beneficiary_group = ?,
        benefit_amount_summary = ?, benefit_summary_en = ?, benefit_summary_or = ?,
        income_ceiling_en = ?, income_ceiling_or = ?, application_window_en = ?, application_window_or = ?,
        target_beneficiaries = ?, last_date = ?, docs_checklist_json = ?, required_documents_json = ?,
        faqs_json = ?, faq_items_json = ?, corrigendum_json = ?, official_apply_url = ?, official_portal_url = ?,
        is_featured = ?, is_published = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).bind(
      String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 240),
      String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 260),
      String(body.summary_en !== undefined ? body.summary_en : prev.summary_en).slice(0, 1200),
      String(body.summary_or !== undefined ? body.summary_or : prev.summary_or).slice(0, 1200),
      String(body.department_en !== undefined ? body.department_en : prev.department_en).slice(0, 180),
      String(body.department_or !== undefined ? body.department_or : prev.department_or).slice(0, 180),
      String(body.article_body_en !== undefined ? body.article_body_en : prev.article_body_en).slice(0, 50000),
      String(body.article_body_or !== undefined ? body.article_body_or : prev.article_body_or).slice(0, 50000),
      domain, govtLevel, beneficiary,
      benefitEn, benefitEn,
      String(body.benefit_summary_or !== undefined ? body.benefit_summary_or : (prev.benefit_summary_or || '')).slice(0, 240),
      String(body.income_ceiling_en !== undefined ? body.income_ceiling_en : (prev.income_ceiling_en || '')).slice(0, 240),
      String(body.income_ceiling_or !== undefined ? body.income_ceiling_or : (prev.income_ceiling_or || '')).slice(0, 240),
      String(body.application_window_en !== undefined ? body.application_window_en : (prev.application_window_en || '')).slice(0, 240),
      String(body.application_window_or !== undefined ? body.application_window_or : (prev.application_window_or || '')).slice(0, 240),
      String(body.target_beneficiaries !== undefined ? body.target_beneficiaries : (prev.target_beneficiaries || '')).slice(0, 240),
      String(body.last_date !== undefined ? body.last_date : (prev.last_date || '')).slice(0, 32),
      docsStr, docsStr, faqsStr, faqsStr, corrStr, officialUrl, officialUrl,
      body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(prev.is_featured || 0),
      isPub, id
    ).run();

    const item = normalizeSchemeRow(await safeFirst(env.DB, 'SELECT * FROM scheme_articles WHERE id = ?', [id]));
    await audit(env, request, actor, 'scheme_guide.update', 'scheme_articles', id, { slug: prev.slug });
    await purgeSchemesCaches(request, prev.slug, ctx);
    return json({ ok: true, item });
  }
  if (id && !subAction && method === 'DELETE') {
    const prev = await safeFirst(env.DB, 'SELECT slug FROM scheme_articles WHERE id = ?', [id]);
    if (url.searchParams.get('purge') === '1') {
      await env.DB.prepare('DELETE FROM scheme_articles WHERE id = ?').bind(id).run();
    } else {
      await env.DB.prepare("UPDATE scheme_articles SET deleted_at = datetime('now'), is_published = 0, updated_at = datetime('now') WHERE id = ?").bind(id).run();
    }
    await purgeSchemesCaches(request, prev ? prev.slug : '', ctx);
    return json({ ok: true, deleted: true });
  }
  throw new HttpError(404, 'NOT_FOUND', `Unknown schemes guides route: ${cleanSub}`);
}

export async function handleAdminSchemesHubCatalogApi(request, env, ctx = null, subPath = '') {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureSchemesHubSchema(env.DB);

  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');
  const parts = cleanSub ? cleanSub.split('/') : [];

  if (!parts[0] && method === 'GET') {
    const showTrash = url.searchParams.get('trash') === '1';
    const finderType = String(url.searchParams.get('type') || '').trim().toLowerCase();
    const domain = String(url.searchParams.get('domain') || '').trim().toLowerCase();
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

    let sql = `SELECT * FROM scheme_finder_rules WHERE ${showTrash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'}`;
    const binds = [];
    if (finderType && ['eligibility', 'scholarship'].includes(finderType)) { sql += ` AND finder_type = ?`; binds.push(finderType); }
    if (domain && SCHEME_DOMAINS[domain]) { sql += ` AND domain_key = ?`; binds.push(domain); }
    sql += ` ORDER BY finder_type ASC, sort_order ASC, id ASC LIMIT 500`;
    let items = await safeAll(env.DB, sql, binds);
    if (q) {
      items = items.filter((r) => `${r.title_en} ${r.title_or} ${r.rule_code} ${r.benefit_en} ${r.eligibility_en} ${r.deadline_iso}`.toLowerCase().includes(q));
    }
    const dirCountRow = await safeFirst(env.DB, `SELECT COUNT(*) AS cnt FROM schemes_directory_items`);
    return json({ ok: true, count: items.length, directory_items_count: Number((dirCountRow && dirCountRow.cnt) || 0), items });
  }

  if (!parts[0] && method === 'POST') {
    const body = await readJson(request, 25000);
    const titleEn = String(body.title_en || '').trim();
    if (!titleEn) throw validationError({ title_en: 'Rule English title is required.' });
    const fType = body.finder_type === 'scholarship' ? 'scholarship' : 'eligibility';
    const code = slugify(body.rule_code || `${fType}-${titleEn}`, `${fType}-${Date.now().toString(36)}`);
    const domain = SCHEME_DOMAINS[body.domain_key] ? body.domain_key : (fType === 'scholarship' ? 'education-scholarships' : 'women-welfare');
    const govtLevel = ['state', 'central', 'joint'].includes(body.govt_level) ? body.govt_level : 'state';
    const beneficiary = BENEFICIARY_LABELS[body.beneficiary_group] ? body.beneficiary_group : (fType === 'scholarship' ? 'students' : 'all-citizens');

    const res = await env.DB.prepare(
      `INSERT INTO scheme_finder_rules (
        finder_type, rule_code, scheme_slug, domain_key, govt_level, beneficiary_group,
        social_categories, course_levels, max_income_inr, min_age, max_age,
        title_en, title_or, benefit_en, benefit_or, eligibility_en, eligibility_or,
        deadline_iso, window_label_en, window_label_or, official_url, stackable_note,
        academic_year, sort_order, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      fType, code, String(body.scheme_slug || '').trim().slice(0, 120),
      domain, govtLevel, beneficiary,
      String(body.social_categories || 'all').slice(0, 120),
      String(body.course_levels || 'all').slice(0, 120),
      body.max_income_inr ? Number(body.max_income_inr) : null,
      body.min_age ? Number(body.min_age) : null,
      body.max_age ? Number(body.max_age) : null,
      titleEn.slice(0, 220), String(body.title_or || '').slice(0, 240),
      String(body.benefit_en || '').slice(0, 260), String(body.benefit_or || '').slice(0, 260),
      String(body.eligibility_en || '').slice(0, 800), String(body.eligibility_or || '').slice(0, 800),
      String(body.deadline_iso || '').slice(0, 32),
      String(body.window_label_en || '').slice(0, 220), String(body.window_label_or || '').slice(0, 220),
      safePortalUrl(body.official_url || ''),
      String(body.stackable_note || '').slice(0, 240),
      String(body.academic_year || 'AY 2026-27').slice(0, 32),
      Number(body.sort_order || 0),
      body.status === 'draft' ? 'draft' : 'published'
    ).run();

    const item = await safeFirst(env.DB, 'SELECT * FROM scheme_finder_rules WHERE id = ?', [res.meta.last_row_id]);
    await audit(env, request, actor, 'scheme_finder_rule.create', 'scheme_finder_rules', String(item.id), { code });
    await purgeSchemesCaches(request, '', ctx);
    return json({ ok: true, item }, 201);
  }

  const id = parts[0];
  if (id && parts[1] === 'restore' && method === 'POST') {
    await env.DB.prepare("UPDATE scheme_finder_rules SET deleted_at = NULL, status = 'published', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    await purgeSchemesCaches(request, '', ctx);
    return json({ ok: true, restored: true });
  }
  if (id && (method === 'PATCH' || method === 'PUT')) {
    const prev = await safeFirst(env.DB, 'SELECT * FROM scheme_finder_rules WHERE id = ?', [id]);
    if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Finder rule not found');
    const body = await readJson(request, 25000);
    await env.DB.prepare(
      `UPDATE scheme_finder_rules SET
        finder_type = ?, scheme_slug = ?, domain_key = ?, govt_level = ?, beneficiary_group = ?,
        social_categories = ?, course_levels = ?, max_income_inr = ?, min_age = ?, max_age = ?,
        title_en = ?, title_or = ?, benefit_en = ?, benefit_or = ?, eligibility_en = ?, eligibility_or = ?,
        deadline_iso = ?, window_label_en = ?, window_label_or = ?, official_url = ?, stackable_note = ?,
        academic_year = ?, sort_order = ?, status = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).bind(
      body.finder_type === 'scholarship' ? 'scholarship' : (body.finder_type === 'eligibility' ? 'eligibility' : prev.finder_type),
      String(body.scheme_slug !== undefined ? body.scheme_slug : (prev.scheme_slug || '')).slice(0, 120),
      SCHEME_DOMAINS[body.domain_key] ? body.domain_key : prev.domain_key,
      ['state', 'central', 'joint'].includes(body.govt_level) ? body.govt_level : prev.govt_level,
      BENEFICIARY_LABELS[body.beneficiary_group] ? body.beneficiary_group : prev.beneficiary_group,
      String(body.social_categories !== undefined ? body.social_categories : prev.social_categories).slice(0, 120),
      String(body.course_levels !== undefined ? body.course_levels : prev.course_levels).slice(0, 120),
      body.max_income_inr !== undefined ? (body.max_income_inr ? Number(body.max_income_inr) : null) : prev.max_income_inr,
      body.min_age !== undefined ? (body.min_age ? Number(body.min_age) : null) : prev.min_age,
      body.max_age !== undefined ? (body.max_age ? Number(body.max_age) : null) : prev.max_age,
      String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 220),
      String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 240),
      String(body.benefit_en !== undefined ? body.benefit_en : prev.benefit_en).slice(0, 260),
      String(body.benefit_or !== undefined ? body.benefit_or : prev.benefit_or).slice(0, 260),
      String(body.eligibility_en !== undefined ? body.eligibility_en : prev.eligibility_en).slice(0, 800),
      String(body.eligibility_or !== undefined ? body.eligibility_or : prev.eligibility_or).slice(0, 800),
      String(body.deadline_iso !== undefined ? body.deadline_iso : prev.deadline_iso).slice(0, 32),
      String(body.window_label_en !== undefined ? body.window_label_en : prev.window_label_en).slice(0, 220),
      String(body.window_label_or !== undefined ? body.window_label_or : prev.window_label_or).slice(0, 220),
      body.official_url !== undefined ? safePortalUrl(body.official_url) : prev.official_url,
      String(body.stackable_note !== undefined ? body.stackable_note : prev.stackable_note).slice(0, 240),
      String(body.academic_year !== undefined ? body.academic_year : prev.academic_year).slice(0, 32),
      Number(body.sort_order !== undefined ? body.sort_order : prev.sort_order),
      ['published', 'draft'].includes(body.status) ? body.status : prev.status,
      id
    ).run();
    const item = await safeFirst(env.DB, 'SELECT * FROM scheme_finder_rules WHERE id = ?', [id]);
    await purgeSchemesCaches(request, '', ctx);
    return json({ ok: true, item });
  }
  if (id && method === 'DELETE') {
    if (url.searchParams.get('purge') === '1') {
      await env.DB.prepare('DELETE FROM scheme_finder_rules WHERE id = ?').bind(id).run();
    } else {
      await env.DB.prepare("UPDATE scheme_finder_rules SET deleted_at = datetime('now'), status = 'draft', updated_at = datetime('now') WHERE id = ?").bind(id).run();
    }
    await purgeSchemesCaches(request, '', ctx);
    return json({ ok: true, deleted: true });
  }
  throw new HttpError(404, 'NOT_FOUND', 'Unknown schemes catalog route');
}

// ============================================================================
// SSR DETAIL READER (/schemes/<slug>)
// ============================================================================
export async function renderSchemeDetailPage(request, env, slug) {
  if (!env || !env.DB || !slug || RESERVED_SCHEME_SLUGS.includes(slug.toLowerCase())) return null;
  await ensureSchemesHubSchema(env.DB);
  const rawRow = await safeFirst(
    env.DB,
    `SELECT * FROM scheme_articles WHERE slug = ? AND is_published = 1 AND deleted_at IS NULL LIMIT 1`,
    [slug]
  );
  if (!rawRow) return null;
  const item = normalizeSchemeRow(rawRow);
  const domainMeta = SCHEME_DOMAINS[item.scheme_domain] || SCHEME_DOMAINS['women-welfare'];
  const govtMeta = GOVT_LEVEL_LABELS[item.govt_level] || GOVT_LEVEL_LABELS.state;
  const benMeta = BENEFICIARY_LABELS[item.beneficiary_group] || BENEFICIARY_LABELS['all-citizens'];
  const canonical = `https://csodisha.com/schemes/${encodeURIComponent(item.slug)}`;

  const relatedRows = await safeAll(
    env.DB,
    `SELECT slug, title_en, title_or, scheme_domain, govt_level, benefit_summary_en, benefit_amount_summary, income_ceiling_en FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL AND slug != ? ORDER BY CASE WHEN scheme_domain = ? THEN 0 ELSE 1 END, updated_at DESC LIMIT 4`,
    [item.slug, item.scheme_domain]
  );

  // v548: Join companion scheme_studio_meta for DBT readiness, status-check URL, bilingual documents & exclusions
  const studioMeta = await safeFirst(
    env.DB,
    `SELECT * FROM scheme_studio_meta WHERE scheme_key = ? LIMIT 1`,
    [`guide:${rawRow.id}`]
  );
  const parseMetaArr = (raw, fb = []) => {
    try { const v = JSON.parse(raw || ''); return Array.isArray(v) ? v : fb; } catch { return fb; }
  };
  const statusCheckUrl = String((studioMeta && studioMeta.status_check_url) || '').trim();
  const helplineNum = String((studioMeta && studioMeta.helpline_number) || item.helpline_number || '').trim();
  const freshDeadline = String((studioMeta && studioMeta.fresh_deadline) || item.last_date || '').trim();
  const disbursementMode = String((studioMeta && studioMeta.disbursement_mode) || 'dbt_bank').trim();
  const prereqList = parseMetaArr(studioMeta && studioMeta.prerequisites_json, []);
  const touchpointsList = parseMetaArr(studioMeta && studioMeta.offline_touchpoints_json, []);
  const docsPairs = parseMetaArr(studioMeta && studioMeta.documents_en_or_json, []);
  const exclPairs = parseMetaArr(studioMeta && studioMeta.exclusions_en_or_json, []);

  const docsList = docsPairs.length
    ? docsPairs.map((d) => (d && d.en ? (d.or ? `${d.en} · ${d.or}` : d.en) : '')).filter(Boolean)
    : ((item.docs_checklist && item.docs_checklist.length)
      ? item.docs_checklist.map((d) => (typeof d === 'string' ? d : (d.label || d.name || d.title || ''))).filter(Boolean)
      : ['Aadhaar Card (e-KYC enabled)', 'Odisha Resident / Domicile Certificate', 'Annual Family Income Certificate', 'Aadhaar-Seeded DBT Bank Passbook', 'Ration Card (NFSA / SFSS) or Category Certificate']);

  const defaultPrereqs = [
    { key: 'target', label: `Matches Target Group (${item.target_beneficiaries || benMeta.en})`, or: benMeta.or },
    { key: 'npci_dbt', label: 'Aadhaar-Seeded & NPCI-Mapped DBT Bank Account active', or: 'ଆଧାର-ସିଡେଡ୍ NPCI DBT ବ୍ୟାଙ୍କ ଖାତା ସକ୍ରିୟ' },
    { key: 'aadhaar_ekyc', label: 'Aadhaar e-KYC & linked mobile number verified', or: 'ଆଧାର e-KYC ଓ ମୋବାଇଲ୍ ନମ୍ବର ଯାଞ୍ଚ ସମ୍ପୂର୍ଣ୍ଣ' }
  ];
  const prereqLabels = {
    aadhaar_ekyc: { en: 'Aadhaar e-KYC verified with active mobile OTP', or: 'ଆଧାର e-KYC ଓ ମୋବାଇଲ୍ OTP ଯାଞ୍ଚ' },
    npci_dbt: { en: 'NPCI-Mapped Aadhaar DBT Bank Account active', or: 'NPCI-ମ୍ୟାପ୍ଡ୍ DBT ବ୍ୟାଙ୍କ ଖାତା ସକ୍ରିୟ' },
    agristack_id: { en: 'AgriStack / Krushak Odisha Farmer ID registered', or: 'AgriStack / କୃଷକ ଓଡ଼ିଶା ID ପଞ୍ଜୀକୃତ' },
    nfsa_card: { en: 'NFSA / SFSS Ration Card or Odisha Domicile verified', or: 'NFSA / SFSS ରାସନ କାର୍ଡ କିମ୍ବା ବାସିନ୍ଦା ପ୍ରମାଣପତ୍ର' },
    income_cert: { en: 'Valid Odisha Annual Family Income Certificate', or: 'ବୈଧ ବାର୍ଷିକ ପାରିବାରିକ ଆୟ ପ୍ରମାଣପତ୍ର' },
    caste_cert: { en: 'Valid SC / ST / SEBC / PwBD Certificate (if applicable)', or: 'ବୈଧ ଜାତି / ଦିବ୍ୟାଙ୍ଗ ପ୍ରମାଣପତ୍ର (ଯଦି ପ୍ରଯୁଜ୍ୟ)' },
    student_otr: { en: 'Odisha State Scholarship / NSP OTR ID active', or: 'ଓଡ଼ିଶା ସ୍କଲାରସିପ୍ / NSP OTR ID ସକ୍ରିୟ' },
    mgnrega_card: { en: 'Active MGNREGA Job Card registered in Odisha', or: 'ଓଡ଼ିଶାରେ ସକ୍ରିୟ MGNREGA ଜବ୍ କାର୍ଡ ପଞ୍ଜୀକୃତ' }
  };
  const dbtChecks = prereqList.length
    ? [
        defaultPrereqs[0],
        ...prereqList.map((code) => ({
          key: String(code),
          label: (prereqLabels[code] && prereqLabels[code].en) || String(code).replace(/_/g, ' '),
          or: (prereqLabels[code] && prereqLabels[code].or) || ''
        }))
      ]
    : defaultPrereqs;

  const touchpointLabels = {
    mo_seva_kendra: 'Mo Seva Kendra',
    csc: 'Common Service Centre (CSC)',
    anganwadi: 'Anganwadi Centre',
    gp_office: 'Gram Panchayat / Block Office',
    tehsil: 'Tehsil / e-District Counter',
    bank_branch: 'Bank Branch (DBT Seeding Desk)',
    college_nodal: 'Institution / College Nodal Officer'
  };
  const resolvedTouchpoints = touchpointsList.length
    ? touchpointsList.map((t) => touchpointLabels[t] || String(t).replace(/_/g, ' '))
    : ['Mo Seva Kendra', 'Common Service Centre (CSC)', 'Bank Branch (DBT Seeding Desk)'];

  const corr = item.corrigendum || {};
  const corrDate = String(corr.updated_date || corr.date || '').trim();
  const corrNote = String(corr.note_en || corr.note || '').trim();

  const waText = `${item.title_en}\nBenefit: ${item.benefit_summary_en}\nCheck eligibility & documents: ${canonical}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(waText)}`;

  const faqEntries = item.faqs.filter((f) => f && (f.q || f.question) && (f.a || f.answer));
  // v548: Emit valid Article + GovernmentService + HowTo + FAQPage + BreadcrumbList JSON-LD
  const jsonLdBlocks = buildSchemeDetailJsonLdBlocks(item, studioMeta || {}, 'https://csodisha.com');
  const jsonLdScripts = jsonLdBlocks
    .map((b) => `<script type="application/ld+json">${serializeJsonLd(b)}</script>`)
    .join('\n  ');

  const docsHtml = docsList.map((docLabel, idx) => (
    `<li class="sr-doc-item"><label class="sr-doc-check"><input type="checkbox" class="sr-doc-cb" data-doc-idx="${idx}" data-doc-label="${escHtml(docLabel)}"><span>${escHtml(docLabel)}</span></label></li>`
  )).join('');

  const dbtChecklistHtml = dbtChecks.map((ck, idx) => (
    `<label class="sr-dbt-item"><input type="checkbox" class="sr-dbt-cb" data-dbt-key="${escHtml(ck.key)}" data-dbt-idx="${idx}"><span class="sr-dbt-copy"><strong>${escHtml(ck.label)}</strong>${ck.or ? `<small class="sr-dbt-or">${escHtml(ck.or)}</small>` : ''}</span></label>`
  )).join('');

  const effectiveDocsCompare = docsPairs.length
    ? docsPairs
    : docsList.map((d) => ({ en: d, or: '' }));
  const effectiveExclCompare = exclPairs.length
    ? exclPairs
    : [
        { en: 'Income-tax paying families or regular Group-A/B government employees (unless scheme explicitly exempts)', or: 'ଆୟକର ଦାତା କିମ୍ବା ନିୟମିତ ସରକାରୀ କର୍ମଚାରୀ (ଯଦି ଯୋଜନାରେ ଛାଡ଼ ନଥାଏ)' },
        { en: 'Applicants without Aadhaar-seeded NPCI DBT bank account or duplicate beneficiary claims', or: 'ଆଧାର-ସିଡେଡ୍ NPCI DBT ବ୍ୟାଙ୍କ ଖାତା ନଥିବା କିମ୍ବା ଦ୍ୱିତୀୟ ଆବେଦନକାରୀ' }
      ];
  const docsExclCompareHtml = `<section id="sec-docs-exclusions" class="sr-section sr-compare-box">
      <h2>Documents Required vs. Who Is Excluded (EN / ଓଡ଼ିଆ)</h2>
      <div class="sr-compare-grid">
        <div class="sr-compare-col sr-compare-col--docs">
          <h3>✓ Documents Required · ଆବଶ୍ୟକୀୟ କାଗଜପତ୍ର</h3>
          <ul class="sr-compare-list">${effectiveDocsCompare.map((d) => `<li><strong>${escHtml(d.en || '')}</strong>${d.or ? `<span class="sr-cmp-or">${escHtml(d.or)}</span>` : ''}</li>`).join('')}</ul>
        </div>
        <div class="sr-compare-col sr-compare-col--excl">
          <h3>✕ Who Is Excluded · କିଏ ଅଯୋଗ୍ୟ</h3>
          <ul class="sr-compare-list sr-excl-list">${effectiveExclCompare.map((x) => `<li><strong>${escHtml(x.en || '')}</strong>${x.or ? `<span class="sr-cmp-or">${escHtml(x.or)}</span>` : ''}</li>`).join('')}</ul>
        </div>
      </div>
    </section>`;

  const stepsHtml = item.application_steps.length
    ? `<section id="sec-steps" class="sr-section"><h2>How to Apply (Step-by-Step)</h2><ol class="sr-steps-list">${item.application_steps.map((st) => `<li>${escHtml(typeof st === 'string' ? st : (st.step || st.title || st.text || JSON.stringify(st)))}</li>`).join('')}</ol></section>`
    : '';

  const faqHtml = faqEntries.length
    ? `<section id="sec-faqs" class="sr-section"><h2>Frequently Asked Questions</h2>${faqEntries.map((f) => `<details class="sr-faq-item"><summary>${escHtml(f.q || f.question)}</summary><p>${escHtml(f.a || f.answer)}</p></details>`).join('')}</section>`
    : '';

  const relatedHtml = relatedRows.length
    ? `<section id="sec-related" class="sr-section"><h2>Related Schemes &amp; Welfare Guides</h2><div class="sr-related-grid">${relatedRows.map((r) => {
        const rd = SCHEME_DOMAINS[r.scheme_domain] || SCHEME_DOMAINS['women-welfare'];
        return `<a class="sr-related-card" href="/schemes/${encodeURIComponent(r.slug)}"><span class="sr-rel-tag">${escHtml(rd.icon)} ${escHtml(rd.en)}</span><strong>${escHtml(r.title_en)}</strong><span class="sr-rel-meta">${escHtml(r.benefit_summary_en || r.benefit_amount_summary || 'View Eligibility & Docs →')}</span></a>`;
      }).join('')}</div></section>`
    : '';

  const icsDate = freshDeadline || '2026-12-31';
  const icsBtnHtml = `<button type="button" class="jv-btn sr-ics-btn" id="csoSchemeIcsBtn" data-ics-title="${escHtml(item.title_en)}" data-ics-date="${escHtml(icsDate)}" data-ics-url="${escHtml(canonical)}" data-ics-desc="${escHtml(item.benefit_summary_en)}">📅 Add Scheme Deadline to Calendar (.ics)</button>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
  <meta name="theme-color" content="#14532d">
  <title>${escHtml(item.title_en)} | Schemes &amp; Benefits | Common Sense Odisha</title>
  <meta name="description" content="${escHtml(item.summary_en || item.benefit_summary_en)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escHtml(item.title_en)}">
  <meta property="og:description" content="${escHtml(item.summary_en || item.benefit_summary_en)}">
  <meta property="og:url" content="${canonical}">
  <link rel="icon" href="/assets/img/favicon-32x32.png?v=20261126v330" type="image/png" sizes="32x32">
  <link rel="icon" href="/favicon.ico?v=20261126v330" sizes="any">
  ${CSO_SHELL_HEAD_LINKS}
  <link rel="stylesheet" href="/assets/css/schemes-v476.css?v=20261201v557">
  <script src="/assets/js/ics-calendar-export.js?v=20261201v557" defer></script>
  <script src="/assets/js/scheme-reader-v476.js?v=20261201v557" defer></script>
  ${jsonLdScripts}
</head>
<body class="cso-portal-page" data-cso-portal="schemes" data-cso-scheme-slug="${escHtml(item.slug)}">
${CSO_SHELL_HEADER}
<main id="main-content" class="cso-v466-main">
  <article class="sr-reader-wrap" data-scheme-slug="${escHtml(item.slug)}">
    <nav class="sr-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a> <span aria-hidden="true">›</span>
      <a href="/schemes/">Schemes &amp; Benefits</a> <span aria-hidden="true">›</span>
      <a href="/schemes/?domain=${encodeURIComponent(item.scheme_domain)}">${escHtml(domainMeta.en)}</a>
    </nav>

    <header class="sr-masthead">
      <div class="sr-badges">
        <span class="jv-chip jv-chip--cat">${escHtml(domainMeta.icon)} ${escHtml(domainMeta.en)}</span>
        <span class="jv-chip sr-chip-govt">${escHtml(govtMeta.en)}</span>
        <span class="jv-chip">EN${item.title_or ? ' · ଓଡ଼ିଆ' : ''}</span>
        ${helplineNum ? `<span class="jv-chip">📞 Helpline: ${escHtml(helplineNum)}</span>` : ''}
        ${corrDate ? `<span class="jv-chip sr-chip-updated">Updated • ${escHtml(corrDate)}</span>` : ''}
      </div>
      <h1>${escHtml(item.title_en)}</h1>
      ${item.title_or ? `<p class="sr-title-or">${escHtml(item.title_or)}</p>` : ''}
      ${item.department_en ? `<p class="sr-dept">${escHtml(item.department_en)}</p>` : ''}
      <div class="sr-actions-bar">
        ${item.official_apply_url ? `<a class="jv-btn jv-btn--primary" href="${escHtml(item.official_apply_url)}" target="_blank" rel="noopener noreferrer">Apply Online (.gov.in) ↗</a>` : ''}
        ${statusCheckUrl ? `<a class="jv-btn" href="${escHtml(statusCheckUrl)}" target="_blank" rel="noopener noreferrer">Check Beneficiary / Payment Status ↗</a>` : ''}
        ${icsBtnHtml}
        <a class="jv-btn jv-btn--wa" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">🟢 WhatsApp Share</a>
        <a class="jv-btn" href="/schemes/eligibility-checker/">All Eligibility Finders →</a>
      </div>
    </header>

    <section id="sec-keyfacts" class="sr-top-box" aria-label="Scheme Key Facts">
      <div class="sr-key-facts">
        <div class="sr-kf-cell">
          <span class="sr-kf-k">Financial Benefit</span>
          <strong class="sr-kf-v">${escHtml(item.benefit_summary_en)}</strong>
          ${item.benefit_summary_or ? `<span class="sr-kf-or">${escHtml(item.benefit_summary_or)}</span>` : ''}
        </div>
        <div class="sr-kf-cell">
          <span class="sr-kf-k">Annual Income Ceiling</span>
          <strong class="sr-kf-v">${escHtml(item.income_ceiling_en)}</strong>
          ${item.income_ceiling_or ? `<span class="sr-kf-or">${escHtml(item.income_ceiling_or)}</span>` : ''}
        </div>
        <div class="sr-kf-cell">
          <span class="sr-kf-k">Target Beneficiary</span>
          <strong class="sr-kf-v">${escHtml(item.target_beneficiaries || benMeta.en)}</strong>
          <span class="sr-kf-or">${escHtml(benMeta.or)}</span>
        </div>
        <div class="sr-kf-cell">
          <span class="sr-kf-k">Application Window / Mode</span>
          <strong class="sr-kf-v">${escHtml(item.application_window_en)}</strong>
          ${corrDate ? `<span class="sr-kf-updated">Updated • ${escHtml(corrDate)}</span>` : (item.application_window_or ? `<span class="sr-kf-or">${escHtml(item.application_window_or)}</span>` : '')}
        </div>
      </div>
    </section>

    ${corrNote ? `<aside class="sr-corrigendum" role="note"><strong>Official Extension / Update${corrDate ? ` (${escHtml(corrDate)})` : ''}:</strong> ${escHtml(corrNote)}</aside>` : ''}

    <nav class="sr-jump-bar" aria-label="Jump to section">
      <a href="#sec-keyfacts">Key Facts</a>
      <a href="#sec-dbt-checker">Eligibility &amp; DBT Check</a>
      <a href="#sec-overview">Overview</a>
      <a href="#sec-docs-exclusions">Docs vs. Exclusions</a>
      <a href="#sec-docs">Documents Checklist</a>
      ${item.application_steps.length ? '<a href="#sec-steps">How to Apply</a>' : ''}
      ${faqEntries.length ? '<a href="#sec-faqs">FAQs</a>' : ''}
      <a href="#sec-related">Related</a>
    </nav>

    <section id="sec-dbt-checker" class="sr-section sr-dbt-card" aria-label="Citizen Eligibility and DBT Readiness Checker">
      <div class="sr-dbt-head">
        <div>
          <h2>Check My Eligibility &amp; DBT Readiness</h2>
          <p class="sr-dbt-sub">Verify your Odisha DBT &amp; e-KYC readiness before visiting the portal. Mode: <strong>${escHtml(disbursementMode.replace(/_/g, ' ').toUpperCase())}</strong></p>
        </div>
        <span id="csoSchemeDbtVerdict" class="sr-dbt-verdict" aria-live="polite">0 / ${dbtChecks.length} Checked</span>
      </div>
      <div id="cso-scheme-dbt-checker" class="sr-dbt-grid" data-scheme-slug="${escHtml(item.slug)}" data-total-checks="${dbtChecks.length}">${dbtChecklistHtml}</div>
      <div class="sr-dbt-touchpoints">
        <span class="sr-dbt-tp-label">Offline Support Touchpoints:</span>
        ${resolvedTouchpoints.map((tp) => `<span class="jv-chip">${escHtml(tp)}</span>`).join('')}
      </div>
    </section>

    <section id="sec-overview" class="sr-section">
      <h2>Overview &amp; Eligibility Summary</h2>
      ${item.summary_en ? `<p class="sr-lead">${escHtml(item.summary_en)}</p>` : ''}
      ${item.summary_or ? `<p class="sr-lead-or">${escHtml(item.summary_or)}</p>` : ''}
      ${item.article_body_en ? `<div class="sr-body-text">${escHtml(item.article_body_en)}</div>` : ''}
      ${item.article_body_or ? `<div class="sr-body-text sr-body-or">${escHtml(item.article_body_or)}</div>` : ''}
    </section>

    ${docsExclCompareHtml}

    <section id="sec-docs" class="sr-section sr-docs-box">
      <div class="sr-docs-head">
        <h2>Interactive Documents Checklist</h2>
        <span id="csoSchemeDocsProgress" class="jv-count-pill">0 / ${docsList.length} Ready</span>
      </div>
      <p class="sr-docs-hint">Tick off documents as you prepare your application. Saved locally on your device — never uploaded.</p>
      <ul id="cso-scheme-docs-checklist" class="sr-docs-list" data-scheme-slug="${escHtml(item.slug)}">${docsHtml}</ul>
    </section>

    ${stepsHtml}
    ${faqHtml}
    ${relatedHtml}
  </article>
</main>
${CSO_SHELL_FOOTER}
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60'
    }
  });
}

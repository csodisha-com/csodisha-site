/**
 * Admin Studio & Public Sync — Schemes & Benefits Studio API (v548)
 * Routes:
 *   GET/POST /api/admin/schemes          (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET/POST /api/admin/schemes-studio   (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/schemes-live    (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive companion tables — preserves 100% of Bucket A `scheme_articles` & `scheme_finder_rules`.
 */
import { requireAdmin } from './ai-providers.js';
import { ensureMediaFilesSchema } from './files.js';
import { ensureSchemesHubSchema, sanitizeSchemeSlug } from '../../_lib/schemes-hub-v476.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';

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

function todayIsoIst(offsetDays = 0) {
  const dt = new Date(Date.now() + offsetDays * 86400000);
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(dt);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch { /* fallback */ }
  return dt.toISOString().slice(0, 10);
}

async function purgeSchemesCaches(request, ctx, extraPaths = []) {
  try {
    const origin = new URL(request.url).origin;
    const paths = [
      '/',
      '/schemes/',
      '/schemes/eligibility-checker/',
      '/schemes/scholarship-finder/',
      '/api/public/schemes-live',
      '/api/public/schemes-hub/list',
      '/api/public/schemes-hub/finder-rules',
      ...extraPaths
    ];
    await invalidateAllPublicCaches(origin, ctx, paths);
  } catch { /* non-fatal */ }
}

function extractJsonObject(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

function inferOdishaSchemeDefaults(item = {}) {
  const title = String(item.title_en || '').trim();
  const lc = title.toLowerCase();
  const domain = String(item.welfare_domain || item.domain_key || 'women-welfare').toLowerCase();

  let applyUrl = 'https://odisha.gov.in/';
  let statusUrl = 'https://edistrict.odisha.gov.in/';
  let helpline = '14545';
  let prereqs = ['aadhaar_ekyc', 'npci_dbt', 'nfsa_card'];
  let touchpoints = ['mo_seva_kendra', 'csc', 'bank_branch'];
  let disbMode = 'dbt_bank';

  if (/subhadra/.test(lc)) {
    applyUrl = 'https://subhadra.odisha.gov.in/';
    statusUrl = 'https://subhadra.odisha.gov.in/';
    helpline = '14678';
    prereqs = ['aadhaar_ekyc', 'npci_dbt', 'nfsa_card'];
    touchpoints = ['mo_seva_kendra', 'csc', 'anganwadi', 'bank_branch'];
  } else if (/cm.?kisan|kalia|krushak/.test(lc) || domain === 'agriculture-livelihoods') {
    applyUrl = 'https://cmkisan.odisha.gov.in/';
    statusUrl = 'https://cmkisan.odisha.gov.in/';
    helpline = '155333';
    prereqs = ['aadhaar_ekyc', 'npci_dbt', 'agristack_id'];
    touchpoints = ['mo_seva_kendra', 'csc', 'gp_office', 'bank_branch'];
  } else if (/pm.?kisan/.test(lc)) {
    applyUrl = 'https://pmkisan.gov.in/';
    statusUrl = 'https://pmkisan.gov.in/BeneficiaryStatus_New.aspx';
    helpline = '155261';
    prereqs = ['aadhaar_ekyc', 'npci_dbt', 'agristack_id'];
    touchpoints = ['csc', 'gp_office', 'bank_branch'];
  } else if (/scholarship|medhabruti|post.?matric|pre.?matric|nirman\s*shramik|gopabandhu\s*sikhya/.test(lc) || domain === 'education-scholarships') {
    applyUrl = 'https://scholarship.odisha.gov.in/';
    statusUrl = 'https://scholarship.odisha.gov.in/';
    helpline = '155335';
    prereqs = ['aadhaar_ekyc', 'npci_dbt', 'income_cert', 'student_otr'];
    touchpoints = ['college_nodal', 'mo_seva_kendra', 'csc'];
  } else if (/nsp|national\s*scholarship/.test(lc)) {
    applyUrl = 'https://scholarships.gov.in/';
    statusUrl = 'https://scholarships.gov.in/';
    helpline = '0120-6619540';
    prereqs = ['aadhaar_ekyc', 'npci_dbt', 'income_cert', 'student_otr'];
    touchpoints = ['college_nodal', 'csc'];
  } else if (/gopabandhu\s*jan\s*arogya|bsky|ayushman|health|niramaya/.test(lc) || domain === 'health-housing-protection') {
    applyUrl = /ayushman/.test(lc) ? 'https://beneficiary.nha.gov.in/' : 'https://bsky.odisha.gov.in/';
    statusUrl = /ayushman/.test(lc) ? 'https://beneficiary.nha.gov.in/' : 'https://bsky.odisha.gov.in/';
    helpline = '104';
    disbMode = /housing|pmay|ghara|antyodaya/.test(lc) ? 'dbt_bank' : 'cashless_card';
    prereqs = ['aadhaar_ekyc', 'nfsa_card'];
    touchpoints = ['mo_seva_kendra', 'gp_office', 'csc'];
  } else if (/madhu\s*babu|pension|old\s*age|widow|divyang/.test(lc)) {
    applyUrl = 'https://ssepd.odisha.gov.in/';
    statusUrl = 'https://ssepd.odisha.gov.in/';
    helpline = '1800-345-7150';
    prereqs = ['aadhaar_ekyc', 'npci_dbt', 'income_cert'];
    touchpoints = ['gp_office', 'mo_seva_kendra', 'bank_branch'];
  } else if (/startup|msme|mudra|vishwakarma|skill|svanidhi/.test(lc) || domain === 'skill-startup-msme') {
    applyUrl = /vishwakarma/.test(lc) ? 'https://pmvishwakarma.gov.in/' : 'https://startupodisha.gov.in/';
    statusUrl = applyUrl;
    helpline = '1800-345-6770';
    disbMode = 'subsidy_loan';
    prereqs = ['aadhaar_ekyc', 'npci_dbt'];
    touchpoints = ['csc', 'mo_seva_kendra', 'bank_branch'];
  } else if (/e-?district|ration|nfsa|resident|income|caste/.test(lc) || domain === 'citizen-services') {
    applyUrl = 'https://edistrict.odisha.gov.in/';
    statusUrl = 'https://edistrict.odisha.gov.in/';
    helpline = '1800-345-6770';
    disbMode = 'service_certificate';
    prereqs = ['aadhaar_ekyc'];
    touchpoints = ['mo_seva_kendra', 'tehsil', 'csc'];
  }

  const defaultDocs = [
    { en: 'Aadhaar Card with active mobile number for e-KYC', or: 'e-KYC ପାଇଁ ସକ୍ରିୟ ମୋବାଇଲ୍ ନମ୍ବର ଥିବା ଆଧାର କାର୍ଡ' },
    { en: 'Odisha Resident / Domicile Certificate or NFSA/SFSS Ration Card', or: 'ଓଡ଼ିଶା ବାସିନ୍ଦା ପ୍ରମାଣପତ୍ର କିମ୍ବା NFSA/SFSS ରାସନ କାର୍ଡ' },
    { en: 'Aadhaar-Seeded & NPCI-Mapped Single-Holder Bank Passbook', or: 'ଆଧାର-ସିଡେଡ୍ ଓ NPCI-ମ୍ୟାପ୍ଡ୍ ବ୍ୟାଙ୍କ ପାସବୁକ୍' },
    { en: 'Valid Annual Family Income Certificate from Tehsil / e-District', or: 'ତହସିଲ୍ / ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟରୁ ବୈଧ ବାର୍ଷିକ ପାରିବାରିକ ଆୟ ପ୍ରମାଣପତ୍ର' }
  ];
  if (domain === 'education-scholarships') {
    defaultDocs.push({ en: 'Bonafide Student Certificate, Previous Marksheet & Caste Certificate (if applicable)', or: 'ଶିକ୍ଷାନୁଷ୍ଠାନ ବୋନାଫାଇଡ୍ ପ୍ରମାଣପତ୍ର, ମାର୍କସିଟ୍ ଓ ଜାତି ପ୍ରମାଣପତ୍ର' });
  } else if (domain === 'agriculture-livelihoods') {
    defaultDocs.push({ en: 'RoR / Land Patta or Krushak Odisha / AgriStack Farmer ID', or: 'ଜମି ପଟ୍ଟା (RoR) କିମ୍ବା କୃଷକ ଓଡ଼ିଶା / AgriStack ID' });
  }

  const defaultExclusions = [
    { en: 'Families paying Income Tax or holding regular Group-A/B Government employment', or: 'ଆୟକର ଦାତା କିମ୍ବା ନିୟମିତ ସରକାରୀ ଚାକିରି ଥିବା ପରିବାର' },
    { en: 'Applicants whose bank account is not Aadhaar-seeded / NPCI DBT enabled', or: 'ଆଧାର-ସିଡେଡ୍ NPCI DBT ବ୍ୟାଙ୍କ ଖାତା ନଥିବା ଆବେଦନକାରୀ' },
    { en: 'Duplicate claims or beneficiaries already availing an overlapping non-stackable benefit', or: 'ଦ୍ୱିତୀୟ ଆବେଦନ କିମ୍ବା ସମାନ ଅଣ-ଷ୍ଟାକେବଲ୍ ଯୋଜନାର ଲାଭାର୍ଥୀ' }
  ];

  return {
    official_apply_url: applyUrl,
    status_check_url: statusUrl,
    helpline_number: helpline,
    disbursement_mode: disbMode,
    prerequisites: prereqs,
    offline_touchpoints: touchpoints,
    documents_en_or: defaultDocs,
    exclusions_en_or: defaultExclusions
  };
}

const VERIFIED_GOV_RE = /^https?:\/\/([^/]+\.)?(gov\.in|nic\.in|org\.in|subhadra\.odisha\.gov\.in|scholarship\.odisha\.gov\.in|cmkisan\.odisha\.gov\.in|scholarships\.gov\.in|edistrict\.odisha\.gov\.in)(\/|$)/i;

const DEFAULT_PORTAL_CONFIG = {
  scholarship_academic_year: 'AY 2026–27',
  eligibility_finder_enabled: true,
  scholarship_finder_enabled: true,
  sync_homepage_flagship: true,
  show_urgent_deadline_ribbon: true,
  show_tool_crosslinks: true,
  audience_pills: [
    { key: 'women', label_en: 'Women', label_or: 'ମହିଳା', enabled: true },
    { key: 'students', label_en: 'Students', label_or: 'ଛାତ୍ରଛାତ୍ରୀ', enabled: true },
    { key: 'farmers', label_en: 'Farmers', label_or: 'କୃଷକ', enabled: true },
    { key: 'senior-pwbd', label_en: 'Seniors / PwBD', label_or: 'ବରିଷ୍ଠ / ଦିବ୍ୟାଙ୍ଗ', enabled: true },
    { key: 'workers', label_en: 'Workers / Artisans', label_or: 'ଶ୍ରମିକ / କାରିଗର', enabled: true },
    { key: 'all-citizens', label_en: 'All Citizens', label_or: 'ସମସ୍ତ ନାଗରିକ', enabled: true }
  ],
  welfare_domains: [
    { key: 'all', label_en: 'All Schemes & Benefits', label_or: 'ସମସ୍ତ ଯୋଜନା ଓ ସୁବିଧା', icon: '🏛️', href: '/schemes/', enabled: true, sort_order: 1 },
    { key: 'women-welfare', label_en: 'Women, Child & Social Welfare', label_or: 'ମହିଳା, ଶିଶୁ ଓ ସାମାଜିକ କଲ୍ୟାଣ', icon: '👩', href: '/schemes/?domain=women-welfare', enabled: true, sort_order: 2 },
    { key: 'education-scholarships', label_en: 'Education & Scholarships', label_or: 'ଶିକ୍ଷା ଓ ଛାତ୍ରବୃତ୍ତି', icon: '🎓', href: '/schemes/?domain=education-scholarships', enabled: true, sort_order: 3 },
    { key: 'agriculture-livelihoods', label_en: 'Agriculture & Farmers', label_or: 'କୃଷି ଓ କୃଷକ', icon: '🌾', href: '/schemes/?domain=agriculture-livelihoods', enabled: true, sort_order: 4 },
    { key: 'health-housing-protection', label_en: 'Health, Housing & Protection', label_or: 'ସ୍ୱାସ୍ଥ୍ୟ, ଗୃହ ଓ ସୁରକ୍ଷା', icon: '🏥', href: '/schemes/?domain=health-housing-protection', enabled: true, sort_order: 5 },
    { key: 'skill-startup-msme', label_en: 'Skill, Startup & MSME', label_or: 'ଦକ୍ଷତା, ଷ୍ଟାର୍ଟଅପ୍ ଓ MSME', icon: '🚀', href: '/schemes/?domain=skill-startup-msme', enabled: true, sort_order: 6 },
    { key: 'citizen-services', label_en: 'Citizen Services & e-District', label_or: 'ନାଗରିକ ସେବା ଓ ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ', icon: '🪪', href: '/schemes/?domain=citizen-services', enabled: true, sort_order: 7 },
    { key: 'central-govt', label_en: 'Central & National Schemes', label_or: 'କେନ୍ଦ୍ର ଓ ଜାତୀୟ ଯୋଜନା', icon: '🇮🇳', href: '/schemes/?domain=central-govt', enabled: true, sort_order: 8 }
  ]
};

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

async function ensureSchemesStudioSchema(db) {
  await ensureSchemesHubSchema(db);
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS scheme_studio_meta (
      scheme_key TEXT PRIMARY KEY,
      item_kind TEXT DEFAULT 'guide',
      welfare_domain TEXT DEFAULT 'women-welfare',
      govt_tier TEXT DEFAULT 'state',
      audience_tags_json TEXT DEFAULT '[]',
      benefit_headline TEXT DEFAULT '',
      disbursement_mode TEXT DEFAULT 'dbt_bank',
      academic_year TEXT DEFAULT 'AY 2026–27',
      window_status TEXT DEFAULT 'open',
      fresh_deadline TEXT DEFAULT '',
      renewal_deadline TEXT DEFAULT '',
      next_installment_label TEXT DEFAULT '',
      last_verified_at TEXT DEFAULT '',
      official_apply_url TEXT DEFAULT '',
      status_check_url TEXT DEFAULT '',
      guideline_pdf_url TEXT DEFAULT '',
      helpline_number TEXT DEFAULT '',
      offline_touchpoints_json TEXT DEFAULT '[]',
      prerequisites_json TEXT DEFAULT '[]',
      documents_en_or_json TEXT DEFAULT '[]',
      exclusions_en_or_json TEXT DEFAULT '[]',
      eligibility_rules_json TEXT DEFAULT '{}',
      is_flagship INTEGER DEFAULT 0,
      is_pinned INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      publish_at TEXT DEFAULT '',
      expire_at TEXT DEFAULT '',
      verified_gov INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS scheme_installment_logs (
      id TEXT PRIMARY KEY,
      scheme_key TEXT NOT NULL,
      cycle_label TEXT NOT NULL,
      release_date TEXT DEFAULT '',
      amount_note TEXT DEFAULT '',
      beneficiaries_note TEXT DEFAULT '',
      notice_pdf_url TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS scheme_revisions (
      id TEXT PRIMARY KEY,
      scheme_key TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS schemes_portal_config (
      config_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);
}

async function saveSchemeRevision(db, schemeKey, label, snapshot) {
  const revId = `srev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO scheme_revisions (id, scheme_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(revId, String(schemeKey), label, JSON.stringify(snapshot || {}), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM scheme_revisions
    WHERE scheme_key = ? AND id NOT IN (
      SELECT id FROM scheme_revisions WHERE scheme_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(schemeKey), String(schemeKey)).run().catch(() => {});
}

function computeSeoScore(item) {
  let pts = 0;
  if (String(item.title_en || '').trim().length >= 6) pts += 20;
  if (String(item.title_or || '').trim().length >= 3) pts += 15;
  if (String(item.summary_en || item.eligibility_en || '').trim().length >= 30) pts += 15;
  if (String(item.benefit_headline || item.benefit_summary_en || '').trim().length >= 6) pts += 15;
  if (String(item.official_apply_url || '').trim()) pts += 15;
  if ((item.documents_en_or && item.documents_en_or.length > 0) || (item.prerequisites && item.prerequisites.length > 0)) pts += 10;
  if (String(item.helpline_number || '').trim() || String(item.guideline_pdf_url || '').trim() || String(item.last_verified_at || '').trim()) pts += 10;
  return Math.min(100, pts);
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM schemes_portal_config WHERE config_key = 'portal_settings'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    audience_pills: Array.isArray(parsed.audience_pills) && parsed.audience_pills.length ? parsed.audience_pills : DEFAULT_PORTAL_CONFIG.audience_pills,
    welfare_domains: Array.isArray(parsed.welfare_domains) && parsed.welfare_domains.length ? parsed.welfare_domains : DEFAULT_PORTAL_CONFIG.welfare_domains
  };
}

async function loadTelemetryMap(db) {
  const map = new Map();
  const clickRows = await safeAll(db, "SELECT target_url, COUNT(*) AS n FROM homepage_click_events WHERE target_url LIKE '/schemes%' GROUP BY target_url");
  for (const r of clickRows) {
    const u = String(r.target_url || '');
    const cur = map.get(u) || { views: 0, applyClicks: 0, finderMatches: 0 };
    cur.applyClicks += Number(r.n || 0);
    map.set(u, cur);
  }
  const evRows = await safeAll(db, "SELECT path, COUNT(*) AS n FROM analytics_events WHERE path LIKE '/schemes%' GROUP BY path");
  for (const r of evRows) {
    const u = String(r.path || '');
    const cur = map.get(u) || { views: 0, applyClicks: 0, finderMatches: 0 };
    cur.views += Number(r.n || 0);
    map.set(u, cur);
  }
  return map;
}

function normalizeDocPairs(rawDocs, fallbackDocs) {
  const arr = Array.isArray(rawDocs) && rawDocs.length ? rawDocs : (Array.isArray(fallbackDocs) ? fallbackDocs : []);
  return arr.map((d) => {
    if (typeof d === 'string') return { en: d.trim(), or: '' };
    if (d && typeof d === 'object') return { en: String(d.en || d.name || d.label || d.title || '').trim(), or: String(d.or || d.name_or || d.label_or || '').trim() };
    return null;
  }).filter((x) => x && (x.en || x.or));
}

async function loadHydratedSchemes(db) {
  const [articleRows, ruleRows, metaRows, logRows, telemetryMap] = await Promise.all([
    safeAll(db, 'SELECT * FROM scheme_articles ORDER BY is_featured DESC, updated_at DESC LIMIT 300'),
    safeAll(db, 'SELECT * FROM scheme_finder_rules ORDER BY finder_type ASC, sort_order ASC, id ASC LIMIT 400'),
    safeAll(db, 'SELECT * FROM scheme_studio_meta'),
    safeAll(db, 'SELECT * FROM scheme_installment_logs ORDER BY created_at DESC LIMIT 200'),
    loadTelemetryMap(db)
  ]);

  const metaMap = new Map(metaRows.map((m) => [String(m.scheme_key), m]));
  const logsByKey = new Map();
  for (const l of logRows) {
    const list = logsByKey.get(l.scheme_key) || [];
    list.push(l);
    logsByKey.set(l.scheme_key, list);
  }

  const guides = [];
  const catalogRules = [];
  const trashedItems = [];

  for (const r of articleRows) {
    const schemeKey = `guide:${r.id}`;
    const m = metaMap.get(schemeKey) || {};
    const isTrashed = Boolean(r.deleted_at || m.deleted_at);
    const officialApply = m.official_apply_url || r.official_apply_url || r.official_portal_url || '';
    const guidelinePdf = m.guideline_pdf_url || r.guidelines_pdf_url || '';
    const statusCheck = m.status_check_url || '';
    const audienceTags = parseJson(m.audience_tags_json, []);
    if (!audienceTags.length && r.beneficiary_group) audienceTags.push(r.beneficiary_group);
    const fallbackDocs = parseJson(r.docs_checklist_json, []).length ? parseJson(r.docs_checklist_json, []) : parseJson(r.required_documents_json, []);
    const docsPairs = normalizeDocPairs(parseJson(m.documents_en_or_json, []), fallbackDocs);
    const exclPairs = normalizeDocPairs(parseJson(m.exclusions_en_or_json, []), []);
    const tel = telemetryMap.get(`/schemes/${r.slug}`) || { views: 0, applyClicks: 0, finderMatches: 0 };

    const item = {
      scheme_key: schemeKey,
      id: r.id,
      item_kind: 'guide',
      slug: r.slug || '',
      title_en: r.title_en || '',
      title_or: r.title_or || '',
      summary_en: r.summary_en || '',
      summary_or: r.summary_or || '',
      article_body_en: r.article_body_en || '',
      article_body_or: r.article_body_or || '',
      welfare_domain: m.welfare_domain || r.scheme_domain || 'women-welfare',
      scheme_domain: m.welfare_domain || r.scheme_domain || 'women-welfare',
      govt_tier: m.govt_tier || r.govt_level || 'state',
      govt_level: m.govt_tier || r.govt_level || 'state',
      beneficiary_group: audienceTags[0] || r.beneficiary_group || 'all-citizens',
      audience_tags: audienceTags,
      benefit_headline: m.benefit_headline || r.benefit_summary_en || r.benefit_amount_summary || '',
      benefit_summary_en: m.benefit_headline || r.benefit_summary_en || r.benefit_amount_summary || '',
      benefit_summary_or: r.benefit_summary_or || '',
      income_ceiling_en: r.income_ceiling_en || '',
      disbursement_mode: m.disbursement_mode || 'dbt_bank',
      academic_year: m.academic_year || 'AY 2026–27',
      window_status: m.window_status || (Number(r.is_ongoing) ? 'always_open' : 'open'),
      fresh_deadline: m.fresh_deadline || r.last_date || '',
      renewal_deadline: m.renewal_deadline || '',
      last_date: m.fresh_deadline || r.last_date || '',
      next_installment_label: m.next_installment_label || '',
      last_verified_at: m.last_verified_at || String(r.updated_at || '').slice(0, 10),
      official_apply_url: officialApply,
      official_portal_url: officialApply,
      status_check_url: statusCheck,
      guideline_pdf_url: guidelinePdf,
      helpline_number: m.helpline_number || r.helpline_number || '',
      offline_touchpoints: parseJson(m.offline_touchpoints_json, []),
      prerequisites: parseJson(m.prerequisites_json, []),
      documents_en_or: docsPairs,
      exclusions_en_or: exclPairs,
      eligibility_rules: parseJson(m.eligibility_rules_json, {}),
      installment_logs: logsByKey.get(schemeKey) || [],
      is_flagship: Number(m.is_flagship || r.is_featured || 0),
      is_featured: Number(m.is_flagship || r.is_featured || 0),
      is_pinned: Number(m.is_pinned || 0),
      is_published: Number(r.is_published || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : Number(r.is_published || 0),
      status: Number(r.is_published) === 1 ? 'published' : 'draft',
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialApply) || VERIFIED_GOV_RE.test(statusCheck) || VERIFIED_GOV_RE.test(guidelinePdf) ? 1 : 0)),
      views: Number(tel.views || 0),
      applyClicks: Number(tel.applyClicks || 0),
      finderMatches: Number(tel.finderMatches || 0),
      updated_at: m.updated_at || r.updated_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else guides.push(item);
  }

  const guideSlugsSet = new Set(guides.map((g) => String(g.slug || '').toLowerCase()).filter(Boolean));

  for (const r of ruleRows) {
    const schemeKey = `rule:${r.id}`;
    const m = metaMap.get(schemeKey) || {};
    const isTrashed = Boolean(r.deleted_at || m.deleted_at);
    const officialApply = m.official_apply_url || r.official_url || '';
    const statusCheck = m.status_check_url || '';
    const guidelinePdf = m.guideline_pdf_url || '';
    const rulesObj = {
      age_min: r.min_age != null ? Number(r.min_age) : null,
      age_max: r.max_age != null ? Number(r.max_age) : null,
      max_income_inr: r.max_income_inr != null ? Number(r.max_income_inr) : null,
      social_categories: String(r.social_categories || 'all').split(',').map((s) => s.trim()).filter(Boolean),
      course_levels: String(r.course_levels || 'all').split(',').map((s) => s.trim()).filter(Boolean),
      beneficiary_group: r.beneficiary_group || 'all-citizens',
      ...parseJson(m.eligibility_rules_json, {})
    };
    const derivedSlug = String(r.scheme_slug || sanitizeSchemeSlug(r.title_en || '', '')).toLowerCase();
    const item = {
      scheme_key: schemeKey,
      id: r.id,
      item_kind: 'catalog',
      finder_type: r.finder_type || 'eligibility',
      rule_code: r.rule_code || '',
      scheme_slug: r.scheme_slug || '',
      has_verified_guide: Boolean(derivedSlug && guideSlugsSet.has(derivedSlug)),
      welfare_domain: m.welfare_domain || r.domain_key || 'women-welfare',
      domain_key: m.welfare_domain || r.domain_key || 'women-welfare',
      govt_tier: m.govt_tier || r.govt_level || 'state',
      govt_level: m.govt_tier || r.govt_level || 'state',
      beneficiary_group: r.beneficiary_group || 'all-citizens',
      social_categories: r.social_categories || 'all',
      course_levels: r.course_levels || 'all',
      max_income_inr: r.max_income_inr != null ? Number(r.max_income_inr) : null,
      min_age: r.min_age != null ? Number(r.min_age) : null,
      max_age: r.max_age != null ? Number(r.max_age) : null,
      title_en: r.title_en || '',
      title_or: r.title_or || '',
      summary_en: r.eligibility_en || '',
      summary_or: r.eligibility_or || '',
      benefit_headline: m.benefit_headline || r.benefit_en || '',
      benefit_en: r.benefit_en || '',
      benefit_or: r.benefit_or || '',
      eligibility_en: r.eligibility_en || '',
      eligibility_or: r.eligibility_or || '',
      disbursement_mode: m.disbursement_mode || 'dbt_bank',
      fresh_deadline: m.fresh_deadline || r.deadline_iso || '',
      deadline_iso: m.fresh_deadline || r.deadline_iso || '',
      window_label_en: r.window_label_en || '',
      window_label_or: r.window_label_or || '',
      window_status: m.window_status || 'open',
      official_apply_url: officialApply,
      official_url: officialApply,
      status_check_url: statusCheck,
      guideline_pdf_url: guidelinePdf,
      helpline_number: m.helpline_number || '',
      offline_touchpoints: parseJson(m.offline_touchpoints_json, []),
      prerequisites: parseJson(m.prerequisites_json, []),
      documents_en_or: parseJson(m.documents_en_or_json, []),
      exclusions_en_or: parseJson(m.exclusions_en_or_json, []),
      stackable_note: r.stackable_note || '',
      academic_year: m.academic_year || r.academic_year || 'AY 2026–27',
      eligibility_rules: rulesObj,
      sort_order: Number(r.sort_order || 0),
      status: r.status || 'published',
      is_pinned: Number(m.is_pinned || 0),
      is_flagship: Number(m.is_flagship || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : (r.status === 'published' ? 1 : 0),
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialApply) || VERIFIED_GOV_RE.test(statusCheck) ? 1 : 0)),
      last_verified_at: m.last_verified_at || String(r.updated_at || '').slice(0, 10),
      views: 0,
      applyClicks: 0,
      finderMatches: 0,
      updated_at: m.updated_at || r.updated_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else catalogRules.push(item);
  }

  guides.sort((a, b) => (b.is_pinned - a.is_pinned) || (b.is_flagship - a.is_flagship) || String(b.updated_at).localeCompare(String(a.updated_at)));
  catalogRules.sort((a, b) => (b.is_pinned - a.is_pinned) || (a.sort_order - b.sort_order) || String(a.title_en).localeCompare(String(b.title_en)));
  return { guides, catalogRules, trashedItems, installmentLogs: logRows };
}

function buildPublicJsonLd(guides) {
  const nowIso = new Date().toISOString();
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
        { '@type': 'ListItem', position: 2, name: 'Schemes & Benefits', item: 'https://csodisha.com/schemes/' }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Odisha Government Welfare Schemes & Scholarships — Common Sense Odisha',
      numberOfItems: guides.length,
      itemListElement: guides.slice(0, 25).map((g, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: g.title_en,
        url: `https://csodisha.com/schemes/${encodeURIComponent(g.slug)}`
      }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Odisha Government Schemes, DBT Benefits & Scholarship Guides (AY 2026–27)',
      dateModified: nowIso,
      author: { '@type': 'Organization', name: 'CSOdisha Welfare Desk' },
      publisher: { '@type': 'Organization', name: 'Common Sense Odisha', url: 'https://csodisha.com/' },
      mainEntityOfPage: 'https://csodisha.com/schemes/'
    },
    {
      '@context': 'https://schema.org',
      '@type': 'GovernmentService',
      name: 'Odisha Welfare Schemes & Scholarship Eligibility Directory',
      serviceType: 'Welfare Information & Citizen Eligibility Assistance',
      areaServed: { '@type': 'State', name: 'Odisha' },
      provider: { '@type': 'Organization', name: 'Common Sense Odisha', url: 'https://csodisha.com/' }
    }
  ];
}

// ============================================================================
// PUBLIC LIVE SYNC ENDPOINT: GET /api/public/schemes-live
// ============================================================================
export async function handlePublicSchemesLiveApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);
  await ensureSchemesStudioSchema(env.DB);

  const url = new URL(request.url);
  const wantDraft = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantDraft) {
    try {
      const actor = await requireAdmin(request, env);
      isAdminPreview = Boolean(actor);
    } catch {
      isAdminPreview = false;
    }
  }

  const nowIso = new Date().toISOString();
  const [portalConfig, data] = await Promise.all([
    loadPortalConfig(env.DB),
    loadHydratedSchemes(env.DB)
  ]);

  const filterLive = (list) => list.filter((it) => {
    if (isAdminPreview) return true;
    if (it.status !== 'published' || Number(it.is_enabled) !== 1) return false;
    if (it.publish_at && it.publish_at > nowIso) return false;
    if (it.expire_at && it.expire_at < nowIso) return false;
    return true;
  });

  const liveGuides = filterLive(data.guides);
  const liveCatalog = filterLive(data.catalogRules);
  const flagshipSchemes = liveGuides.filter((g) => Number(g.is_flagship) === 1).slice(0, 8);

  return json(
    {
      ok: true,
      preview: isAdminPreview,
      portalConfig,
      guides: liveGuides,
      catalogRules: liveCatalog,
      flagshipSchemes: flagshipSchemes.length ? flagshipSchemes : liveGuides.slice(0, 6),
      jsonLd: buildPublicJsonLd(liveGuides),
      syncedAt: nowIso
    },
    200,
    isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS
  );
}

// ============================================================================
// ADMIN SCHEMES STUDIO API: GET & POST /api/admin/schemes & /api/admin/schemes-studio (v548)
// ============================================================================
export async function handleAdminSchemesStudioApi(request, env, ctx = null) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureSchemesStudioSchema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();
  const todayStr = todayIsoIst(0);
  const plus7Str = todayIsoIst(7);
  const minus60Str = todayIsoIst(-60);

  if (request.method === 'GET') {
    const schemeKey = String(url.searchParams.get('schemeKey') || '').trim();
    const [data, portalConfig, revisions] = await Promise.all([
      loadHydratedSchemes(env.DB),
      loadPortalConfig(env.DB),
      schemeKey
        ? safeAll(env.DB, 'SELECT id, scheme_key, label, created_at FROM scheme_revisions WHERE scheme_key = ? ORDER BY created_at DESC LIMIT 5', [schemeKey])
        : safeAll(env.DB, 'SELECT id, scheme_key, label, created_at FROM scheme_revisions ORDER BY created_at DESC LIMIT 25')
    ]);

    const allActive = [...data.guides, ...data.catalogRules];
    const closingSoon7d = allActive.filter((x) => x.fresh_deadline && x.fresh_deadline >= todayStr && x.fresh_deadline <= plus7Str && x.window_status !== 'closed');
    const needsVerification60d = allActive.filter((x) => !x.last_verified_at || x.last_verified_at.slice(0, 10) < minus60Str);
    const openScholarships = allActive.filter((x) => (x.welfare_domain === 'education-scholarships' || x.finder_type === 'scholarship') && x.window_status !== 'closed');
    const recentInstallments = data.installmentLogs.slice(0, 15);

    const activeWindows = allActive.filter((x) => x.status === 'published' && x.window_status !== 'closed').length;
    const scholarshipsCount = allActive.filter((x) => x.welfare_domain === 'education-scholarships' || x.finder_type === 'scholarship').length;
    const draftScheduled = allActive.filter((x) => x.status !== 'published' || Number(x.is_enabled) !== 1 || (x.publish_at && x.publish_at > nowIso)).length;
    const missingOdia = allActive.filter((x) => !String(x.title_or || '').trim()).length;
    const needsEnrichment = allActive.filter((x) => (
      !String(x.title_or || '').trim()
      || !String(x.official_apply_url || '').trim()
      || !String(x.benefit_headline || '').trim()
      || !String(x.helpline_number || '').trim()
      || !Array.isArray(x.documents_en_or) || !x.documents_en_or.length
      || !Array.isArray(x.exclusions_en_or) || !x.exclusions_en_or.length
    )).length;
    const totalEngagement = allActive.reduce((s, x) => s + Number(x.views || 0) + Number(x.applyClicks || 0) + Number(x.finderMatches || 0), 0);

    return json({
      ok: true,
      guides: data.guides,
      catalogRules: data.catalogRules,
      trashedItems: data.trashedItems,
      installmentLogs: data.installmentLogs,
      portalConfig,
      revisions,
      queues: {
        closingSoon7d,
        needsVerification60d,
        openScholarships,
        recentInstallments
      },
      kpis: {
        totalSchemes: data.guides.length + data.catalogRules.length,
        totalGuides: data.guides.length,
        totalCatalogRules: data.catalogRules.length,
        activeWindows,
        scholarshipsCount,
        draftScheduled,
        missingOdia,
        needsEnrichment,
        totalEngagement,
        trashCount: data.trashedItems.length
      },
      syncedAt: nowIso,
      todayIst: todayStr
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    // v548: Multipart PDF Guideline Extractor -> R2 + media_files + env.AI.toMarkdown + $0 AI structuring
    const ctype = String(request.headers.get('Content-Type') || '').toLowerCase();
    if (ctype.includes('multipart/form-data')) {
      try {
        const fd = await request.formData();
        const act = String(fd.get('action') || 'pdf_to_post');
        if (act !== 'pdf_to_post') return json({ ok: false, error: `Unsupported multipart action: ${act}` }, 400);
        const file = fd.get('file');
        if (!file || typeof file.arrayBuffer !== 'function') {
          return json({ ok: false, error: 'Please choose an official scheme guideline PDF file.' }, 400);
        }
        const origName = String(file.name || 'scheme-guideline.pdf');
        if (!origName.toLowerCase().endsWith('.pdf') && String(file.type || '').toLowerCase() !== 'application/pdf') {
          return json({ ok: false, error: 'Only PDF guideline files (.pdf) are supported.' }, 400);
        }
        const buf = await file.arrayBuffer();
        if (buf.byteLength > 15 * 1024 * 1024) {
          return json({ ok: false, error: 'PDF exceeds 15 MB limit.' }, 413);
        }
        const baseSlug = sanitizeSchemeSlug(origName.replace(/\.pdf$/i, ''), 'odisha-scheme');
        const r2Key = `schemes/${baseSlug}-${Date.now().toString(36)}.pdf`;
        let pdfUrl = '';
        const bucket = env.CSO_FILES || env.MEDIA;
        if (bucket && typeof bucket.put === 'function') {
          await bucket.put(r2Key, buf, {
            httpMetadata: {
              contentType: 'application/pdf',
              contentDisposition: `inline; filename="${baseSlug}.pdf"`,
              cacheControl: 'public, max-age=31536000, immutable'
            },
            customMetadata: {
              source: 'schemes_pdf_to_post',
              original_name: origName.slice(0, 200),
              folder: 'Schemes'
            }
          });
          pdfUrl = `/files/${r2Key}`;
          try {
            const schema = await ensureMediaFilesSchema(env.DB);
            const fileId = `mf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
            const uploadedBy = String(actor.email || actor.username || 'admin');
            if (schema.hasLegacyCols) {
              await env.DB.prepare(
                `INSERT INTO media_files (
                  id, slug, file_category, storage_provider, r2_key, public_url, original_filename,
                  title_en, mime_type, file_size_bytes, status, uploaded_by, created_at, updated_at,
                  file_key, original_name, folder, size_bytes
                ) VALUES (?, ?, 'pdf', 'r2_primary', ?, ?, ?, ?, 'application/pdf', ?, 'published', ?, ?, ?, ?, ?, 'Schemes', ?)`
              ).bind(
                fileId, fileId, r2Key, pdfUrl, origName.slice(0, 200),
                origName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').slice(0, 160),
                buf.byteLength, uploadedBy, nowIso, nowIso,
                r2Key, origName.slice(0, 200), buf.byteLength
              ).run();
            } else {
              await env.DB.prepare(
                `INSERT INTO media_files (id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at)
                 VALUES (?, ?, ?, 'Schemes', 'application/pdf', ?, ?, ?)`
              ).bind(fileId, r2Key, origName.slice(0, 200), buf.byteLength, uploadedBy, nowIso).run();
            }
          } catch { /* non-fatal media registry error */ }
        }

        let extractedText = '';
        if (env.AI && typeof env.AI.toMarkdown === 'function') {
          try {
            const mdRes = await env.AI.toMarkdown([{
              name: origName,
              blob: new Blob([buf], { type: 'application/pdf' })
            }]);
            const first = Array.isArray(mdRes) ? mdRes[0] : mdRes;
            extractedText = String(first?.data || first?.markdown || first?.text || '').slice(0, 12000);
          } catch { /* fallback below */ }
        }
        if (!extractedText) {
          try {
            const ascii = new TextDecoder('latin1').decode(buf);
            extractedText = (ascii.match(/[A-Za-z0-9][A-Za-z0-9 ,.:;/()\-₹%]{6,}/g) || []).join(' ').slice(0, 9000);
          } catch { /* fallback below */ }
        }

        let extracted = null;
        let provider = 'Local Rule Engine';
        try {
          const aiPrompt = `Parse this Government of Odisha / Central scheme guideline PDF into strict JSON ONLY (no prose, no markdown fences).
Filename: ${origName}
PDF Excerpt:
${extractedText || `(PDF uploaded: ${origName}; infer accurate Odisha official scheme metadata based on title)`}

Return JSON with exact keys:
{
  "title_en": "Official English Scheme Name",
  "title_or": "Accurate Odia (ଓଡ଼ିଆ) Scheme Name",
  "summary_en": "Concise 2-sentence English citizen summary",
  "summary_or": "Concise 2-sentence Odia (ଓଡ଼ିଆ) citizen summary",
  "benefit_headline": "Short financial benefit headline e.g. ₹10,000/year DBT (₹5,000 × 2 installments)",
  "welfare_domain": "one of: women-welfare, education-scholarships, agriculture-livelihoods, health-housing-protection, skill-startup-msme, citizen-services, central-govt",
  "govt_tier": "state or central or joint",
  "disbursement_mode": "dbt_bank or scholarship_ossp or cashless_card or subsidy_loan or service_certificate",
  "fresh_deadline": "YYYY-MM-DD or empty string",
  "official_apply_url": "official https://*.gov.in or https://*.odisha.gov.in URL",
  "status_check_url": "official beneficiary/payment status check URL",
  "helpline_number": "official toll-free helpline e.g. 14678 or 155333 or 104",
  "prerequisites": ["subset of: aadhaar_ekyc, npci_dbt, agristack_id, nfsa_card, income_cert, student_otr, mgnrega_card"],
  "offline_touchpoints": ["subset of: mo_seva_kendra, csc, anganwadi, gp_office, tehsil, bank_branch, college_nodal"],
  "documents_en_or": [{"en": "Document in English", "or": "ଓଡ଼ିଆରେ କାଗଜପତ୍ର"}],
  "exclusions_en_or": [{"en": "Exclusion in English", "or": "ଓଡ଼ିଆରେ ଅଯୋଗ୍ୟତା"}],
  "article_body_en": "Structured English citizen guide (eligibility, benefit, steps)",
  "article_body_or": "Structured Odia citizen guide"
}`;
          const aiRes = await invokeStudioAi(env, {
            task: 'parse_and_structure',
            systemPrompt: 'You are Common Sense Odisha Welfare Schemes Editor. Return strict valid JSON only with authentic Odisha .gov.in portals and Unicode NFC Odia.',
            userPrompt: aiPrompt,
            structuredJson: true,
            maxTokens: 1800,
            temperature: 0.2
          });
          const parsed = (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : extractJsonObject(aiRes?.text || '');
          if (parsed && parsed.title_en) {
            extracted = parsed;
            provider = aiRes?.providerLabel || aiRes?.provider || '$0 Free AI';
          }
        } catch { /* fallback below */ }

        const fallbackTitle = origName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
        const defs = inferOdishaSchemeDefaults({ title_en: extracted?.title_en || fallbackTitle, welfare_domain: extracted?.welfare_domain });
        const finalExtracted = {
          title_en: String(extracted?.title_en || fallbackTitle).slice(0, 220),
          title_or: String(extracted?.title_or || '').slice(0, 240),
          summary_en: String(extracted?.summary_en || `Official Odisha welfare guideline extracted from ${origName}. Verify eligibility, DBT prerequisites & documents below.`).slice(0, 1000),
          summary_or: String(extracted?.summary_or || '').slice(0, 1000),
          benefit_headline: String(extracted?.benefit_headline || 'Direct Benefit Transfer (DBT) / Govt Welfare Assistance').slice(0, 260),
          welfare_domain: String(extracted?.welfare_domain || 'women-welfare'),
          govt_tier: String(extracted?.govt_tier || 'state'),
          disbursement_mode: String(extracted?.disbursement_mode || defs.disbursement_mode),
          fresh_deadline: /^\d{4}-\d{2}-\d{2}$/.test(String(extracted?.fresh_deadline || '')) ? String(extracted.fresh_deadline) : '',
          official_apply_url: String(extracted?.official_apply_url || defs.official_apply_url),
          status_check_url: String(extracted?.status_check_url || defs.status_check_url),
          guideline_pdf_url: pdfUrl,
          helpline_number: String(extracted?.helpline_number || defs.helpline_number),
          prerequisites: Array.isArray(extracted?.prerequisites) && extracted.prerequisites.length ? extracted.prerequisites : defs.prerequisites,
          offline_touchpoints: Array.isArray(extracted?.offline_touchpoints) && extracted.offline_touchpoints.length ? extracted.offline_touchpoints : defs.offline_touchpoints,
          documents_en_or: Array.isArray(extracted?.documents_en_or) && extracted.documents_en_or.length ? extracted.documents_en_or : defs.documents_en_or,
          exclusions_en_or: Array.isArray(extracted?.exclusions_en_or) && extracted.exclusions_en_or.length ? extracted.exclusions_en_or : defs.exclusions_en_or,
          article_body_en: String(extracted?.article_body_en || '').slice(0, 20000),
          article_body_or: String(extracted?.article_body_or || '').slice(0, 20000)
        };
        return json({
          ok: true,
          guideline_pdf_url: pdfUrl,
          r2_key: r2Key,
          extracted: finalExtracted,
          provider,
          textLength: extractedText.length
        });
      } catch (err) {
        return json({ ok: false, error: err?.message || 'PDF extraction failed' }, 500);
      }
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    const action = String(body.action || '');

    if (action === 'save_scheme') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'English scheme title is required.' }, 400);
      const slug = sanitizeSchemeSlug(body.slug || titleEn, `scheme-${Date.now().toString(36)}`);
      const domain = String(body.welfare_domain || 'women-welfare').trim().toLowerCase();
      const tier = String(body.govt_tier || 'state').trim().toLowerCase();
      const audienceTags = Array.isArray(body.audience_tags) && body.audience_tags.length ? body.audience_tags : ['all-citizens'];
      const primaryBen = audienceTags[0] || 'all-citizens';
      const benefit = String(body.benefit_headline || '').trim();
      const officialApply = String(body.official_apply_url || '').trim();
      const statusCheck = String(body.status_check_url || '').trim();
      const guidelinePdf = String(body.guideline_pdf_url || '').trim();
      const verifiedGov = (VERIFIED_GOV_RE.test(officialApply) || VERIFIED_GOV_RE.test(statusCheck) || VERIFIED_GOV_RE.test(guidelinePdf)) ? 1 : 0;
      const isPub = body.status === 'draft' ? 0 : 1;
      const isFlagship = body.is_flagship ? 1 : 0;
      const isOngoing = body.window_status === 'always_open' ? 1 : 0;
      const docsArr = Array.isArray(body.documents_en_or) ? body.documents_en_or : [];
      const docsSimple = docsArr.map((d) => (d && d.en ? (d.or ? `${d.en} · ${d.or}` : d.en) : '')).filter(Boolean);

      let guideId = body.id ? String(body.id) : '';
      if (guideId) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM scheme_articles WHERE id = ?', [guideId]);
        if (prev) await saveSchemeRevision(env.DB, `guide:${guideId}`, 'Before scheme edit', prev);
        await env.DB.prepare(`
          UPDATE scheme_articles
          SET title_en=?, title_or=?, summary_en=?, summary_or=?, scheme_domain=?, govt_level=?, beneficiary_group=?, benefit_summary_en=?, benefit_amount_summary=?, official_apply_url=?, official_portal_url=?, guidelines_pdf_url=?, helpline_number=?, last_date=?, is_ongoing=?, is_featured=?, is_published=?, docs_checklist_json=?, article_body_en=?, article_body_or=?, updated_at=?
          WHERE id=?
        `).bind(
          titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          domain, tier, primaryBen, benefit.slice(0, 300), benefit.slice(0, 300),
          officialApply.slice(0, 500), officialApply.slice(0, 500), guidelinePdf.slice(0, 500),
          String(body.helpline_number || '').slice(0, 80), String(body.fresh_deadline || '').slice(0, 30),
          isOngoing, isFlagship, isPub, JSON.stringify(docsSimple),
          String(body.article_body_en || '').slice(0, 40000), String(body.article_body_or || '').slice(0, 40000),
          nowIso, guideId
        ).run();
      } else {
        guideId = `sch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        await env.DB.prepare(`
          INSERT INTO scheme_articles (id, slug, title_en, title_or, summary_en, summary_or, scheme_domain, govt_level, beneficiary_group, benefit_summary_en, benefit_amount_summary, official_apply_url, official_portal_url, guidelines_pdf_url, helpline_number, last_date, is_ongoing, is_featured, is_published, docs_checklist_json, article_body_en, article_body_or, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          guideId, slug, titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          domain, tier, primaryBen, benefit.slice(0, 300), benefit.slice(0, 300),
          officialApply.slice(0, 500), officialApply.slice(0, 500), guidelinePdf.slice(0, 500),
          String(body.helpline_number || '').slice(0, 80), String(body.fresh_deadline || '').slice(0, 30),
          isOngoing, isFlagship, isPub, JSON.stringify(docsSimple),
          String(body.article_body_en || '').slice(0, 40000), String(body.article_body_or || '').slice(0, 40000),
          nowIso, nowIso
        ).run();
      }

      const schemeKey = `guide:${guideId}`;
      await env.DB.prepare(`
        INSERT INTO scheme_studio_meta (
          scheme_key, item_kind, welfare_domain, govt_tier, audience_tags_json, benefit_headline,
          disbursement_mode, academic_year, window_status, fresh_deadline, renewal_deadline,
          next_installment_label, last_verified_at, official_apply_url, status_check_url,
          guideline_pdf_url, helpline_number, offline_touchpoints_json, prerequisites_json,
          documents_en_or_json, exclusions_en_or_json, eligibility_rules_json, is_flagship,
          is_pinned, is_enabled, publish_at, expire_at, verified_gov, deleted_at, updated_at
        ) VALUES (?, 'guide', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(scheme_key) DO UPDATE SET
          welfare_domain=excluded.welfare_domain, govt_tier=excluded.govt_tier, audience_tags_json=excluded.audience_tags_json,
          benefit_headline=excluded.benefit_headline, disbursement_mode=excluded.disbursement_mode, academic_year=excluded.academic_year,
          window_status=excluded.window_status, fresh_deadline=excluded.fresh_deadline, renewal_deadline=excluded.renewal_deadline,
          next_installment_label=excluded.next_installment_label, last_verified_at=excluded.last_verified_at,
          official_apply_url=excluded.official_apply_url, status_check_url=excluded.status_check_url,
          guideline_pdf_url=excluded.guideline_pdf_url, helpline_number=excluded.helpline_number,
          offline_touchpoints_json=excluded.offline_touchpoints_json, prerequisites_json=excluded.prerequisites_json,
          documents_en_or_json=excluded.documents_en_or_json, exclusions_en_or_json=excluded.exclusions_en_or_json,
          eligibility_rules_json=excluded.eligibility_rules_json, is_flagship=excluded.is_flagship,
          is_pinned=excluded.is_pinned, is_enabled=excluded.is_enabled, publish_at=excluded.publish_at,
          expire_at=excluded.expire_at, verified_gov=excluded.verified_gov, deleted_at='', updated_at=excluded.updated_at
      `).bind(
        schemeKey, domain, tier, JSON.stringify(audienceTags), benefit.slice(0, 300),
        String(body.disbursement_mode || 'dbt_bank'), String(body.academic_year || 'AY 2026–27'),
        String(body.window_status || 'open'), String(body.fresh_deadline || ''), String(body.renewal_deadline || ''),
        String(body.next_installment_label || ''), String(body.last_verified_at || todayStr),
        officialApply.slice(0, 500), statusCheck.slice(0, 500), guidelinePdf.slice(0, 500),
        String(body.helpline_number || '').slice(0, 80),
        JSON.stringify(Array.isArray(body.offline_touchpoints) ? body.offline_touchpoints : []),
        JSON.stringify(Array.isArray(body.prerequisites) ? body.prerequisites : []),
        JSON.stringify(docsArr),
        JSON.stringify(Array.isArray(body.exclusions_en_or) ? body.exclusions_en_or : []),
        JSON.stringify(body.eligibility_rules && typeof body.eligibility_rules === 'object' ? body.eligibility_rules : {}),
        isFlagship, body.is_pinned ? 1 : 0, isPub,
        String(body.publish_at || ''), String(body.expire_at || ''), verifiedGov, nowIso
      ).run();

      await purgeSchemesCaches(request, ctx, [`/schemes/${encodeURIComponent(slug)}`]);
      return json({ ok: true, scheme_key: schemeKey, id: guideId, slug });
    }

    if (action === 'save_directory_item') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Catalog entry English title is required.' }, 400);
      const finderType = body.finder_type === 'scholarship' ? 'scholarship' : 'eligibility';
      const domain = String(body.welfare_domain || body.domain_key || (finderType === 'scholarship' ? 'education-scholarships' : 'women-welfare'));
      const tier = String(body.govt_tier || body.govt_level || 'state');
      const status = body.status === 'draft' ? 'draft' : 'published';
      const officialApply = String(body.official_apply_url || body.official_url || '').trim();
      const verifiedGov = VERIFIED_GOV_RE.test(officialApply) ? 1 : 0;
      const rules = body.eligibility_rules && typeof body.eligibility_rules === 'object' ? body.eligibility_rules : {};
      const socialCats = Array.isArray(rules.social_categories) ? rules.social_categories.join(',') : String(body.social_categories || 'all');
      const courseLvls = Array.isArray(rules.course_levels) ? rules.course_levels.join(',') : String(body.course_levels || 'all');
      const maxInc = rules.max_income_inr != null && rules.max_income_inr !== '' ? Number(rules.max_income_inr) : null;
      const minAge = rules.age_min != null && rules.age_min !== '' ? Number(rules.age_min) : null;
      const maxAge = rules.age_max != null && rules.age_max !== '' ? Number(rules.age_max) : null;

      let ruleId = body.id ? Number(body.id) : 0;
      if (ruleId) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM scheme_finder_rules WHERE id = ?', [ruleId]);
        if (prev) await saveSchemeRevision(env.DB, `rule:${ruleId}`, 'Before catalog rule edit', prev);
        await env.DB.prepare(`
          UPDATE scheme_finder_rules
          SET finder_type=?, scheme_slug=?, domain_key=?, govt_level=?, beneficiary_group=?, social_categories=?, course_levels=?, max_income_inr=?, min_age=?, max_age=?, title_en=?, title_or=?, benefit_en=?, benefit_or=?, eligibility_en=?, eligibility_or=?, deadline_iso=?, window_label_en=?, official_url=?, academic_year=?, status=?, updated_at=?
          WHERE id=?
        `).bind(
          finderType, String(body.scheme_slug || ''), domain, tier, String(body.beneficiary_group || 'all-citizens'),
          socialCats || 'all', courseLvls || 'all', maxInc, minAge, maxAge,
          titleEn.slice(0, 220), String(body.title_or || '').slice(0, 240),
          String(body.benefit_headline || body.benefit_en || '').slice(0, 300), String(body.benefit_or || '').slice(0, 300),
          String(body.eligibility_en || '').slice(0, 600), String(body.eligibility_or || '').slice(0, 600),
          String(body.fresh_deadline || body.deadline_iso || ''), String(body.window_label_en || ''),
          officialApply.slice(0, 500), String(body.academic_year || 'AY 2026–27'), status, nowIso, ruleId
        ).run();
      } else {
        const ruleCode = String(body.rule_code || `rule_${Date.now().toString(36)}`).slice(0, 60);
        const ins = await env.DB.prepare(`
          INSERT INTO scheme_finder_rules (finder_type, rule_code, scheme_slug, domain_key, govt_level, beneficiary_group, social_categories, course_levels, max_income_inr, min_age, max_age, title_en, title_or, benefit_en, benefit_or, eligibility_en, eligibility_or, deadline_iso, window_label_en, official_url, academic_year, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          finderType, ruleCode, String(body.scheme_slug || ''), domain, tier, String(body.beneficiary_group || 'all-citizens'),
          socialCats || 'all', courseLvls || 'all', maxInc, minAge, maxAge,
          titleEn.slice(0, 220), String(body.title_or || '').slice(0, 240),
          String(body.benefit_headline || body.benefit_en || '').slice(0, 300), String(body.benefit_or || '').slice(0, 300),
          String(body.eligibility_en || '').slice(0, 600), String(body.eligibility_or || '').slice(0, 600),
          String(body.fresh_deadline || body.deadline_iso || ''), String(body.window_label_en || ''),
          officialApply.slice(0, 500), String(body.academic_year || 'AY 2026–27'), status, nowIso
        ).run();
        ruleId = Number(ins?.meta?.last_row_id || 0);
      }

      const schemeKey = `rule:${ruleId}`;
      await env.DB.prepare(`
        INSERT INTO scheme_studio_meta (scheme_key, item_kind, welfare_domain, govt_tier, benefit_headline, academic_year, window_status, fresh_deadline, official_apply_url, eligibility_rules_json, is_enabled, verified_gov, last_verified_at, deleted_at, updated_at)
        VALUES (?, 'catalog', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(scheme_key) DO UPDATE SET
          welfare_domain=excluded.welfare_domain, govt_tier=excluded.govt_tier, benefit_headline=excluded.benefit_headline,
          academic_year=excluded.academic_year, window_status=excluded.window_status, fresh_deadline=excluded.fresh_deadline,
          official_apply_url=excluded.official_apply_url, eligibility_rules_json=excluded.eligibility_rules_json,
          is_enabled=excluded.is_enabled, verified_gov=excluded.verified_gov, last_verified_at=excluded.last_verified_at,
          deleted_at='', updated_at=excluded.updated_at
      `).bind(
        schemeKey, domain, tier, String(body.benefit_headline || body.benefit_en || ''),
        String(body.academic_year || 'AY 2026–27'), String(body.window_status || 'open'),
        String(body.fresh_deadline || body.deadline_iso || ''), officialApply.slice(0, 500),
        JSON.stringify(rules), status === 'published' ? 1 : 0, verifiedGov, todayStr, nowIso
      ).run();

      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, scheme_key: schemeKey, id: ruleId });
    }

    // v548: 1-Click Promote Catalog Entry -> Full Verified Scheme Guide
    if (action === 'promote_to_verified_guide' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      if (kind !== 'rule') return json({ ok: false, error: 'Only Directory Catalog entries (rule:<id>) can be promoted.' }, 400);
      const rule = await safeFirst(env.DB, 'SELECT * FROM scheme_finder_rules WHERE id = ?', [rawId]);
      if (!rule) return json({ ok: false, error: 'Catalog rule not found.' }, 404);
      const rMeta = (await safeFirst(env.DB, 'SELECT * FROM scheme_studio_meta WHERE scheme_key = ?', [k])) || {};
      const defs = inferOdishaSchemeDefaults({ title_en: rule.title_en, welfare_domain: rMeta.welfare_domain || rule.domain_key });
      const slug = sanitizeSchemeSlug(rule.scheme_slug || rule.title_en, `scheme-${rule.id}`);

      let aiEnriched = null;
      let provider = 'Local Rule Engine';
      try {
        const aiRes = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          systemPrompt: 'Return strict JSON only for Odisha welfare citizen guides. Keep Odia (ଓଡ଼ିଆ) Unicode NFC script natural and accurate.',
          userPrompt: `Promote this Odisha directory scheme into a verified bilingual citizen guide. Return JSON only:
Scheme: ${rule.title_en}
Existing Odia Title: ${rule.title_or || '(missing)'}
Benefit: ${rule.benefit_en || ''}
Eligibility: ${rule.eligibility_en || ''}
Domain: ${rule.domain_key || 'women-welfare'}
Official URL: ${rule.official_url || defs.official_apply_url}

JSON keys:
{
  "title_or": "Accurate Odia scheme title",
  "summary_en": "Clear 2-sentence citizen summary in English",
  "summary_or": "Clear 2-sentence citizen summary in Odia",
  "article_body_en": "Concise structured English citizen guide covering Eligibility, Benefits, How to Apply & DBT tips",
  "article_body_or": "Concise structured Odia citizen guide",
  "documents_en_or": [{"en":"...","or":"..."}],
  "exclusions_en_or": [{"en":"...","or":"..."}],
  "status_check_url": "official https://*.gov.in status check URL",
  "helpline_number": "official helpline"
}`,
          structuredJson: true,
          maxTokens: 1400,
          temperature: 0.2
        });
        const parsed = (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : extractJsonObject(aiRes?.text || '');
        if (parsed) {
          aiEnriched = parsed;
          provider = aiRes?.providerLabel || aiRes?.provider || '$0 Free AI';
        }
      } catch { /* fallback to deterministic Odisha defaults */ }

      const existingGuide = await safeFirst(env.DB, 'SELECT * FROM scheme_articles WHERE slug = ? LIMIT 1', [slug]);
      const titleOr = String(rule.title_or || aiEnriched?.title_or || '').slice(0, 260);
      const summaryEn = String(aiEnriched?.summary_en || rule.eligibility_en || rule.benefit_en || `${rule.title_en} official Government of Odisha welfare scheme guide.`).slice(0, 1200);
      const summaryOr = String(aiEnriched?.summary_or || rule.eligibility_or || rule.benefit_or || '').slice(0, 1200);
      const benefitEn = String(rMeta.benefit_headline || rule.benefit_en || 'Direct Benefit Transfer (DBT)').slice(0, 300);
      const applyUrl = String(rMeta.official_apply_url || rule.official_url || defs.official_apply_url).slice(0, 500);
      const statusUrl = String(rMeta.status_check_url || aiEnriched?.status_check_url || defs.status_check_url).slice(0, 500);
      const helpline = String(rMeta.helpline_number || aiEnriched?.helpline_number || defs.helpline_number).slice(0, 80);
      const prereqs = parseJson(rMeta.prerequisites_json, []).length ? parseJson(rMeta.prerequisites_json, []) : defs.prerequisites;
      const touchpoints = parseJson(rMeta.offline_touchpoints_json, []).length ? parseJson(rMeta.offline_touchpoints_json, []) : defs.offline_touchpoints;
      const docsArr = (Array.isArray(aiEnriched?.documents_en_or) && aiEnriched.documents_en_or.length)
        ? aiEnriched.documents_en_or
        : (parseJson(rMeta.documents_en_or_json, []).length ? parseJson(rMeta.documents_en_or_json, []) : defs.documents_en_or);
      const exclArr = (Array.isArray(aiEnriched?.exclusions_en_or) && aiEnriched.exclusions_en_or.length)
        ? aiEnriched.exclusions_en_or
        : (parseJson(rMeta.exclusions_en_or_json, []).length ? parseJson(rMeta.exclusions_en_or_json, []) : defs.exclusions_en_or);
      const docsSimple = docsArr.map((d) => (d && d.en ? (d.or ? `${d.en} · ${d.or}` : d.en) : '')).filter(Boolean);
      const bodyEn = String(aiEnriched?.article_body_en || `Eligibility: ${rule.eligibility_en || 'Odisha residents meeting scheme income & category criteria.'}\nBenefit: ${benefitEn}\nApply Online: ${applyUrl}`).slice(0, 35000);
      const bodyOr = String(aiEnriched?.article_body_or || rule.eligibility_or || '').slice(0, 35000);
      const verifiedGov = (VERIFIED_GOV_RE.test(applyUrl) || VERIFIED_GOV_RE.test(statusUrl)) ? 1 : 0;

      let guideId = existingGuide ? String(existingGuide.id) : `sch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      if (existingGuide) {
        await env.DB.prepare(`
          UPDATE scheme_articles
          SET title_en=?, title_or=?, summary_en=?, summary_or=?, scheme_domain=?, govt_level=?, beneficiary_group=?, benefit_summary_en=?, benefit_amount_summary=?, official_apply_url=?, official_portal_url=?, helpline_number=?, last_date=?, is_published=1, deleted_at=NULL, docs_checklist_json=?, article_body_en=?, article_body_or=?, updated_at=?
          WHERE id=?
        `).bind(
          String(rule.title_en).slice(0, 240), titleOr, summaryEn, summaryOr,
          rule.domain_key || 'women-welfare', rule.govt_level || 'state', rule.beneficiary_group || 'all-citizens',
          benefitEn, benefitEn, applyUrl, applyUrl, helpline, String(rule.deadline_iso || ''),
          JSON.stringify(docsSimple), bodyEn, bodyOr, nowIso, guideId
        ).run();
      } else {
        await env.DB.prepare(`
          INSERT INTO scheme_articles (id, slug, title_en, title_or, summary_en, summary_or, scheme_domain, govt_level, beneficiary_group, benefit_summary_en, benefit_amount_summary, official_apply_url, official_portal_url, helpline_number, last_date, is_ongoing, is_featured, is_published, docs_checklist_json, article_body_en, article_body_or, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 1, ?, ?, ?, ?, ?)
        `).bind(
          guideId, slug, String(rule.title_en).slice(0, 240), titleOr, summaryEn, summaryOr,
          rule.domain_key || 'women-welfare', rule.govt_level || 'state', rule.beneficiary_group || 'all-citizens',
          benefitEn, benefitEn, applyUrl, applyUrl, helpline, String(rule.deadline_iso || ''),
          JSON.stringify(docsSimple), bodyEn, bodyOr, nowIso, nowIso
        ).run();
      }

      const guideKey = `guide:${guideId}`;
      await env.DB.prepare(`
        INSERT INTO scheme_studio_meta (
          scheme_key, item_kind, welfare_domain, govt_tier, audience_tags_json, benefit_headline,
          disbursement_mode, academic_year, window_status, fresh_deadline, last_verified_at,
          official_apply_url, status_check_url, helpline_number, offline_touchpoints_json,
          prerequisites_json, documents_en_or_json, exclusions_en_or_json, eligibility_rules_json,
          is_enabled, verified_gov, deleted_at, updated_at
        ) VALUES (?, 'guide', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, '', ?)
        ON CONFLICT(scheme_key) DO UPDATE SET
          welfare_domain=excluded.welfare_domain, govt_tier=excluded.govt_tier, benefit_headline=excluded.benefit_headline,
          disbursement_mode=excluded.disbursement_mode, official_apply_url=excluded.official_apply_url,
          status_check_url=excluded.status_check_url, helpline_number=excluded.helpline_number,
          offline_touchpoints_json=excluded.offline_touchpoints_json, prerequisites_json=excluded.prerequisites_json,
          documents_en_or_json=excluded.documents_en_or_json, exclusions_en_or_json=excluded.exclusions_en_or_json,
          is_enabled=1, verified_gov=excluded.verified_gov, deleted_at='', updated_at=excluded.updated_at
      `).bind(
        guideKey, rule.domain_key || 'women-welfare', rule.govt_level || 'state',
        JSON.stringify([rule.beneficiary_group || 'all-citizens']), benefitEn,
        rMeta.disbursement_mode || defs.disbursement_mode, rule.academic_year || 'AY 2026–27',
        rMeta.window_status || 'open', String(rule.deadline_iso || ''), todayStr,
        applyUrl, statusUrl, helpline, JSON.stringify(touchpoints), JSON.stringify(prereqs),
        JSON.stringify(docsArr), JSON.stringify(exclArr),
        JSON.stringify({
          age_min: rule.min_age, age_max: rule.max_age, max_income_inr: rule.max_income_inr,
          beneficiary_group: rule.beneficiary_group || 'all-citizens'
        }),
        verifiedGov, nowIso
      ).run();

      await env.DB.prepare('UPDATE scheme_finder_rules SET scheme_slug=?, updated_at=? WHERE id=?')
        .bind(slug, nowIso, rawId).run();

      await purgeSchemesCaches(request, ctx, [`/schemes/${encodeURIComponent(slug)}`]);
      return json({ ok: true, scheme_key: guideKey, id: guideId, slug, provider });
    }

    // v548: Batch $0 AI Enrichment of All Empty Scheme Fields (or single scheme_key)
    if (action === 'batch_enrich_schemes' || action === 'enrich_scheme') {
      const data = await loadHydratedSchemes(env.DB);
      const targetKey = String(body.scheme_key || '').trim();
      const pool = targetKey
        ? [...data.guides, ...data.catalogRules].filter((x) => x.scheme_key === targetKey)
        : [...data.guides, ...data.catalogRules];
      const candidates = pool.filter((x) => (
        !String(x.title_or || '').trim()
        || !String(x.summary_en || x.eligibility_en || '').trim()
        || !String(x.summary_or || x.eligibility_or || '').trim()
        || !String(x.official_apply_url || '').trim()
        || !String(x.status_check_url || '').trim()
        || !String(x.helpline_number || '').trim()
        || !Array.isArray(x.prerequisites) || !x.prerequisites.length
        || !Array.isArray(x.offline_touchpoints) || !x.offline_touchpoints.length
        || !Array.isArray(x.documents_en_or) || !x.documents_en_or.length
        || !Array.isArray(x.exclusions_en_or) || !x.exclusions_en_or.length
      )).slice(0, 20);

      let enrichedCount = 0;
      let providerUsed = 'Local Rule Engine';
      const updatedKeys = [];

      // Single fast batch prompt via $0 free-tier AI for missing Odia titles & summaries
      let aiMap = {};
      if (candidates.length) {
        try {
          const compactList = candidates.map((c) => ({
            k: c.scheme_key,
            title_en: c.title_en,
            domain: c.welfare_domain,
            benefit: c.benefit_headline,
            has_or: Boolean(String(c.title_or || '').trim())
          }));
          const aiRes = await invokeStudioAi(env, {
            task: 'suggest_and_draft',
            systemPrompt: 'You are an expert Odisha Welfare Portal editor. Return strict JSON object keyed by scheme_key ("k"). Keep Odia (ଓଡ଼ିଆ) Unicode NFC translations accurate and concise.',
            userPrompt: `Enrich these Odisha welfare schemes with accurate Odia titles, 1-sentence EN & Odia summaries, and authentic .gov.in portal & helpline info. Return ONLY JSON keyed by "k":
${JSON.stringify(compactList)}

Format:
{
  "<k>": {
    "title_or": "ଓଡ଼ିଆ ଶୀର୍ଷକ",
    "summary_en": "Concise 1-sentence English summary",
    "summary_or": "ସଂକ୍ଷିପ୍ତ ଓଡ଼ିଆ ସାରାଂଶ",
    "benefit_headline": "Short benefit headline"
  }
}`,
            structuredJson: true,
            maxTokens: 2200,
            temperature: 0.2
          });
          const parsed = (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : extractJsonObject(aiRes?.text || '');
          if (parsed && typeof parsed === 'object') {
            aiMap = parsed;
            providerUsed = aiRes?.providerLabel || aiRes?.provider || '$0 Free AI';
          }
        } catch { /* fall back gracefully to deterministic Odisha defaults */ }
      }

      for (const item of candidates) {
        const defs = inferOdishaSchemeDefaults(item);
        const ai = (aiMap && aiMap[item.scheme_key]) || {};
        const nextTitleOr = String(item.title_or || '').trim() || String(ai.title_or || '').trim();
        const nextSummaryEn = String(item.summary_en || item.eligibility_en || '').trim() || String(ai.summary_en || `${item.title_en} — official Odisha welfare scheme benefit & eligibility guide.`).trim();
        const nextSummaryOr = String(item.summary_or || item.eligibility_or || '').trim() || String(ai.summary_or || '').trim();
        const nextBenefit = String(item.benefit_headline || '').trim() || String(ai.benefit_headline || 'Direct Benefit Transfer (DBT) / Govt Assistance').trim();
        const nextApply = String(item.official_apply_url || '').trim() || defs.official_apply_url;
        const nextStatus = String(item.status_check_url || '').trim() || defs.status_check_url;
        const nextHelpline = String(item.helpline_number || '').trim() || defs.helpline_number;
        const nextPrereqs = (Array.isArray(item.prerequisites) && item.prerequisites.length) ? item.prerequisites : defs.prerequisites;
        const nextTouch = (Array.isArray(item.offline_touchpoints) && item.offline_touchpoints.length) ? item.offline_touchpoints : defs.offline_touchpoints;
        const nextDocs = (Array.isArray(item.documents_en_or) && item.documents_en_or.length) ? item.documents_en_or : defs.documents_en_or;
        const nextExcl = (Array.isArray(item.exclusions_en_or) && item.exclusions_en_or.length) ? item.exclusions_en_or : defs.exclusions_en_or;
        const verifiedGov = (VERIFIED_GOV_RE.test(nextApply) || VERIFIED_GOV_RE.test(nextStatus)) ? 1 : 0;

        if (item.item_kind === 'guide') {
          const docsSimple = nextDocs.map((d) => (d && d.en ? (d.or ? `${d.en} · ${d.or}` : d.en) : '')).filter(Boolean);
          await env.DB.prepare(`
            UPDATE scheme_articles
            SET title_or=?, summary_en=?, summary_or=?, benefit_summary_en=?, official_apply_url=?, official_portal_url=?, helpline_number=?, docs_checklist_json=?, updated_at=?
            WHERE id=?
          `).bind(
            nextTitleOr.slice(0, 260), nextSummaryEn.slice(0, 1200), nextSummaryOr.slice(0, 1200),
            nextBenefit.slice(0, 300), nextApply.slice(0, 500), nextApply.slice(0, 500),
            nextHelpline.slice(0, 80), JSON.stringify(docsSimple), nowIso, item.id
          ).run();
        } else {
          await env.DB.prepare(`
            UPDATE scheme_finder_rules
            SET title_or=?, benefit_en=?, eligibility_en=?, eligibility_or=?, official_url=?, updated_at=?
            WHERE id=?
          `).bind(
            nextTitleOr.slice(0, 240), nextBenefit.slice(0, 300), nextSummaryEn.slice(0, 600),
            nextSummaryOr.slice(0, 600), nextApply.slice(0, 500), nowIso, item.id
          ).run();
        }

        await env.DB.prepare(`
          INSERT INTO scheme_studio_meta (
            scheme_key, item_kind, welfare_domain, govt_tier, benefit_headline, disbursement_mode,
            official_apply_url, status_check_url, helpline_number, offline_touchpoints_json,
            prerequisites_json, documents_en_or_json, exclusions_en_or_json, verified_gov,
            last_verified_at, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
          ON CONFLICT(scheme_key) DO UPDATE SET
            benefit_headline=CASE WHEN scheme_studio_meta.benefit_headline='' THEN excluded.benefit_headline ELSE scheme_studio_meta.benefit_headline END,
            disbursement_mode=CASE WHEN scheme_studio_meta.disbursement_mode='' THEN excluded.disbursement_mode ELSE scheme_studio_meta.disbursement_mode END,
            official_apply_url=CASE WHEN scheme_studio_meta.official_apply_url='' THEN excluded.official_apply_url ELSE scheme_studio_meta.official_apply_url END,
            status_check_url=CASE WHEN scheme_studio_meta.status_check_url='' THEN excluded.status_check_url ELSE scheme_studio_meta.status_check_url END,
            helpline_number=CASE WHEN scheme_studio_meta.helpline_number='' THEN excluded.helpline_number ELSE scheme_studio_meta.helpline_number END,
            offline_touchpoints_json=CASE WHEN scheme_studio_meta.offline_touchpoints_json IN ('','[]') THEN excluded.offline_touchpoints_json ELSE scheme_studio_meta.offline_touchpoints_json END,
            prerequisites_json=CASE WHEN scheme_studio_meta.prerequisites_json IN ('','[]') THEN excluded.prerequisites_json ELSE scheme_studio_meta.prerequisites_json END,
            documents_en_or_json=CASE WHEN scheme_studio_meta.documents_en_or_json IN ('','[]') THEN excluded.documents_en_or_json ELSE scheme_studio_meta.documents_en_or_json END,
            exclusions_en_or_json=CASE WHEN scheme_studio_meta.exclusions_en_or_json IN ('','[]') THEN excluded.exclusions_en_or_json ELSE scheme_studio_meta.exclusions_en_or_json END,
            verified_gov=MAX(scheme_studio_meta.verified_gov, excluded.verified_gov),
            last_verified_at=excluded.last_verified_at,
            updated_at=excluded.updated_at
        `).bind(
          item.scheme_key, item.item_kind === 'guide' ? 'guide' : 'catalog',
          item.welfare_domain || 'women-welfare', item.govt_tier || 'state',
          nextBenefit.slice(0, 300), item.disbursement_mode || defs.disbursement_mode,
          nextApply.slice(0, 500), nextStatus.slice(0, 500), nextHelpline.slice(0, 80),
          JSON.stringify(nextTouch), JSON.stringify(nextPrereqs),
          JSON.stringify(nextDocs), JSON.stringify(nextExcl),
          verifiedGov, todayStr, nowIso
        ).run();

        enrichedCount += 1;
        updatedKeys.push(item.scheme_key);
      }

      if (enrichedCount > 0) await purgeSchemesCaches(request, ctx);
      return json({ ok: true, enrichedCount, totalScanned: pool.length, provider: providerUsed, updatedKeys });
    }

    // v548: 1-Click Bilingual Documents & Exclusions Generator
    if (action === 'generate_docs_exclusions') {
      const titleEn = String(body.title_en || 'Odisha Government Welfare Scheme').trim();
      const domain = String(body.welfare_domain || 'women-welfare').trim();
      const benefit = String(body.benefit_headline || '').trim();
      const target = String(body.target || 'both').trim();
      const defs = inferOdishaSchemeDefaults({ title_en: titleEn, welfare_domain: domain });
      let documents = defs.documents_en_or;
      let exclusions = defs.exclusions_en_or;
      let provider = 'Local Rule Engine';

      try {
        const aiRes = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          systemPrompt: 'You are Common Sense Odisha Welfare Editor. Return strict valid JSON only with accurate English and Odia (ଓଡ଼ିଆ) Unicode NFC pairs.',
          userPrompt: `Generate concise, accurate bilingual (English + Odia) ${target === 'documents' ? 'Required Documents' : target === 'exclusions' ? 'Who Is Excluded criteria' : 'Required Documents AND Who Is Excluded criteria'} for this Odisha scheme:
Scheme: ${titleEn}
Domain: ${domain}
Benefit: ${benefit || 'Odisha DBT Welfare Benefit'}

Return strict JSON ONLY:
{
  "documents": [{"en": "Document name in English", "or": "ଓଡ଼ିଆରେ କାଗଜପତ୍ର"}],
  "exclusions": [{"en": "Exclusion criterion in English", "or": "ଓଡ଼ିଆରେ ଅଯୋଗ୍ୟତା ସର୍ତ୍ତ"}]
}
Provide 4–6 specific items per requested list.`,
          structuredJson: true,
          maxTokens: 1200,
          temperature: 0.2
        });
        const parsed = (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : extractJsonObject(aiRes?.text || '');
        if (parsed) {
          if (Array.isArray(parsed.documents) && parsed.documents.length) {
            documents = parsed.documents.filter((d) => d && d.en).map((d) => ({ en: String(d.en).trim(), or: String(d.or || '').trim().normalize('NFC') }));
          }
          if (Array.isArray(parsed.exclusions) && parsed.exclusions.length) {
            exclusions = parsed.exclusions.filter((x) => x && x.en).map((x) => ({ en: String(x.en).trim(), or: String(x.or || '').trim().normalize('NFC') }));
          }
          provider = aiRes?.providerLabel || aiRes?.provider || '$0 Free AI';
        }
      } catch { /* fallback to Odisha defaults */ }

      return json({ ok: true, target, documents, exclusions, provider });
    }

    if (action === 'toggle_live' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'guide') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM scheme_articles WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Scheme not found' }, 404);
        await saveSchemeRevision(env.DB, k, 'Toggle live visibility', cur);
        const nextPub = Number(cur.is_published) === 1 ? 0 : 1;
        await env.DB.prepare('UPDATE scheme_articles SET is_published=?, updated_at=? WHERE id=?').bind(nextPub, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_enabled, updated_at) VALUES (?, 'guide', ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextPub, nowIso).run();
        await purgeSchemesCaches(request, ctx, cur.slug ? [`/schemes/${encodeURIComponent(cur.slug)}`] : []);
        return json({ ok: true, is_published: nextPub });
      }
      if (kind === 'rule') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM scheme_finder_rules WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Catalog item not found' }, 404);
        const nextSt = cur.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare('UPDATE scheme_finder_rules SET status=?, updated_at=? WHERE id=?').bind(nextSt, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_enabled, updated_at) VALUES (?, 'catalog', ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextSt === 'published' ? 1 : 0, nowIso).run();
        await purgeSchemesCaches(request, ctx);
        return json({ ok: true, status: nextSt });
      }
      return json({ ok: false, error: 'Invalid scheme_key' }, 400);
    }

    if (action === 'toggle_pin' && body.scheme_key) {
      const k = String(body.scheme_key);
      const kind = k.startsWith('rule:') ? 'catalog' : 'guide';
      const m = await safeFirst(env.DB, 'SELECT is_pinned FROM scheme_studio_meta WHERE scheme_key = ?', [k]);
      const next = m && Number(m.is_pinned) === 1 ? 0 : 1;
      await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_pinned, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_pinned=excluded.is_pinned, updated_at=excluded.updated_at').bind(k, kind, next, nowIso).run();
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, is_pinned: next });
    }

    if (action === 'toggle_flagship' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      const m = await safeFirst(env.DB, 'SELECT is_flagship FROM scheme_studio_meta WHERE scheme_key = ?', [k]);
      const next = m && Number(m.is_flagship) === 1 ? 0 : 1;
      await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_flagship, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_flagship=excluded.is_flagship, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', next, nowIso).run();
      if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET is_featured=?, updated_at=? WHERE id=?').bind(next, nowIso, rawId).run().catch(() => {});
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, is_flagship: next });
    }

    if (action === 'extend_window' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      if (body.mode === 'mark_verified_today') {
        await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, last_verified_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET last_verified_at=excluded.last_verified_at, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', todayStr, nowIso).run();
        await purgeSchemesCaches(request, ctx);
        return json({ ok: true, last_verified_at: todayStr });
      }
      if (body.mode === 'mark_closed') {
        await env.DB.prepare("INSERT INTO scheme_studio_meta (scheme_key, item_kind, window_status, updated_at) VALUES (?, ?, 'closed', ?) ON CONFLICT(scheme_key) DO UPDATE SET window_status='closed', updated_at=excluded.updated_at").bind(k, kind === 'rule' ? 'catalog' : 'guide', nowIso).run();
        await purgeSchemesCaches(request, ctx);
        return json({ ok: true, window_status: 'closed' });
      }
      const nextDate = String(body.newDate || plus7Str).slice(0, 10);
      await env.DB.prepare("INSERT INTO scheme_studio_meta (scheme_key, item_kind, fresh_deadline, window_status, last_verified_at, updated_at) VALUES (?, ?, ?, 'open', ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET fresh_deadline=excluded.fresh_deadline, window_status='open', last_verified_at=excluded.last_verified_at, updated_at=excluded.updated_at").bind(k, kind === 'rule' ? 'catalog' : 'guide', nextDate, todayStr, nowIso).run();
      if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET last_date=?, updated_at=? WHERE id=?').bind(nextDate, nowIso, rawId).run().catch(() => {});
      if (kind === 'rule') await env.DB.prepare('UPDATE scheme_finder_rules SET deadline_iso=?, updated_at=? WHERE id=?').bind(nextDate, nowIso, rawId).run().catch(() => {});
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, fresh_deadline: nextDate });
    }

    if (action === 'log_installment' && body.scheme_key) {
      const k = String(body.scheme_key);
      const label = String(body.cycle_label || '').trim();
      if (!label) return json({ ok: false, error: 'Installment cycle label is required.' }, 400);
      const logId = `inst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      await env.DB.prepare('INSERT INTO scheme_installment_logs (id, scheme_key, cycle_label, release_date, amount_note, beneficiaries_note, notice_pdf_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(logId, k, label.slice(0, 140), String(body.release_date || todayStr), String(body.amount_note || '').slice(0, 160), String(body.beneficiaries_note || '').slice(0, 160), String(body.notice_pdf_url || '').slice(0, 500), nowIso).run();
      await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, next_installment_label, last_verified_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET next_installment_label=excluded.next_installment_label, last_verified_at=excluded.last_verified_at, updated_at=excluded.updated_at')
        .bind(k, k.startsWith('rule:') ? 'catalog' : 'guide', label.slice(0, 140), todayStr, nowIso).run();
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, id: logId });
    }

    if (action === 'duplicate_item' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'guide') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM scheme_articles WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Scheme not found' }, 404);
        const newId = `sch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        await env.DB.prepare(`
          INSERT INTO scheme_articles (id, slug, title_en, title_or, summary_en, summary_or, scheme_domain, govt_level, beneficiary_group, benefit_summary_en, benefit_amount_summary, official_apply_url, official_portal_url, helpline_number, is_published, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
        `).bind(newId, `${cur.slug}-copy-${Date.now().toString(36).slice(-4)}`, `${cur.title_en} (Copy)`, cur.title_or || '', cur.summary_en || '', cur.summary_or || '', cur.scheme_domain || 'women-welfare', cur.govt_level || 'state', cur.beneficiary_group || 'all-citizens', cur.benefit_summary_en || '', cur.benefit_amount_summary || '', cur.official_apply_url || '', cur.official_portal_url || '', cur.helpline_number || '', nowIso, nowIso).run();
        await purgeSchemesCaches(request, ctx);
        return json({ ok: true, scheme_key: `guide:${newId}` });
      }
      if (kind === 'rule') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM scheme_finder_rules WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Rule not found' }, 404);
        const ins = await env.DB.prepare(`
          INSERT INTO scheme_finder_rules (finder_type, rule_code, scheme_slug, domain_key, govt_level, beneficiary_group, social_categories, course_levels, max_income_inr, min_age, max_age, title_en, title_or, benefit_en, eligibility_en, deadline_iso, official_url, academic_year, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
        `).bind(cur.finder_type, `${cur.rule_code}_copy_${Date.now().toString(36).slice(-4)}`, cur.scheme_slug || '', cur.domain_key, cur.govt_level, cur.beneficiary_group, cur.social_categories, cur.course_levels, cur.max_income_inr, cur.min_age, cur.max_age, `${cur.title_en} (Copy)`, cur.title_or || '', cur.benefit_en || '', cur.eligibility_en || '', cur.deadline_iso || '', cur.official_url || '', cur.academic_year || 'AY 2026–27', nowIso).run();
        await purgeSchemesCaches(request, ctx);
        return json({ ok: true, scheme_key: `rule:${ins?.meta?.last_row_id || 0}` });
      }
      return json({ ok: false, error: 'Cannot duplicate' }, 400);
    }

    if (action === 'trash_item' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET is_published=0, deleted_at=?, updated_at=? WHERE id=?').bind(nowIso, nowIso, rawId).run();
      else if (kind === 'rule') await env.DB.prepare("UPDATE scheme_finder_rules SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
      await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_enabled, deleted_at, updated_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', nowIso, nowIso).run();
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true });
    }

    if (action === 'restore_item' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET is_published=0, deleted_at=NULL, updated_at=? WHERE id=?').bind(nowIso, rawId).run();
      else if (kind === 'rule') await env.DB.prepare("UPDATE scheme_finder_rules SET status='draft', deleted_at=NULL, updated_at=? WHERE id=?").bind(nowIso, rawId).run();
      await env.DB.prepare("UPDATE scheme_studio_meta SET is_enabled=0, deleted_at='', updated_at=? WHERE scheme_key=?").bind(nowIso, k).run();
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, status: 'draft' });
    }

    if (action === 'empty_trash') {
      const data = await loadHydratedSchemes(env.DB);
      let purged = 0;
      for (const item of data.trashedItems) {
        const k = item.scheme_key;
        const [kind, rawId] = String(k).split(':');
        await env.DB.prepare('DELETE FROM scheme_studio_meta WHERE scheme_key=?').bind(k).run();
        await env.DB.prepare('DELETE FROM scheme_installment_logs WHERE scheme_key=?').bind(k).run();
        if (kind === 'guide') await env.DB.prepare('DELETE FROM scheme_articles WHERE id=?').bind(rawId).run();
        else if (kind === 'rule') await env.DB.prepare('DELETE FROM scheme_finder_rules WHERE id=?').bind(rawId).run();
        purged += 1;
      }
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, purged });
    }

    if (action === 'delete_permanent' && body.scheme_key) {
      const k = String(body.scheme_key);
      const [kind, rawId] = k.split(':');
      await env.DB.prepare('DELETE FROM scheme_studio_meta WHERE scheme_key=?').bind(k).run();
      await env.DB.prepare('DELETE FROM scheme_installment_logs WHERE scheme_key=?').bind(k).run();
      if (kind === 'guide') await env.DB.prepare('DELETE FROM scheme_articles WHERE id=?').bind(rawId).run();
      else if (kind === 'rule') await env.DB.prepare('DELETE FROM scheme_finder_rules WHERE id=?').bind(rawId).run();
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true });
    }

    if (action === 'bulk_action' && Array.isArray(body.scheme_keys)) {
      const op = String(body.op || '');
      for (const k of body.scheme_keys.slice(0, 100)) {
        const [kind, rawId] = String(k).split(':');
        if (op === 'publish') {
          if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET is_published=1, updated_at=? WHERE id=?').bind(nowIso, rawId).run();
          else if (kind === 'rule') await env.DB.prepare("UPDATE scheme_finder_rules SET status='published', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_enabled, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_enabled=1, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', nowIso).run();
        } else if (op === 'draft') {
          if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, rawId).run();
          else if (kind === 'rule') await env.DB.prepare("UPDATE scheme_finder_rules SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_enabled, updated_at) VALUES (?, ?, 0, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_enabled=0, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', nowIso).run();
        } else if (op === 'mark_verified') {
          await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, last_verified_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET last_verified_at=excluded.last_verified_at, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', todayStr, nowIso).run();
        } else if (op === 'pin_flagship') {
          await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_flagship, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_flagship=1, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', nowIso).run();
          if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET is_featured=1, updated_at=? WHERE id=?').bind(nowIso, rawId).run();
        } else if (op === 'trash') {
          if (kind === 'guide') await env.DB.prepare('UPDATE scheme_articles SET is_published=0, deleted_at=?, updated_at=? WHERE id=?').bind(nowIso, nowIso, rawId).run();
          else if (kind === 'rule') await env.DB.prepare("UPDATE scheme_finder_rules SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO scheme_studio_meta (scheme_key, item_kind, is_enabled, deleted_at, updated_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(scheme_key) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(k, kind === 'rule' ? 'catalog' : 'guide', nowIso, nowIso).run();
        }
      }
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, count: body.scheme_keys.length });
    }

    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM scheme_revisions WHERE id = ?', [body.revision_id]);
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const s = parseJson(rev.snapshot_json, {});
      const [kind, rawId] = String(rev.scheme_key).split(':');
      if (kind === 'guide' && s.title_en) {
        await env.DB.prepare('UPDATE scheme_articles SET title_en=?, title_or=?, summary_en=?, summary_or=?, scheme_domain=?, benefit_summary_en=?, official_apply_url=?, is_published=?, updated_at=? WHERE id=?')
          .bind(s.title_en, s.title_or || '', s.summary_en || '', s.summary_or || '', s.scheme_domain || 'women-welfare', s.benefit_summary_en || '', s.official_apply_url || '', Number(s.is_published || 0), nowIso, rawId).run();
      } else if (kind === 'rule' && s.title_en) {
        await env.DB.prepare('UPDATE scheme_finder_rules SET title_en=?, title_or=?, benefit_en=?, eligibility_en=?, official_url=?, status=?, updated_at=? WHERE id=?')
          .bind(s.title_en, s.title_or || '', s.benefit_en || '', s.eligibility_en || '', s.official_url || '', s.status || 'published', nowIso, rawId).run();
      }
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true });
    }

    if (action === 'verify_links') {
      const data = await loadHydratedSchemes(env.DB);
      const targets = [...data.guides, ...data.catalogRules].filter((x) => x.official_apply_url || x.status_check_url || x.guideline_pdf_url).slice(0, 40);
      const results = {};
      let okCount = 0;
      let brokenCount = 0;
      await Promise.all(targets.map(async (item) => {
        const u = String(item.official_apply_url || item.status_check_url || item.guideline_pdf_url || '').trim();
        const checkUrl = u.startsWith('/') ? `https://csodisha.com${u}` : u;
        if (!/^https?:\/\//i.test(checkUrl)) {
          results[item.scheme_key] = { id: item.scheme_key, ok: false, status: 0, latencyMs: 0, ms: 0, url: u };
          brokenCount += 1;
          return;
        }
        const t0 = Date.now();
        let status = 0;
        let ok = false;
        const probe = async (method) => {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4000);
          try {
            const resp = await fetch(checkUrl, {
              method,
              redirect: 'follow',
              signal: ctrl.signal,
              headers: { 'User-Agent': 'CSOdisha-LinkVerifier/1.0 (+https://csodisha.com)' }
            });
            return resp.status;
          } finally {
            clearTimeout(timer);
          }
        };
        try {
          status = await probe('HEAD');
          if (status === 405 || status === 403 || status === 400 || status >= 500) {
            status = await probe('GET');
          }
          ok = status >= 200 && status < 400;
        } catch {
          try {
            status = await probe('GET');
            ok = status >= 200 && status < 400;
          } catch {
            status = 0;
            ok = false;
          }
        }
        const latencyMs = Math.max(1, Date.now() - t0);
        if (ok) okCount += 1;
        else brokenCount += 1;
        results[item.scheme_key] = { id: item.scheme_key, ok, status, latencyMs, ms: latencyMs, url: u };
      }));
      return json({ ok: true, results, checked: targets.length, okCount, brokenCount });
    }

    if (action === 'save_portal_config' || action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare("INSERT INTO schemes_portal_config (config_key, config_json, updated_at) VALUES ('portal_settings', ?, ?) ON CONFLICT(config_key) DO UPDATE SET config_json=excluded.config_json, updated_at=excluded.updated_at")
        .bind(JSON.stringify(cfg), nowIso).run();
      await purgeSchemesCaches(request, ctx);
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (action === 'export_config') {
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB), exportedAt: nowIso });
    }

    if (action === 'ping_indexing') {
      const data = await loadHydratedSchemes(env.DB);
      const urls = [
        'https://csodisha.com/schemes/',
        'https://csodisha.com/schemes/eligibility-checker/',
        'https://csodisha.com/schemes/scholarship-finder/',
        ...data.guides.filter((g) => g.status === 'published' && g.slug).slice(0, 25).map((g) => `https://csodisha.com/schemes/${encodeURIComponent(g.slug)}`)
      ];
      let statusTxt = 'queued';
      try {
        const key = String(env.INDEXNOW_KEY || '').trim();
        if (key) {
          const r = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ host: 'csodisha.com', key, urlList: urls })
          });
          statusTxt = `HTTP ${r.status}`;
        }
      } catch {
        statusTxt = 'queued';
      }
      return json({ ok: true, indexNow: { status: statusTxt, count: urls.length, urls } });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

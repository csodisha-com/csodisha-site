/**
 * Admin Studio — Security, Cache & Backups Studio API (v530)
 * Route:
 *   GET  /api/admin/security-studio
 *   POST /api/admin/security-studio
 * Guarded by requireAdmin (clean HTTP 401, never 500) + X-CSO-CSRF: 1 on POST.
 * Non-destructive companion tables only — NEVER drops, truncates, or mutates Bucket A content rows.
 */
import { requireAdmin } from './ai-providers.js';
import {
  invalidateAllPublicCaches,
  invalidateEdgePaths,
  NAV_PUBLIC_PATHS,
  CONTENT_PUBLIC_PATHS,
  SETTINGS_PUBLIC_PATHS,
  SEO_PUBLIC_PATHS
} from '../../_lib/edge-cache-invalidator.js';
import {
  ACTIVE_SW_CACHE_VERSION,
  getReadOnlyFreezeState,
  setReadOnlyFreezeState
} from '../../_lib/ops-sentinel.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders }
  });
}

function getBackupBucket(env) {
  if (!env) return { bucket: null, binding: '' };
  if (env.CSO_MEDIA && typeof env.CSO_MEDIA.put === 'function') return { bucket: env.CSO_MEDIA, binding: 'CSO_MEDIA' };
  if (env.MEDIA && typeof env.MEDIA.put === 'function') return { bucket: env.MEDIA, binding: 'MEDIA (cso-media)' };
  if (env.CSO_FILES && typeof env.CSO_FILES.put === 'function') return { bucket: env.CSO_FILES, binding: 'CSO_FILES (cso-files)' };
  return { bucket: null, binding: '' };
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

const VALID_TABLE_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

const BUCKET_A_TABLE_HUB = {
  homepage_live_items: { hub: 'Homepage', tier: 'Bucket A' },
  homepage_blocks: { hub: 'Homepage', tier: 'Bucket A' },
  job_articles: { hub: 'Jobs', tier: 'Bucket A' },
  job_taxonomy_nodes: { hub: 'Jobs', tier: 'Bucket A' },
  job_studio_meta: { hub: 'Jobs', tier: 'Companion' },
  exam_updates: { hub: 'Exam Updates', tier: 'Bucket A' },
  careers_articles: { hub: 'Careers', tier: 'Bucket A' },
  career_qualification_paths: { hub: 'Careers', tier: 'Bucket A' },
  career_taxonomy_nodes: { hub: 'Careers', tier: 'Bucket A' },
  scheme_articles: { hub: 'Schemes & Benefits', tier: 'Bucket A' },
  scheme_taxonomy_nodes: { hub: 'Schemes & Benefits', tier: 'Bucket A' },
  informative_guides: { hub: 'Study Library', tier: 'Bucket A' },
  cso_current_affairs: { hub: 'Study Library', tier: 'Bucket A' },
  study_articles: { hub: 'Study Library', tier: 'Bucket A' },
  study_presets: { hub: 'Study Library', tier: 'Bucket A' },
  study_submissions: { hub: 'Study Library', tier: 'Bucket A' },
  study_studio_meta: { hub: 'Study Library', tier: 'Companion' },
  odisha_districts: { hub: 'Utilities & Atlas', tier: 'Bucket A' },
  govt_portals_directory: { hub: 'Utilities & Atlas', tier: 'Bucket A' },
  odisha_holidays: { hub: 'Utilities & Atlas', tier: 'Bucket A' },
  utility_tools_meta: { hub: 'Utilities & Atlas', tier: 'Companion' },
  utility_guides_checklists: { hub: 'Utilities & Atlas', tier: 'Bucket A' },
  community_posts: { hub: 'Community', tier: 'Bucket A' },
  community_post_replies: { hub: 'Community', tier: 'Bucket A' },
  community_taxonomy_nodes: { hub: 'Community', tier: 'Bucket A' },
  about_articles: { hub: 'About & Legal', tier: 'Bucket A' },
  about_official_sources: { hub: 'About & Legal', tier: 'Bucket A' },
  about_public_inquiries: { hub: 'About & Legal', tier: 'Bucket A' },
  candidates: { hub: 'Student LMS', tier: 'Bucket A' },
  lms_courses: { hub: 'Student LMS', tier: 'Bucket A' },
  lms_notices: { hub: 'Student LMS', tier: 'Bucket A' },
  lms_assignments: { hub: 'Student LMS', tier: 'Bucket A' },
  lms_resources: { hub: 'Student LMS', tier: 'Bucket A' },
  seo_redirects: { hub: 'SEO & Redirects', tier: 'Config' },
  seo_page_overrides: { hub: 'SEO & Redirects', tier: 'Config' },
  seo_link_audit_runs: { hub: 'SEO & Redirects', tier: 'Companion' },
  security_policies: { hub: 'Security & Ops', tier: 'Config' },
  security_audit_log: { hub: 'Security & Ops', tier: 'Audit' },
  backup_snapshots: { hub: 'Security & Ops', tier: 'Vault' },
  site_settings: { hub: 'Core Config', tier: 'Config' },
  nav_categories: { hub: 'Core Config', tier: 'Config' },
  nav_menu_items: { hub: 'Core Config', tier: 'Config' },
  users: { hub: 'Auth & RBAC', tier: 'Core' }
};

const CONTENT_BACKUP_TABLES = new Set([
  'homepage_live_items', 'homepage_blocks',
  'job_articles', 'job_taxonomy_nodes', 'job_studio_meta',
  'exam_updates',
  'careers_articles', 'career_qualification_paths', 'career_taxonomy_nodes',
  'scheme_articles', 'scheme_taxonomy_nodes',
  'informative_guides', 'cso_current_affairs', 'study_articles', 'study_presets', 'study_submissions', 'study_studio_meta',
  'odisha_districts', 'govt_portals_directory', 'odisha_holidays', 'utility_tools_meta', 'utility_guides_checklists',
  'community_posts', 'community_post_replies', 'community_taxonomy_nodes',
  'about_articles', 'about_official_sources', 'about_public_inquiries',
  'lms_courses', 'lms_notices', 'lms_assignments', 'lms_resources'
]);

const CONFIG_BACKUP_TABLES = new Set([
  'site_settings', 'nav_categories', 'nav_menu_items',
  'seo_redirects', 'seo_page_overrides',
  'security_policies', 'backup_snapshots',
  'study_portal_config', 'utilities_portal_config', 'about_portal_config',
  'candidate_hub_modules', 'candidate_hub_ui_config'
]);

const SENSITIVE_SKIP_TABLES = new Set([
  '_cf_KV', 'admin_sessions', 'admin_otps', 'admin_email_otps',
  'admin_backup_codes', 'admin_totp_credentials', 'sqlite_sequence'
]);

const CACHE_SCOPE_HUBS = [
  {
    scope: 'all',
    label: 'All Portals',
    icon: '🌐',
    desc: 'Global edge cache purge across all 9 public hubs, feeds, sitemaps & isolate memos.',
    paths: []
  },
  {
    scope: 'homepage',
    label: 'Homepage',
    icon: '🏠',
    desc: 'Root /, /index.html, live homepage blocks & feed APIs.',
    paths: ['/', '/index.html', '/api/public/home-feed', '/api/home/feed', '/api/public/homepage-blocks', '/api/homepage/blocks', '/api/content/banner']
  },
  {
    scope: 'jobs',
    label: 'Jobs',
    icon: '💼',
    desc: '/jobs/ + 6 job sector routes & jobs bootstrap/list APIs.',
    paths: ['/jobs/', '/jobs/teaching/', '/jobs/odisha-govt/', '/jobs/central-govt/', '/jobs/district-walkin/', '/jobs/private/', '/jobs/apprenticeships/', '/api/public/jobs', '/api/public/jobs/list', '/api/public/jobs/bootstrap', '/api/public/jobs-hub']
  },
  {
    scope: 'exam-updates',
    label: 'Exam Updates',
    icon: '📝',
    desc: '/exam-updates/ dates, admit cards, answer keys & results.',
    paths: ['/exam-updates/', '/exam-updates/exam-dates/', '/exam-updates/admit-cards/', '/exam-updates/answer-keys/', '/exam-updates/results/', '/api/public/exams-hub', '/api/events/upcoming']
  },
  {
    scope: 'careers',
    label: 'Careers',
    icon: '🧭',
    desc: '/careers/ roadmaps, qualification paths & career APIs.',
    paths: ['/careers/', '/careers/by-qualification/', '/api/public/careers/bootstrap', '/api/public/careers/list', '/api/public/careers-hub']
  },
  {
    scope: 'schemes',
    label: 'Schemes',
    icon: '🏛️',
    desc: '/schemes/, eligibility checker, scholarship finder & APIs.',
    paths: ['/schemes/', '/schemes/eligibility-checker/', '/schemes/scholarship-finder/', '/api/public/schemes', '/api/public/schemes/list', '/api/public/schemes/bootstrap', '/api/public/scholarships-hub']
  },
  {
    scope: 'study-library',
    label: 'Study Library',
    icon: '📚',
    desc: '/study-library/ school desk, notes, GK, current affairs, syllabus & PYQs.',
    paths: ['/study-library/', '/study-library/school/', '/study-library/notes/', '/study-library/gk/', '/study-library/current-affairs/', '/study-library/syllabus/', '/study-library/pyqs/', '/study-library/share/', '/api/public/study-live', '/api/public/study/bootstrap', '/api/public/study-library/list']
  },
  {
    scope: 'utilities',
    label: 'Utilities',
    icon: '🛠️',
    desc: '/utilities/ 24 on-device tools, 30-district atlas, portals & calendar.',
    paths: ['/utilities/', '/utilities/odisha-atlas', '/utilities/govt-portals', '/utilities/calendar', '/utilities/helplines', '/api/public/utilities-live', '/api/public/odisha-hub']
  },
  {
    scope: 'community',
    label: 'Community',
    icon: '👥',
    desc: '/community/ forum, doubts, CBT shift reviews & channels.',
    paths: ['/community/', '/community/ask-doubt', '/community/exam-reviews', '/community/success-stories', '/community/channels', '/api/public/community-live', '/api/public/community/bootstrap', '/api/public/community/posts']
  },
  {
    scope: 'about',
    label: 'About & Legal',
    icon: 'ℹ️',
    desc: '/about/ charter, editorial policy, privacy, terms & grievance desk.',
    paths: ['/about/', '/about/editorial-policy', '/about/disclaimer', '/about/privacy-policy', '/about/terms', '/about/contact', '/about/advertise', '/api/public/about-live', '/api/public/about/bootstrap', '/api/public/about-overview']
  },
  {
    scope: 'lms',
    label: 'Student LMS',
    icon: '🎓',
    desc: 'LMS public catalog, candidate LMS feed & portal shell.',
    paths: ['/api/public/lms-live', '/api/candidate/lms-feed']
  },
  {
    scope: 'seo',
    label: 'SEO Redirects',
    icon: '🔗',
    desc: 'Edge redirect memo, /sitemap.xml, /feed.xml, /robots.txt & overrides.',
    paths: ['/sitemap.xml', '/feed.xml', '/rss.xml', '/robots.txt', '/api/public/seo-overrides', ...SEO_PUBLIC_PATHS]
  }
];

const AUDITED_ADMIN_ENDPOINTS = [
  '/api/admin/security-studio',
  '/api/admin/seo-studio',
  '/api/admin/lms-studio',
  '/api/admin/about-studio',
  '/api/admin/community-studio',
  '/api/admin/utilities-studio',
  '/api/admin/study-studio',
  '/api/admin/schemes-studio',
  '/api/admin/careers-studio',
  '/api/admin/exams-studio',
  '/api/admin/jobs-studio',
  '/api/admin/homepage-studio',
  '/api/admin/overview-live'
];

const DEFAULT_POLICIES = {
  session_ttl_hours: 12,
  admin_rate_limit_rpm: 120,
  public_read_only_maintenance: false,
  maintenance_banner: 'CS Odisha is in scheduled maintenance. Browsing works normally; submissions are paused briefly.',
  csp_enforcement_mode: 'strict-self',
  csrf_header_enforced: true,
  sw_admin_network_only: true,
  backup_retention_days: 30,
  updated_at: null,
  updated_by: 'System'
};

let schemaReady = null;
export async function ensureSecurityStudioSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS security_audit_log (
          id TEXT PRIMARY KEY,
          action_type TEXT NOT NULL,
          actor_label TEXT DEFAULT 'Admin',
          target_label TEXT DEFAULT '',
          detail_text TEXT DEFAULT '',
          status TEXT DEFAULT 'ok',
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS security_policies (
          policy_key TEXT PRIMARY KEY,
          policy_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS backup_snapshots (
          id TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          scope TEXT DEFAULT 'full_d1',
          tables_count INTEGER DEFAULT 0,
          rows_count INTEGER DEFAULT 0,
          size_bytes INTEGER DEFAULT 0,
          r2_key TEXT DEFAULT '',
          checksum_sha256 TEXT DEFAULT '',
          created_at TEXT NOT NULL
        )`)
      ]);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

async function logSecurityAudit(db, { actionType, actorLabel = 'Admin', targetLabel = '', detailText = '', status = 'ok' }) {
  if (!db) return null;
  const id = `sec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  await db.prepare(
    `INSERT INTO security_audit_log (id, action_type, actor_label, target_label, detail_text, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    id,
    String(actionType || 'ops').slice(0, 80),
    String(actorLabel || 'Admin').slice(0, 120),
    String(targetLabel || '').slice(0, 160),
    String(detailText || '').slice(0, 600),
    status === 'error' ? 'error' : (status === 'warn' ? 'warn' : 'ok'),
    nowIso
  ).run().catch(() => {});
  return { id, created_at: nowIso };
}

function classifyTable(name) {
  const known = BUCKET_A_TABLE_HUB[name];
  if (known) return known;
  if (/^job/.test(name)) return { hub: 'Jobs', tier: 'Bucket A' };
  if (/^exam/.test(name)) return { hub: 'Exam Updates', tier: 'Bucket A' };
  if (/^career/.test(name)) return { hub: 'Careers', tier: 'Bucket A' };
  if (/^scheme/.test(name)) return { hub: 'Schemes & Benefits', tier: 'Bucket A' };
  if (/^(study|informative|cso_current)/.test(name)) return { hub: 'Study Library', tier: 'Bucket A' };
  if (/^(odisha_|govt_|utilit)/.test(name)) return { hub: 'Utilities & Atlas', tier: 'Bucket A' };
  if (/^(community|urc_)/.test(name)) return { hub: 'Community', tier: 'Bucket A' };
  if (/^about_/.test(name)) return { hub: 'About & Legal', tier: 'Bucket A' };
  if (/^(lms_|candidate)/.test(name)) return { hub: 'Student LMS', tier: 'Bucket A' };
  if (/^seo_/.test(name)) return { hub: 'SEO & Redirects', tier: 'Config' };
  if (/^(security_|backup_|ops_|admin_|audit_)/.test(name)) return { hub: 'Security & Ops', tier: 'Ops' };
  return { hub: 'Core / Platform', tier: 'Core' };
}

async function getD1Inventory(db) {
  const rows = await safeAll(
    db,
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != '_cf_KV' ORDER BY name ASC`
  );
  const names = rows.map((r) => String(r.name || '')).filter((n) => VALID_TABLE_RE.test(n));
  const counts = await Promise.all(names.map(async (name) => {
    const r = await safeFirst(db, `SELECT COUNT(*) AS n FROM "${name}"`);
    const meta = classifyTable(name);
    return {
      name,
      rows: Number(r?.n || 0),
      hub: meta.hub,
      tier: meta.tier,
      isBucketA: meta.tier === 'Bucket A'
    };
  }));
  // Sort Bucket A tables with rows first, then alphabetical
  counts.sort((a, b) => {
    if (a.isBucketA !== b.isBucketA) return a.isBucketA ? -1 : 1;
    if (b.rows !== a.rows) return b.rows - a.rows;
    return a.name.localeCompare(b.name);
  });
  const totalRows = counts.reduce((s, t) => s + t.rows, 0);
  const bucketARows = counts.filter((t) => t.isBucketA).reduce((s, t) => s + t.rows, 0);
  return { tables: counts, tablesCount: counts.length, totalRows, bucketARows };
}

async function loadPolicies(env) {
  const [row, freeze] = await Promise.all([
    safeFirst(env.DB, "SELECT policy_json, updated_at FROM security_policies WHERE policy_key = 'guardrails'"),
    getReadOnlyFreezeState(env).catch(() => ({ enabled: false, banner: DEFAULT_POLICIES.maintenance_banner }))
  ]);
  const parsed = row ? parseJson(row.policy_json, {}) : {};
  return {
    ...DEFAULT_POLICIES,
    ...parsed,
    public_read_only_maintenance: Boolean(freeze?.enabled),
    maintenance_banner: String(freeze?.banner || parsed.maintenance_banner || DEFAULT_POLICIES.maintenance_banner),
    updated_at: row?.updated_at || parsed.updated_at || null
  };
}

async function loadLatestProbe(db) {
  const row = await safeFirst(db, "SELECT policy_json, updated_at FROM security_policies WHERE policy_key = 'latest_probe'");
  if (!row || !row.policy_json) return null;
  return parseJson(row.policy_json, null);
}

async function sha256Hex(uint8) {
  const digest = await crypto.subtle.digest('SHA-256', uint8);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function buildD1ExportArchive(db, scope = 'full_d1', label = 'On-demand export') {
  const cleanScope = ['full_d1', 'content_only', 'config_only'].includes(scope) ? scope : 'full_d1';
  const rawTables = await safeAll(
    db,
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC`
  );
  const candidateNames = rawTables
    .map((r) => String(r.name || ''))
    .filter((n) => VALID_TABLE_RE.test(n) && !SENSITIVE_SKIP_TABLES.has(n));

  const selectedNames = candidateNames.filter((n) => {
    if (cleanScope === 'content_only') return CONTENT_BACKUP_TABLES.has(n);
    if (cleanScope === 'config_only') return CONFIG_BACKUP_TABLES.has(n);
    return true;
  });

  const tablesData = {};
  let totalRows = 0;
  for (const name of selectedNames) {
    const rows = await safeAll(db, `SELECT * FROM "${name}" LIMIT 5000`);
    tablesData[name] = rows;
    totalRows += rows.length;
  }

  const createdAt = new Date().toISOString();
  const archive = {
    format: 'csodisha-d1-backup-v530',
    created_at: createdAt,
    scope: cleanScope,
    label: String(label || 'D1 Backup Snapshot').slice(0, 140),
    sw_cache_version: ACTIVE_SW_CACHE_VERSION,
    tables_count: selectedNames.length,
    rows_count: totalRows,
    tables: tablesData
  };

  const jsonText = JSON.stringify(archive, null, 2);
  const bytes = new TextEncoder().encode(jsonText);
  const checksum = await sha256Hex(bytes);

  return {
    scope: cleanScope,
    createdAt,
    tablesCount: selectedNames.length,
    rowsCount: totalRows,
    sizeBytes: bytes.byteLength,
    checksum,
    jsonText,
    archive
  };
}

async function runLiveSecurityProbe(request, env) {
  const origin = new URL(request.url).origin;
  const probedAt = new Date().toISOString();

  // 1. Probe live response headers on '/'
  const requiredHeaders = [
    { key: 'content-security-policy', label: 'Content-Security-Policy', expected: "default-src 'self'", critical: true },
    { key: 'strict-transport-security', label: 'Strict-Transport-Security', expected: 'max-age=', critical: false },
    { key: 'x-content-type-options', label: 'X-Content-Type-Options', expected: 'nosniff', critical: true },
    { key: 'referrer-policy', label: 'Referrer-Policy', expected: 'strict-origin-when-cross-origin', critical: true },
    { key: 'permissions-policy', label: 'Permissions-Policy', expected: 'camera=()', critical: true },
    { key: 'x-frame-options', label: 'X-Frame-Options', expected: 'SAMEORIGIN', critical: false }
  ];

  let homeStatus = 0;
  let homeLatencyMs = 0;
  const headerResults = [];
  const tHome = Date.now();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const homeRes = await fetch(`${origin}/`, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
    clearTimeout(timer);
    homeStatus = homeRes.status;
    homeLatencyMs = Math.max(1, Date.now() - tHome);
    for (const h of requiredHeaders) {
      const val = homeRes.headers.get(h.key) || '';
      const present = Boolean(val);
      const ok = present && (h.key === 'content-security-policy'
        ? val.includes("default-src 'self'") && !val.includes('unsafe-inline')
        : val.toLowerCase().includes(h.expected.toLowerCase()));
      headerResults.push({
        header: h.label,
        present,
        ok,
        critical: h.critical,
        value: val ? val.slice(0, 220) : 'Missing'
      });
    }
  } catch (err) {
    homeLatencyMs = Math.max(1, Date.now() - tHome);
    for (const h of requiredHeaders) {
      headerResults.push({
        header: h.label,
        present: false,
        ok: false,
        critical: h.critical,
        value: `Probe error: ${err?.message || 'timeout'}`
      });
    }
  }

  // 2. Verify unauthenticated HTTP 401 auth guards across all /api/admin/* Studio endpoints
  const endpointResults = await Promise.all(AUDITED_ADMIN_ENDPOINTS.map(async (path) => {
    const t0 = Date.now();
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(`${origin}${path}`, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'X-CSO-Security-Probe': '1' },
        signal: ctrl.signal
      });
      clearTimeout(timer);
      const ms = Math.max(1, Date.now() - t0);
      const guarded = res.status === 401 || res.status === 403;
      return { path, status: res.status, guarded, ms };
    } catch {
      return { path, status: 0, guarded: false, ms: Math.max(1, Date.now() - t0) };
    }
  }));

  // 3. Inspect /sw.js for version & /admin* + /api/* network-only rules
  let swCheck = {
    status: 0,
    ok: false,
    cacheVersion: '',
    matchesExpected: false,
    adminNetworkOnly: false,
    apiNetworkOnly: false,
    ms: 0
  };
  const tSw = Date.now();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const swRes = await fetch(`${origin}/sw.js`, { method: 'GET', signal: ctrl.signal });
    clearTimeout(timer);
    const swText = swRes.ok ? await swRes.text() : '';
    const m = swText.match(/CACHE_NAME\s*=\s*['"](cso-candidate-cache-v\d+)['"]/);
    const cacheVersion = m ? m[1] : '';
    const adminNetworkOnly = /pathname\.startsWith\(['"]\/admin['"]\)/.test(swText);
    const apiNetworkOnly = /pathname\.startsWith\(['"]\/api['"]\)/.test(swText) || /pathname\.startsWith\(['"]\/api\/['"]\)/.test(swText);
    swCheck = {
      status: swRes.status,
      ok: swRes.ok && adminNetworkOnly && apiNetworkOnly,
      cacheVersion: cacheVersion || 'unknown',
      matchesExpected: cacheVersion === ACTIVE_SW_CACHE_VERSION,
      adminNetworkOnly,
      apiNetworkOnly,
      ms: Math.max(1, Date.now() - tSw)
    };
  } catch {
    swCheck.ms = Math.max(1, Date.now() - tSw);
  }

  // Compute weighted Security & CSP Score (0-100)
  const headersPassing = headerResults.filter((h) => h.ok).length;
  const endpointsGuarded = endpointResults.filter((e) => e.guarded).length;
  const headerScore = Math.round((headersPassing / Math.max(1, headerResults.length)) * 40);
  const authScore = Math.round((endpointsGuarded / Math.max(1, endpointResults.length)) * 40);
  const swScore = (swCheck.adminNetworkOnly ? 10 : 0) + (swCheck.apiNetworkOnly ? 10 : 0);
  const securityScore = Math.min(100, headerScore + authScore + swScore);

  return {
    probedAt,
    origin,
    homeStatus,
    homeLatencyMs,
    securityScore,
    headersPassing,
    headersTotal: headerResults.length,
    endpointsGuarded,
    endpointsTotal: endpointResults.length,
    headers: headerResults,
    endpoints: endpointResults,
    sw: swCheck
  };
}

function computeBaselineScore(latestProbe, policies) {
  if (latestProbe && typeof latestProbe.securityScore === 'number') {
    return latestProbe.securityScore;
  }
  let score = 0;
  if (policies.csp_enforcement_mode === 'strict-self') score += 40;
  if (policies.csrf_header_enforced) score += 30;
  if (policies.sw_admin_network_only) score += 26;
  return Math.min(100, score);
}

export async function handleAdminSecurityStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  const actorLabel = String(actor.email || actor.username || actor.id || 'Admin').slice(0, 120);
  await ensureSecurityStudioSchema(env.DB);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const [inventory, snapshots, auditRows, auditTotalRow, policies, latestProbe] = await Promise.all([
      getD1Inventory(env.DB),
      safeAll(env.DB, 'SELECT * FROM backup_snapshots ORDER BY created_at DESC LIMIT 50'),
      safeAll(env.DB, 'SELECT * FROM security_audit_log ORDER BY created_at DESC LIMIT 120'),
      safeFirst(env.DB, 'SELECT COUNT(*) AS n FROM security_audit_log'),
      loadPolicies(env),
      loadLatestProbe(env.DB)
    ]);

    const r2Info = getBackupBucket(env);
    const securityScore = computeBaselineScore(latestProbe, policies);

    const kpis = {
      securityScore,
      swCacheVersion: ACTIVE_SW_CACHE_VERSION,
      d1TablesCount: inventory.tablesCount,
      totalD1Rows: inventory.totalRows,
      bucketARows: inventory.bucketARows,
      savedSnapshotsCount: snapshots.length,
      auditEventsCount: Number(auditTotalRow?.n || auditRows.length)
    };

    return json({
      ok: true,
      syncedAt: nowIso,
      swCacheVersion: ACTIVE_SW_CACHE_VERSION,
      r2: { bound: Boolean(r2Info.bucket), binding: r2Info.binding || 'Unbound' },
      cacheHubs: CACHE_SCOPE_HUBS.map((h) => ({
        scope: h.scope,
        label: h.label,
        icon: h.icon,
        desc: h.desc,
        pathCount: h.scope === 'all' ? (NAV_PUBLIC_PATHS.length + CONTENT_PUBLIC_PATHS.length + SETTINGS_PUBLIC_PATHS.length + SEO_PUBLIC_PATHS.length) : h.paths.length
      })),
      kpis,
      inventory: inventory.tables,
      snapshots,
      auditLog: auditRows,
      policies,
      latestProbe
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    // 1. PURGE EDGE CACHE
    if (action === 'purge_edge_cache') {
      const scope = String(body.scope || 'all').toLowerCase();
      const hubDef = CACHE_SCOPE_HUBS.find((h) => h.scope === scope);
      if (!hubDef) return json({ ok: false, error: `Unknown cache scope: ${scope}` }, 400);

      let result;
      if (scope === 'all') {
        result = await invalidateAllPublicCaches(request, SEO_PUBLIC_PATHS);
      } else {
        result = await invalidateEdgePaths(request, hubDef.paths);
      }

      const detail = scope === 'all'
        ? `Purged all public edge caches & isolate memos (${result.attempted || 0} routes targeted, ${result.invalidated || 0} edge entries evicted).`
        : `Purged ${hubDef.label} edge cache (${hubDef.paths.length} routes targeted, ${result.invalidated || 0} edge entries evicted).`;

      await logSecurityAudit(env.DB, {
        actionType: 'purge_edge_cache',
        actorLabel,
        targetLabel: hubDef.label,
        detailText: detail,
        status: result.ok ? 'ok' : 'warn'
      });

      return json({
        ok: true,
        scope,
        label: hubDef.label,
        attempted: result.attempted || hubDef.paths.length,
        invalidated: result.invalidated || 0,
        purgedAt: nowIso
      }, 200, { 'X-CSO-Cache-Purged': '1' });
    }

    // 2. RUN LIVE SECURITY PROBE
    if (action === 'run_security_probe') {
      const probe = await runLiveSecurityProbe(request, env);
      await env.DB.prepare(
        `INSERT INTO security_policies (policy_key, policy_json, updated_at)
         VALUES ('latest_probe', ?, ?)
         ON CONFLICT(policy_key) DO UPDATE SET policy_json = excluded.policy_json, updated_at = excluded.updated_at`
      ).bind(JSON.stringify(probe), nowIso).run().catch(() => {});

      const status = probe.securityScore >= 90 ? 'ok' : (probe.securityScore >= 70 ? 'warn' : 'error');
      await logSecurityAudit(env.DB, {
        actionType: 'run_security_probe',
        actorLabel,
        targetLabel: probe.origin,
        detailText: `Score ${probe.securityScore}/100 · Headers ${probe.headersPassing}/${probe.headersTotal} · 401 Guards ${probe.endpointsGuarded}/${probe.endpointsTotal} · SW ${probe.sw.cacheVersion} (admin=${probe.sw.adminNetworkOnly}, api=${probe.sw.apiNetworkOnly})`,
        status
      });

      return json({ ok: true, probe });
    }

    // 3. SAVE SECURITY POLICIES
    if (action === 'save_security_policies') {
      const p = body.policies || body;
      const ttl = Math.max(1, Math.min(168, Number(p.session_ttl_hours) || 12));
      const rpm = Math.max(10, Math.min(2000, Number(p.admin_rate_limit_rpm) || 120));
      const retention = Math.max(7, Math.min(365, Number(p.backup_retention_days) || 30));
      const maintenance = Boolean(p.public_read_only_maintenance);
      const banner = String(p.maintenance_banner || DEFAULT_POLICIES.maintenance_banner).replace(/[<>]/g, '').trim().slice(0, 260);
      const cspMode = ['strict-self', 'strict-report'].includes(String(p.csp_enforcement_mode)) ? String(p.csp_enforcement_mode) : 'strict-self';

      const saved = {
        session_ttl_hours: ttl,
        admin_rate_limit_rpm: rpm,
        public_read_only_maintenance: maintenance,
        maintenance_banner: banner || DEFAULT_POLICIES.maintenance_banner,
        csp_enforcement_mode: cspMode,
        csrf_header_enforced: true,
        sw_admin_network_only: true,
        backup_retention_days: retention,
        updated_at: nowIso,
        updated_by: actorLabel
      };

      await env.DB.prepare(
        `INSERT INTO security_policies (policy_key, policy_json, updated_at)
         VALUES ('guardrails', ?, ?)
         ON CONFLICT(policy_key) DO UPDATE SET policy_json = excluded.policy_json, updated_at = excluded.updated_at`
      ).bind(JSON.stringify(saved), nowIso).run();

      // Sync real Emergency Read-Only Maintenance state in ops-sentinel
      await setReadOnlyFreezeState(env, {
        enabled: maintenance,
        reason: maintenance ? 'Enabled from Security, Cache & Backups Studio' : '',
        banner: saved.maintenance_banner,
        actorEmail: actorLabel
      }).catch(() => {});

      await invalidateAllPublicCaches(request).catch(() => {});

      await logSecurityAudit(env.DB, {
        actionType: 'save_security_policies',
        actorLabel,
        targetLabel: 'Security & Ops Policies',
        detailText: `TTL=${ttl}h · RateLimit=${rpm}rpm · ReadOnlyMaintenance=${maintenance ? 'ON' : 'OFF'} · CSP=${cspMode} · Retention=${retention}d`,
        status: maintenance ? 'warn' : 'ok'
      });

      return json({ ok: true, policies: saved });
    }

    // 4. CREATE D1 -> R2 BACKUP SNAPSHOT
    if (action === 'create_d1_backup') {
      const r2Info = getBackupBucket(env);
      if (!r2Info.bucket) {
        return json({ ok: false, error: 'R2 backup bucket (MEDIA / CSO_FILES) is not bound in this Worker environment.' }, 500);
      }
      const scope = ['full_d1', 'content_only', 'config_only'].includes(String(body.scope || '')) ? String(body.scope) : 'full_d1';
      const label = String(body.label || `Manual ${scope} backup (${nowIso.slice(0, 10)})`).trim().slice(0, 140);

      const dump = await buildD1ExportArchive(env.DB, scope, label);
      const snapId = `bkp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const stamp = nowIso.replace(/[:.]/g, '-').slice(0, 19);
      const r2Key = `backups/d1-${scope}-${stamp}-${snapId.slice(-5)}.json`;

      await r2Info.bucket.put(r2Key, dump.jsonText, {
        httpMetadata: { contentType: 'application/json; charset=utf-8' },
        customMetadata: {
          snapshot_id: snapId,
          scope,
          label,
          sha256: dump.checksum,
          tables_count: String(dump.tablesCount),
          rows_count: String(dump.rowsCount)
        }
      });

      await env.DB.prepare(
        `INSERT INTO backup_snapshots (id, label, scope, tables_count, rows_count, size_bytes, r2_key, checksum_sha256, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        snapId, label, scope, dump.tablesCount, dump.rowsCount, dump.sizeBytes, r2Key, dump.checksum, nowIso
      ).run();

      const snapshot = {
        id: snapId,
        label,
        scope,
        tables_count: dump.tablesCount,
        rows_count: dump.rowsCount,
        size_bytes: dump.sizeBytes,
        r2_key: r2Key,
        checksum_sha256: dump.checksum,
        created_at: nowIso
      };

      await logSecurityAudit(env.DB, {
        actionType: 'create_d1_backup',
        actorLabel,
        targetLabel: r2Key,
        detailText: `Saved "${label}" (${scope}) — ${dump.tablesCount} tables, ${dump.rowsCount} rows, ${dump.sizeBytes} bytes, SHA-256 ${dump.checksum.slice(0, 16)}… to ${r2Info.binding}`,
        status: 'ok'
      });

      return json({ ok: true, snapshot, r2Binding: r2Info.binding });
    }

    // 5. DOWNLOAD BACKUP SNAPSHOT FROM R2
    if (action === 'download_backup') {
      const id = String(body.id || '').trim();
      if (!id) return json({ ok: false, error: 'Missing snapshot id' }, 400);
      const snap = await safeFirst(env.DB, 'SELECT * FROM backup_snapshots WHERE id = ?', [id]);
      if (!snap) return json({ ok: false, error: 'Backup snapshot not found' }, 404);

      const r2Info = getBackupBucket(env);
      if (!r2Info.bucket) return json({ ok: false, error: 'R2 bucket unavailable' }, 500);
      const obj = await r2Info.bucket.get(snap.r2_key);
      if (!obj) return json({ ok: false, error: `R2 object not found: ${snap.r2_key}` }, 404);

      const payloadText = await obj.text();
      const filename = String(snap.r2_key || `csodisha-${snap.id}.json`).split('/').pop();

      await logSecurityAudit(env.DB, {
        actionType: 'download_backup',
        actorLabel,
        targetLabel: snap.r2_key,
        detailText: `Downloaded backup snapshot "${snap.label}" (${snap.rows_count} rows, ${snap.size_bytes} bytes).`,
        status: 'ok'
      });

      return json({ ok: true, snapshot: snap, filename, payloadText });
    }

    // 6. DELETE BACKUP SNAPSHOT (R2 object + backup_snapshots metadata ONLY)
    if (action === 'delete_backup') {
      const id = String(body.id || '').trim();
      if (!id) return json({ ok: false, error: 'Missing snapshot id' }, 400);
      const snap = await safeFirst(env.DB, 'SELECT * FROM backup_snapshots WHERE id = ?', [id]);
      if (!snap) return json({ ok: false, error: 'Backup snapshot not found' }, 404);

      const r2Info = getBackupBucket(env);
      if (r2Info.bucket && snap.r2_key) {
        await r2Info.bucket.delete(snap.r2_key).catch(() => {});
      }
      await env.DB.prepare('DELETE FROM backup_snapshots WHERE id = ?').bind(id).run();

      await logSecurityAudit(env.DB, {
        actionType: 'delete_backup',
        actorLabel,
        targetLabel: snap.r2_key || id,
        detailText: `Removed backup snapshot "${snap.label}" from R2 Vault & metadata index (zero Bucket A tables touched).`,
        status: 'warn'
      });

      return json({ ok: true, deletedId: id });
    }

    // 7. EXPORT LIVE D1 JSON ON-DEMAND (WITHOUT SAVING TO R2)
    if (action === 'export_live_d1_json') {
      const scope = ['full_d1', 'content_only', 'config_only'].includes(String(body.scope || '')) ? String(body.scope) : 'full_d1';
      const dump = await buildD1ExportArchive(env.DB, scope, `On-demand live D1 JSON (${scope})`);
      const filename = `csodisha-live-${scope}-${nowIso.slice(0, 10)}.json`;

      await logSecurityAudit(env.DB, {
        actionType: 'export_live_d1_json',
        actorLabel,
        targetLabel: filename,
        detailText: `Generated on-demand ${scope} D1 JSON export — ${dump.tablesCount} tables, ${dump.rowsCount} rows, ${dump.sizeBytes} bytes, SHA-256 ${dump.checksum.slice(0, 16)}…`,
        status: 'ok'
      });

      return json({
        ok: true,
        filename,
        scope: dump.scope,
        tables_count: dump.tablesCount,
        rows_count: dump.rowsCount,
        size_bytes: dump.sizeBytes,
        checksum_sha256: dump.checksum,
        payloadText: dump.jsonText
      });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

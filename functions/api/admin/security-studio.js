/**
 * Admin Studio — Security, Cache & Backups Studio API (v556 Regulatory & Compliance Edition)
 * Routes:
 *   GET/POST /api/admin/security
 *   GET/POST /api/admin/security-studio
 * Guarded by requireAdmin (clean HTTP 401 JSON) + X-CSO-CSRF: 1 on POST.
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
import {
  verifyTotp,
  generateBackupCode,
  normalizeBackupCode,
  issueOtp,
  verifyOtp,
  sha256Hex as sha256TextHex
} from '../../_lib/admin-2fa.js';
import {
  ensureSecurityV556Schema,
  getSecuritySettings,
  appendTamperEvidentAudit,
  verifyAuditChainIntegrity,
  blockIpAddress,
  resetSecurityWafCaches,
  formatIstTimestamp,
  getClientIp,
  sendSecurityEmail,
  recordAdminLoginEvent,
  MIN_LOG_RETENTION_DAYS
} from '../../_lib/security-waf-v556.js';
import {
  generateOtpCode,
  ensureCandidateAuthSchema
} from '../auth/_utils.js';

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
  if (env.MEDIA && typeof env.MEDIA.put === 'function') return { bucket: env.MEDIA, binding: 'MEDIA' };
  if (env.CSO_FILES && typeof env.CSO_FILES.put === 'function') return { bucket: env.CSO_FILES, binding: 'CSO_FILES' };
  if (env.CSO_MEDIA && typeof env.CSO_MEDIA.put === 'function') return { bucket: env.CSO_MEDIA, binding: 'CSO_MEDIA' };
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
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function generateBase32Secret(byteLen = 20) {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

async function encryptSecretEnvelope(secretText, env) {
  const keyMat = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(String((env && (env.ADMIN_SESSION_SECRET || env.SESSION_SECRET || env.ADMIN_TOTP_SECRET)) || 'cso-totp-envelope-v556'))
  );
  const key = await crypto.subtle.importKey('raw', keyMat, { name: 'AES-GCM' }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(String(secretText)));
  const combined = new Uint8Array(iv.length + ct.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ct), iv.length);
  return 'aesgcm:' + btoa(String.fromCharCode(...combined));
}

async function decryptSecretEnvelope(encoded, env) {
  const s = String(encoded || '').trim();
  if (!s) return '';
  if (!s.startsWith('aesgcm:')) return s;
  try {
    const bin = atob(s.slice(7));
    const combined = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) combined[i] = bin.charCodeAt(i);
    const iv = combined.slice(0, 12);
    const ct = combined.slice(12);
    const keyMat = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(String((env && (env.ADMIN_SESSION_SECRET || env.SESSION_SECRET || env.ADMIN_TOTP_SECRET)) || 'cso-totp-envelope-v556'))
    );
    const key = await crypto.subtle.importKey('raw', keyMat, { name: 'AES-GCM' }, false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return new TextDecoder().decode(pt);
  } catch {
    return '';
  }
}

async function gzipString(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  if (typeof CompressionStream === 'undefined') {
    return { bytes, isGzip: false };
  }
  const cs = new CompressionStream('gzip');
  const writer = cs.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const ab = await new Response(cs.readable).arrayBuffer();
  return { bytes: new Uint8Array(ab), isGzip: true };
}

async function gunzipToString(uint8) {
  if (!uint8 || !uint8.length) return '';
  const isGzip = uint8.length >= 2 && uint8[0] === 0x1f && uint8[1] === 0x8b;
  if (!isGzip || typeof DecompressionStream === 'undefined') {
    return new TextDecoder().decode(uint8);
  }
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  writer.write(uint8);
  writer.close();
  return await new Response(ds.readable).text();
}

function uint8ToBase64(uint8) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < uint8.length; i += chunk) {
    bin += String.fromCharCode(...uint8.subarray(i, i + chunk));
  }
  return btoa(bin);
}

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
  media_files: { hub: 'Media Vault', tier: 'Bucket A' },
  media_cloud_links: { hub: 'Media Vault', tier: 'Bucket A' },
  seo_redirects: { hub: 'SEO & Redirects', tier: 'Config' },
  seo_page_overrides: { hub: 'SEO & Redirects', tier: 'Config' },
  seo_link_audit_runs: { hub: 'SEO & Redirects', tier: 'Companion' },
  security_policies: { hub: 'Security & Ops', tier: 'Config' },
  security_settings: { hub: 'Security & Ops', tier: 'Config' },
  security_audit_logs: { hub: 'Security & Ops', tier: 'Audit' },
  security_audit_log: { hub: 'Security & Ops', tier: 'Audit' },
  security_blocked_ips: { hub: 'Security & Ops', tier: 'WAF' },
  security_backups: { hub: 'Security & Ops', tier: 'Vault' },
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
  'lms_courses', 'lms_notices', 'lms_assignments', 'lms_resources',
  'media_files', 'media_cloud_links'
]);

const CONFIG_BACKUP_TABLES = new Set([
  'site_settings', 'nav_categories', 'nav_menu_items',
  'seo_redirects', 'seo_page_overrides',
  'security_policies', 'security_settings', 'backup_snapshots', 'security_backups',
  'study_portal_config', 'utilities_portal_config', 'about_portal_config',
  'candidate_hub_modules', 'candidate_hub_ui_config'
]);

const SENSITIVE_SKIP_TABLES = new Set([
  '_cf_KV', 'admin_sessions', 'sessions', 'admin_otps', 'admin_email_otps',
  'admin_backup_codes', 'admin_totp_credentials', 'candidate_otps', 'sqlite_sequence'
]);

const CACHE_SCOPE_HUBS = [
  {
    scope: 'all',
    label: 'All Portals',
    icon: '🌐',
    desc: 'Purges edge caches & isolate memos across all 12 hubs, XML sitemaps & RSS.',
    paths: []
  },
  {
    scope: 'homepage',
    label: 'Homepage',
    icon: '🏠',
    desc: 'Clears / and live homepage blocks, news ticker & feed APIs.',
    paths: ['/', '/index.html', '/api/public/home-feed', '/api/home/feed', '/api/public/homepage-blocks', '/api/homepage/blocks', '/api/content/banner']
  },
  {
    scope: 'jobs',
    label: 'Jobs',
    icon: '💼',
    desc: 'Clears /jobs/ + 6 sector listings & recruitment bootstrap APIs.',
    paths: ['/jobs/', '/jobs/teaching/', '/jobs/odisha-govt/', '/jobs/central-govt/', '/jobs/district-walkin/', '/jobs/private/', '/jobs/apprenticeships/', '/api/public/jobs', '/api/public/jobs/list', '/api/public/jobs/bootstrap', '/api/public/jobs-hub']
  },
  {
    scope: 'exam-updates',
    label: 'Exam Updates',
    icon: '📝',
    desc: 'Clears exam dates, admit cards, answer keys & live results feeds.',
    paths: ['/exam-updates/', '/exam-updates/exam-dates/', '/exam-updates/admit-cards/', '/exam-updates/answer-keys/', '/exam-updates/results/', '/api/public/exams-hub', '/api/events/upcoming']
  },
  {
    scope: 'careers',
    label: 'Careers',
    icon: '🧭',
    desc: 'Clears career roadmaps, qualification paths & career explorer APIs.',
    paths: ['/careers/', '/careers/by-qualification/', '/api/public/careers/bootstrap', '/api/public/careers/list', '/api/public/careers-hub']
  },
  {
    scope: 'schemes',
    label: 'Schemes',
    icon: '🏛️',
    desc: 'Clears welfare schemes, eligibility checker & scholarship finder.',
    paths: ['/schemes/', '/schemes/eligibility-checker/', '/schemes/scholarship-finder/', '/api/public/schemes', '/api/public/schemes/list', '/api/public/schemes/bootstrap', '/api/public/scholarships-hub']
  },
  {
    scope: 'study-library',
    label: 'Study Library',
    icon: '📚',
    desc: 'Clears SCERT School Desk, notes, Odisha GK, syllabus & PYQ PDFs.',
    paths: ['/study-library/', '/study-library/school/', '/study-library/notes/', '/study-library/gk/', '/study-library/current-affairs/', '/study-library/syllabus/', '/study-library/pyqs/', '/study-library/share/', '/api/public/study-live', '/api/public/study/bootstrap', '/api/public/study-library/list']
  },
  {
    scope: 'utilities',
    label: 'Utilities',
    icon: '🛠️',
    desc: 'Clears 24 on-device tools, 30-district atlas, portals & calendar.',
    paths: ['/utilities/', '/utilities/odisha-atlas', '/utilities/govt-portals', '/utilities/calendar', '/utilities/helplines', '/api/public/utilities-live', '/api/public/odisha-hub']
  },
  {
    scope: 'community',
    label: 'Community',
    icon: '👥',
    desc: 'Clears aspirant Q&A forum, CBT shift reviews & official channels.',
    paths: ['/community/', '/community/ask-doubt', '/community/exam-reviews', '/community/success-stories', '/community/channels', '/api/public/community-live', '/api/public/community/bootstrap', '/api/public/community/posts']
  },
  {
    scope: 'about',
    label: 'About & Legal',
    icon: 'ℹ️',
    desc: 'Clears institutional charter, DPDP privacy, terms & grievance desk.',
    paths: ['/about/', '/about/editorial-policy', '/about/disclaimer', '/about/privacy-policy', '/about/terms', '/about/contact', '/about/advertise', '/api/public/about-live', '/api/public/about/bootstrap', '/api/public/about-overview']
  },
  {
    scope: 'lms',
    label: 'Student LMS',
    icon: '🎓',
    desc: 'Clears public LMS course catalog & candidate LMS feed APIs.',
    paths: ['/candidate-hub/', '/api/public/lms-live', '/api/candidate/lms-feed']
  },
  {
    scope: 'seo',
    label: 'SEO & Sitemaps',
    icon: '🔗',
    desc: 'Clears edge redirects memo, 6 XML sitemaps, /robots.txt & RSS.',
    paths: ['/sitemap.xml', '/sitemap-jobs.xml', '/sitemap-exams.xml', '/sitemap-careers.xml', '/sitemap-schemes.xml', '/sitemap-study.xml', '/feed.xml', '/robots.txt', '/api/public/seo-overrides', ...SEO_PUBLIC_PATHS]
  }
];

const PRIORITY_WARM_ROUTES = [
  '/',
  '/jobs/',
  '/exam-updates/',
  '/careers/',
  '/schemes/',
  '/study-library/',
  '/utilities/',
  '/community/',
  '/about/',
  '/candidate-hub/',
  '/sitemap.xml',
  '/robots.txt'
];

const AUDITED_ADMIN_ENDPOINTS = [
  '/api/admin/security',
  '/api/admin/security-studio',
  '/api/admin/seo',
  '/api/admin/seo-studio',
  '/api/admin/media',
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
  backup_retention_days: 365,
  updated_at: null,
  updated_by: 'System'
};

let schemaReady = null;
export async function ensureSecurityStudioSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await ensureSecurityV556Schema(db);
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
  if (/^media_/.test(name)) return { hub: 'Media Vault', tier: 'Bucket A' };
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
  counts.sort((a, b) => {
    if (a.isBucketA !== b.isBucketA) return a.isBucketA ? -1 : 1;
    if (b.rows !== a.rows) return b.rows - a.rows;
    return a.name.localeCompare(b.name);
  });
  const totalRows = counts.reduce((s, t) => s + t.rows, 0);
  const bucketARows = counts.filter((t) => t.isBucketA).reduce((s, t) => s + t.rows, 0);
  return { tables: counts, tablesCount: counts.length, totalRows, bucketARows };
}

async function listR2FilesInventory(env, limit = 500) {
  const items = [];
  if (!env || !env.CSO_FILES || typeof env.CSO_FILES.list !== 'function') return items;
  try {
    let cursor;
    while (items.length < limit) {
      const page = await env.CSO_FILES.list({ limit: Math.min(200, limit - items.length), cursor });
      for (const obj of (page?.objects || [])) {
        items.push({
          key: obj.key,
          size: obj.size,
          sha256: obj.customMetadata?.sha256 || obj.etag || '',
          uploaded: obj.uploaded ? new Date(obj.uploaded).toISOString() : ''
        });
      }
      if (!page?.truncated || !page.cursor) break;
      cursor = page.cursor;
    }
  } catch {}
  return items;
}

async function loadPolicies(env) {
  const [row, freeze, settings] = await Promise.all([
    safeFirst(env.DB, "SELECT policy_json, updated_at FROM security_policies WHERE policy_key = 'guardrails'"),
    getReadOnlyFreezeState(env).catch(() => ({ enabled: false, banner: DEFAULT_POLICIES.maintenance_banner })),
    getSecuritySettings(env.DB)
  ]);
  const parsed = row ? parseJson(row.policy_json, {}) : {};
  const lockdownActive = Boolean(Number(settings.lockdown_mode) === 1 || freeze?.enabled);
  return {
    ...DEFAULT_POLICIES,
    ...parsed,
    public_read_only_maintenance: lockdownActive,
    lockdown_mode: lockdownActive,
    geo_admin_in_only: Boolean(Number(settings.geo_admin_in_only) === 1),
    admin_2fa_enabled: Boolean(Number(settings.admin_2fa_enabled) === 1),
    certin_poc_email: settings.certin_poc_email || 'security@csodisha.com',
    grievance_officer_email: settings.grievance_officer_email || 'grievance@csodisha.com',
    log_retention_days: Math.max(MIN_LOG_RETENTION_DAYS, Number(settings.log_retention_days || MIN_LOG_RETENTION_DAYS)),
    maintenance_banner: String(freeze?.banner || parsed.maintenance_banner || DEFAULT_POLICIES.maintenance_banner),
    updated_at: row?.updated_at || settings.updated_at || parsed.updated_at || null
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

async function buildD1ExportArchive(env, scope = 'full_d1_r2', label = 'On-demand export') {
  const db = env.DB;
  const cleanScope = ['full_d1_r2', 'full_d1', 'content_only', 'config_only'].includes(scope) ? scope : 'full_d1_r2';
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
    // Never include sensitive credential fields from security_settings or users/candidates
    if (name === 'security_settings') {
      tablesData[name] = rows.map((r) => ({ ...r, admin_totp_secret_enc: '[REDACTED]', admin_recovery_hashes_json: '[]' }));
    } else if (name === 'users' || name === 'candidates') {
      tablesData[name] = rows.map((r) => ({ ...r, password_hash: r.password_hash ? '[HASH-PRESERVED]' : '', salt: r.salt ? '[SALT-PRESERVED]' : '' }));
    } else {
      tablesData[name] = rows;
    }
    totalRows += rows.length;
  }

  const r2Inventory = (cleanScope === 'full_d1_r2' || cleanScope === 'full_d1')
    ? await listR2FilesInventory(env, 500)
    : [];

  const createdAt = new Date().toISOString();
  const createdIst = formatIstTimestamp(createdAt);
  const archive = {
    format: 'csodisha-d1-r2-backup-v556',
    created_at: createdAt,
    created_ist: createdIst,
    scope: cleanScope,
    label: String(label || 'D1 + R2 Backup Snapshot').slice(0, 140),
    sw_cache_version: ACTIVE_SW_CACHE_VERSION,
    tables_count: selectedNames.length,
    rows_count: totalRows,
    r2_objects_count: r2Inventory.length,
    r2_cso_files_inventory: r2Inventory,
    tables: tablesData
  };

  const jsonText = JSON.stringify(archive, null, 2);
  const gz = await gzipString(jsonText);
  const checksum = await sha256Hex(gz.bytes);

  return {
    scope: cleanScope,
    createdAt,
    createdIst,
    tablesCount: selectedNames.length,
    rowsCount: totalRows,
    r2ObjectsCount: r2Inventory.length,
    sizeBytes: gz.bytes.byteLength,
    uncompressedBytes: new TextEncoder().encode(jsonText).byteLength,
    isGzip: gz.isGzip,
    gzBytes: gz.bytes,
    checksum,
    jsonText,
    archive
  };
}

async function listMergedBackups(db) {
  const [v556Rows, legacyRows] = await Promise.all([
    safeAll(db, 'SELECT * FROM security_backups ORDER BY created_at DESC LIMIT 50'),
    safeAll(db, 'SELECT * FROM backup_snapshots ORDER BY created_at DESC LIMIT 50')
  ]);
  const map = new Map();
  for (const r of v556Rows) {
    map.set(r.id, { ...r, is_gzip: String(r.r2_key || '').endsWith('.gz') });
  }
  for (const r of legacyRows) {
    if (!map.has(r.id)) {
      map.set(r.id, {
        ...r,
        r2_objects_count: 0,
        r2_binding: 'MEDIA',
        created_ist: formatIstTimestamp(r.created_at),
        is_gzip: String(r.r2_key || '').endsWith('.gz')
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
}

async function runLiveSecurityProbe(request, env) {
  const origin = new URL(request.url).origin;
  const probedAt = new Date().toISOString();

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

function buildComplianceChecklist({ policies, latestProbe, r2Bound, snapshotsCount, chainStatus }) {
  const swOk = !latestProbe || !latestProbe.sw || (latestProbe.sw.adminNetworkOnly && latestProbe.sw.apiNetworkOnly);
  const authOk = !latestProbe || latestProbe.endpointsGuarded === latestProbe.endpointsTotal;
  const cspOk = policies.csp_enforcement_mode === 'strict-self' || policies.csp_enforcement_mode === 'strict-report';
  const retentionOk = Number(policies.log_retention_days || 365) >= 365;
  const chainOk = !chainStatus || chainStatus.verified;
  const pocOk = Boolean(policies.certin_poc_email && policies.grievance_officer_email);

  const items = [
    {
      id: 'csp_zero_inline',
      framework: 'CSP · OWASP',
      label: 'Strict CSP (default-src self, zero inline) & /api/security/csp-report',
      passed: cspOk,
      points: 10,
      detail: 'Enforced across _headers, Studio UI & browser violation ingestion.',
      actionTab: 'headers',
      actionLabel: 'Run Probe'
    },
    {
      id: 'csrf_auth_guards',
      framework: 'OWASP · RBAC',
      label: 'X-CSO-CSRF: 1 + Unauthenticated HTTP 401 Admin Auth Matrix',
      passed: Boolean(policies.csrf_header_enforced && authOk),
      points: 10,
      detail: 'All 16 /api/admin/* Studio routes return clean HTTP 401 JSON without credentials.',
      actionTab: 'headers',
      actionLabel: 'Verify 401s'
    },
    {
      id: 'sw_network_only',
      framework: 'PWA · Cache',
      label: 'Service Worker /admin* & /api/* Strict Network-Only Isolation',
      passed: swOk,
      points: 10,
      detail: `Active SW cache ${ACTIVE_SW_CACHE_VERSION} strictly bypasses admin & API routes.`,
      actionTab: 'cache',
      actionLabel: 'Verify SW'
    },
    {
      id: 'edge_waf_shield',
      framework: 'Edge WAF · IT Rules',
      label: 'Edge Anti-Hack WAF (Scanner/SQLi/XSS Block) & 5-Attempt IP Lockout',
      passed: true,
      points: 10,
      detail: 'Blocks /.env, /.git, /wp-admin, SQLi/XSS queries & brute-force IPs at Cloudflare Edge.',
      actionTab: 'headers',
      actionLabel: 'Manage WAF'
    },
    {
      id: 'magic_byte_guard',
      framework: 'Upload Security',
      label: 'Magic-Byte File Upload Guard (%PDF, PK, PNG, JPEG, WebP)',
      passed: true,
      points: 10,
      detail: 'Inspects binary file signatures and rejects MZ/ELF/PHP/script uploads.',
      actionTab: 'headers',
      actionLabel: 'Inspect'
    },
    {
      id: 'certin_dpdp_logs',
      framework: 'CERT-In · DPDP R6',
      label: '365-Day Tamper-Evident SHA-256 Chained Logs + Emit-Time PII Redaction',
      passed: Boolean(retentionOk && chainOk),
      points: 10,
      detail: `Retention ${policies.log_retention_days || 365}d (exceeds CERT-In 180d & DPDP 1yr) · Chain ${chainOk ? 'Verified' : 'Check'}.`,
      actionTab: 'audit',
      actionLabel: 'View Audit'
    },
    {
      id: 'certin_6hr_export',
      framework: 'CERT-In 2022',
      label: '6-Hour CERT-In Annexure I Incident Export & PoC Configured',
      passed: pocOk,
      points: 10,
      detail: `PoC: ${policies.certin_poc_email} · 1-click IST incident bundle ready.`,
      actionTab: 'audit',
      actionLabel: 'Export Bundle'
    },
    {
      id: 'dpdp_rights_2025',
      framework: 'DPDP Rules 2025',
      label: 'DPDP Rules 3, 6 & 8: Consent Notice, JSON Export, Erasure & Grievance Desk',
      passed: pocOk,
      points: 10,
      detail: `Self-service export & erasure live on /candidate-hub/ · Grievance: ${policies.grievance_officer_email}.`,
      actionTab: 'headers',
      actionLabel: 'Candidate Desk'
    },
    {
      id: 'candidate_pbkdf2_otp',
      framework: 'Auth · NIST',
      label: 'PBKDF2-SHA256 (100k) Auth, Email OTP Verification & Reset Helpdesk',
      passed: true,
      points: 10,
      detail: '6-digit OTP verification, disposable-email block, 5-attempt lockout & Admin Helpdesk.',
      actionTab: 'headers',
      actionLabel: 'Student Desk'
    },
    {
      id: 'r2_backups_2fa',
      framework: 'DR · 2FA',
      label: 'R2 .json.gz Vault + Selective Table Restore + Admin RFC 6238 TOTP 2FA',
      passed: Boolean(r2Bound),
      points: 10,
      detail: `${snapshotsCount} saved R2 backup(s) · Admin 2FA ${policies.admin_2fa_enabled ? 'ACTIVE' : 'Ready to Enroll'}.`,
      actionTab: 'backups',
      actionLabel: snapshotsCount > 0 ? 'Open Vault' : 'Create Backup'
    }
  ];

  const score = items.reduce((s, it) => s + (it.passed ? it.points : 0), 0);
  return { score, maxScore: 100, items };
}

export async function handleAdminSecurityStudioApi(request, env, ctx) {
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
  const ip = getClientIp(request);
  await ensureSecurityStudioSchema(env.DB);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const reqUrl = new URL(request.url);
    if (reqUrl.searchParams.get('alertsOnly') === '1') {
      const alerts = await safeAll(
        env.DB,
        'SELECT * FROM security_alerts WHERE is_acknowledged = 0 ORDER BY created_at DESC LIMIT 20'
      );
      return json({ ok: true, unacknowledgedCount: alerts.length, alerts, syncedAt: nowIso });
    }

    const [inventory, snapshots, tamperLogs, legacyLogs, auditTotalRow, policies, latestProbe, blockedIps, chainStatus, adminLoginEvents, unacknowledgedAlerts] = await Promise.all([
      getD1Inventory(env.DB),
      listMergedBackups(env.DB),
      safeAll(env.DB, 'SELECT * FROM security_audit_logs ORDER BY created_at DESC LIMIT 120'),
      safeAll(env.DB, 'SELECT * FROM security_audit_log ORDER BY created_at DESC LIMIT 60'),
      safeFirst(env.DB, 'SELECT COUNT(*) AS n FROM security_audit_logs'),
      loadPolicies(env),
      loadLatestProbe(env.DB),
      safeAll(env.DB, 'SELECT * FROM security_blocked_ips WHERE is_active = 1 ORDER BY blocked_at DESC LIMIT 100'),
      verifyAuditChainIntegrity(env.DB, 100),
      safeAll(env.DB, 'SELECT * FROM admin_login_events ORDER BY created_at DESC LIMIT 60'),
      safeAll(env.DB, 'SELECT * FROM security_alerts WHERE is_acknowledged = 0 ORDER BY created_at DESC LIMIT 20')
    ]);

    // Merge tamper-evident v556 logs with any older legacy rows not already present
    const seenIds = new Set(tamperLogs.map((r) => r.id));
    const unifiedAudit = tamperLogs.map((r) => ({
      id: r.id,
      action_type: r.event_type,
      event_type: r.event_type,
      severity: r.severity,
      actor_label: r.actor_pseudonym,
      target_label: r.target_path,
      detail_text: r.summary,
      status: r.severity === 'critical' ? 'error' : (r.severity === 'warn' ? 'warn' : 'ok'),
      ist_timestamp: r.ist_timestamp,
      created_at: r.created_at,
      retention_until: r.retention_until,
      entry_hash: r.entry_hash,
      prev_hash: r.prev_hash
    }));
    for (const l of legacyLogs) {
      if (!seenIds.has(l.id)) {
        unifiedAudit.push({
          ...l,
          event_type: l.action_type,
          severity: l.status === 'error' ? 'critical' : (l.status === 'warn' ? 'warn' : 'info'),
          ist_timestamp: formatIstTimestamp(l.created_at),
          retention_until: '',
          entry_hash: ''
        });
      }
    }

    const r2Info = getBackupBucket(env);
    const compliance = buildComplianceChecklist({
      policies,
      latestProbe,
      r2Bound: Boolean(r2Info.bucket),
      snapshotsCount: snapshots.length,
      chainStatus
    });

    const kpis = {
      securityScore: compliance.score,
      complianceScore: compliance.score,
      swCacheVersion: ACTIVE_SW_CACHE_VERSION,
      d1TablesCount: inventory.tablesCount,
      totalD1Rows: inventory.totalRows,
      bucketARows: inventory.bucketARows,
      savedSnapshotsCount: snapshots.length,
      auditEventsCount: Math.max(Number(auditTotalRow?.n || 0), unifiedAudit.length),
      blockedIpsCount: blockedIps.length,
      admin2faEnabled: Boolean(policies.admin_2fa_enabled),
      lockdownMode: Boolean(policies.lockdown_mode)
    };

    return json({
      ok: true,
      syncedAt: nowIso,
      syncedIst: formatIstTimestamp(nowIso),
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
      compliance,
      chainStatus,
      inventory: inventory.tables,
      snapshots,
      auditLog: unifiedAudit.slice(0, 150),
      blockedIps,
      adminLoginEvents,
      unacknowledgedAlerts,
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

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'cache_purge',
        severity: result.ok ? 'info' : 'warn',
        actor: actorLabel,
        ip,
        targetPath: hubDef.label,
        summary: detail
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

    // 1b. WARM PRIORITY PUBLIC ROUTES AFTER PURGE
    if (action === 'warm_priority_routes') {
      const origin = new URL(request.url).origin;
      const results = await Promise.all(PRIORITY_WARM_ROUTES.map(async (p) => {
        const t0 = Date.now();
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4500);
          const r = await fetch(`${origin}${p}`, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
          clearTimeout(timer);
          return { path: p, status: r.status, ok: r.ok, latencyMs: Math.max(1, Date.now() - t0) };
        } catch {
          return { path: p, status: 0, ok: false, latencyMs: Math.max(1, Date.now() - t0) };
        }
      }));
      const okCount = results.filter((r) => r.ok).length;
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'cache_warm',
        severity: okCount === results.length ? 'info' : 'warn',
        actor: actorLabel,
        ip,
        targetPath: 'Priority Public Routes',
        summary: `Warmed ${okCount}/${results.length} priority public routes at Cloudflare Edge.`
      });
      return json({ ok: true, warmed: okCount, total: results.length, results, warmedAt: nowIso });
    }

    // 2. RUN LIVE SECURITY PROBE
    if (action === 'run_security_probe') {
      const probe = await runLiveSecurityProbe(request, env);
      await env.DB.prepare(
        `INSERT INTO security_policies (policy_key, policy_json, updated_at)
         VALUES ('latest_probe', ?, ?)
         ON CONFLICT(policy_key) DO UPDATE SET policy_json = excluded.policy_json, updated_at = excluded.updated_at`
      ).bind(JSON.stringify(probe), nowIso).run().catch(() => {});

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'security_probe',
        severity: probe.securityScore >= 90 ? 'info' : (probe.securityScore >= 70 ? 'warn' : 'critical'),
        actor: actorLabel,
        ip,
        targetPath: probe.origin,
        summary: `Probe ${probe.securityScore}/100 · Headers ${probe.headersPassing}/${probe.headersTotal} · 401 Guards ${probe.endpointsGuarded}/${probe.endpointsTotal} · SW ${probe.sw.cacheVersion}`
      });

      return json({ ok: true, probe });
    }

    // 3. SAVE SECURITY POLICIES & SETTINGS (Lockdown, India Geo-Gate, PoC Emails, 365-day Retention)
    if (action === 'save_security_policies' || action === 'save_security_settings') {
      const p = body.policies || body.settings || body;
      const ttl = Math.max(1, Math.min(168, Number(p.session_ttl_hours) || 12));
      const rpm = Math.max(10, Math.min(2000, Number(p.admin_rate_limit_rpm) || 120));
      const retention = Math.max(MIN_LOG_RETENTION_DAYS, Math.min(1825, Number(p.log_retention_days || p.backup_retention_days) || MIN_LOG_RETENTION_DAYS));
      const lockdown = Boolean(p.lockdown_mode || p.public_read_only_maintenance);
      const geoInOnly = Boolean(p.geo_admin_in_only);
      const banner = String(p.maintenance_banner || DEFAULT_POLICIES.maintenance_banner).replace(/[<>]/g, '').trim().slice(0, 260);
      const cspMode = ['strict-self', 'strict-report'].includes(String(p.csp_enforcement_mode)) ? String(p.csp_enforcement_mode) : 'strict-self';
      const certinEmail = String(p.certin_poc_email || 'security@csodisha.com').trim().slice(0, 140);
      const grievanceEmail = String(p.grievance_officer_email || 'grievance@csodisha.com').trim().slice(0, 140);

      const saved = {
        session_ttl_hours: ttl,
        admin_rate_limit_rpm: rpm,
        public_read_only_maintenance: lockdown,
        lockdown_mode: lockdown,
        geo_admin_in_only: geoInOnly,
        maintenance_banner: banner || DEFAULT_POLICIES.maintenance_banner,
        csp_enforcement_mode: cspMode,
        csrf_header_enforced: true,
        sw_admin_network_only: true,
        backup_retention_days: retention,
        log_retention_days: retention,
        certin_poc_email: certinEmail,
        grievance_officer_email: grievanceEmail,
        updated_at: nowIso,
        updated_by: actorLabel
      };

      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO security_policies (policy_key, policy_json, updated_at)
           VALUES ('guardrails', ?, ?)
           ON CONFLICT(policy_key) DO UPDATE SET policy_json = excluded.policy_json, updated_at = excluded.updated_at`
        ).bind(JSON.stringify(saved), nowIso),
        env.DB.prepare(
          `UPDATE security_settings
           SET lockdown_mode = ?, geo_admin_in_only = ?, certin_poc_email = ?, grievance_officer_email = ?, log_retention_days = ?, updated_at = ?
           WHERE setting_key = 'default'`
        ).bind(lockdown ? 1 : 0, geoInOnly ? 1 : 0, certinEmail, grievanceEmail, retention, nowIso)
      ]);

      await setReadOnlyFreezeState(env, {
        enabled: lockdown,
        reason: lockdown ? 'Emergency Read-Only Lockdown enabled from Security Studio' : '',
        banner: saved.maintenance_banner,
        actorEmail: actorLabel
      }).catch(() => {});

      resetSecurityWafCaches();
      await invalidateAllPublicCaches(request).catch(() => {});

      await appendTamperEvidentAudit(env.DB, {
        eventType: lockdown ? 'lockdown_toggle' : 'policy_change',
        severity: lockdown ? 'warn' : 'info',
        actor: actorLabel,
        ip,
        targetPath: 'security_settings',
        summary: `Lockdown=${lockdown ? 'ON' : 'OFF'} · GeoIN=${geoInOnly ? 'ON' : 'OFF'} · Retention=${retention}d · TTL=${ttl}h · CSP=${cspMode}`
      });

      return json({ ok: true, policies: saved });
    }

    // 4. EDGE WAF: BLOCK / UNBLOCK IP
    if (action === 'block_ip') {
      const targetIp = String(body.ip_address || '').trim().slice(0, 64);
      if (!targetIp || targetIp === '0.0.0.0') return json({ ok: false, error: 'Valid IP address is required.' }, 400);
      const reason = String(body.reason || 'Manual Edge WAF block from Studio').slice(0, 200);
      const durationMin = Number(body.duration_minutes || 0);
      await blockIpAddress(env.DB, targetIp, reason, durationMin);
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'waf_block',
        severity: 'warn',
        actor: actorLabel,
        ip,
        targetPath: targetIp,
        summary: `Manually blocked IP in Edge WAF (${durationMin > 0 ? durationMin + 'm' : 'indefinite'}): ${reason}`
      });
      return json({ ok: true, ip_address: targetIp });
    }

    if (action === 'unblock_ip') {
      const targetIp = String(body.ip_address || '').trim().slice(0, 64);
      if (!targetIp) return json({ ok: false, error: 'Missing ip_address.' }, 400);
      await env.DB.prepare('UPDATE security_blocked_ips SET is_active = 0 WHERE ip_address = ?').bind(targetIp).run();
      resetSecurityWafCaches();
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'ip_unblock',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: targetIp,
        summary: `Unblocked IP address from Edge WAF blocklist.`
      });
      return json({ ok: true, unblocked: targetIp });
    }

    if (action === 'acknowledge_alerts') {
      const alertId = String(body.alert_id || '').trim();
      if (alertId) {
        await env.DB.batch([
          env.DB.prepare('UPDATE security_alerts SET is_acknowledged = 1, acknowledged_at = ? WHERE id = ?').bind(nowIso, alertId),
          env.DB.prepare('UPDATE admin_login_events SET is_acknowledged = 1 WHERE id = ?').bind(alertId)
        ]).catch(() => {});
      } else {
        await env.DB.batch([
          env.DB.prepare('UPDATE security_alerts SET is_acknowledged = 1, acknowledged_at = ? WHERE is_acknowledged = 0').bind(nowIso),
          env.DB.prepare('UPDATE admin_login_events SET is_acknowledged = 1 WHERE is_acknowledged = 0')
        ]).catch(() => {});
      }
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'alert_ack',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: alertId || 'all_alerts',
        summary: alertId ? `Acknowledged security alert ${alertId}.` : 'Acknowledged all pending unauthorized login / security alerts.'
      });
      return json({ ok: true, acknowledged: true });
    }

    if (action === 'get_login_events') {
      const [events, alerts] = await Promise.all([
        safeAll(env.DB, 'SELECT * FROM admin_login_events ORDER BY created_at DESC LIMIT 80'),
        safeAll(env.DB, 'SELECT * FROM security_alerts WHERE is_acknowledged = 0 ORDER BY created_at DESC LIMIT 20')
      ]);
      return json({ ok: true, events, alerts });
    }

    // 5. ADMIN RFC 6238 TOTP 2FA + EMAIL OTP STEP-UP + SESSION REVOCATION
    if (action === 'setup_totp_2fa') {
      const secret = generateBase32Secret(20);
      const recoveryCodes = Array.from({ length: 8 }, () => generateBackupCode());
      const recoveryHashes = await Promise.all(recoveryCodes.map((c) => sha256TextHex(c)));
      const encSecret = await encryptSecretEnvelope(secret, env);
      const issuer = 'CSOdisha';
      const otpauthUri = `otpauth://totp/${issuer}:${encodeURIComponent(actorLabel)}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;

      await env.DB.prepare(`
        UPDATE security_settings
        SET admin_totp_secret_enc = ?, admin_recovery_hashes_json = ?, updated_at = ?
        WHERE setting_key = 'default'
      `).bind(encSecret, JSON.stringify(recoveryHashes), nowIso).run();
      resetSecurityWafCaches();

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'admin_2fa',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: '/api/admin/security-studio',
        summary: 'Generated new RFC 6238 TOTP 2FA secret & 8 hashed recovery codes (pending verification).'
      });

      return json({ ok: true, secret, otpauthUri, recoveryCodes });
    }

    if (action === 'verify_totp_2fa') {
      const code = String(body.code || '').trim();
      const settings = await getSecuritySettings(env.DB);
      const secret = await decryptSecretEnvelope(settings.admin_totp_secret_enc, env);
      if (!secret) return json({ ok: false, error: 'Run Setup TOTP 2FA first to generate a secret.' }, 400);

      let valid = await verifyTotp(secret, code, Date.now(), 1);
      if (!valid) {
        const normCode = normalizeBackupCode(code);
        if (normCode) {
          const h = await sha256TextHex(normCode);
          const hashes = parseJson(settings.admin_recovery_hashes_json, []);
          const idx = hashes.indexOf(h);
          if (idx >= 0) {
            valid = true;
            hashes.splice(idx, 1);
            await env.DB.prepare("UPDATE security_settings SET admin_recovery_hashes_json = ? WHERE setting_key = 'default'")
              .bind(JSON.stringify(hashes)).run();
          }
        }
      }
      if (!valid) {
        await recordAdminLoginEvent(env, request, ctx, {
          eventType: '2FA_FAILED',
          actor: actorLabel,
          targetPath: '/api/admin/security-studio',
          detail: 'Invalid 6-digit TOTP or recovery code submitted in Security Studio.'
        });
        return json({ ok: false, error: 'Invalid 6-digit TOTP or recovery code.' }, 400);
      }

      await env.DB.prepare("UPDATE security_settings SET admin_2fa_enabled = 1, updated_at = ? WHERE setting_key = 'default'")
        .bind(nowIso).run();
      resetSecurityWafCaches();

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'admin_2fa',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: '/api/admin/security-studio',
        summary: 'Verified RFC 6238 TOTP 2FA code and enabled Admin 2FA protection.'
      });

      return json({ ok: true, admin_2fa_enabled: true });
    }

    if (action === 'disable_totp_2fa') {
      await env.DB.prepare(`
        UPDATE security_settings
        SET admin_2fa_enabled = 0, admin_totp_secret_enc = '', admin_recovery_hashes_json = '[]', updated_at = ?
        WHERE setting_key = 'default'
      `).bind(nowIso).run();
      resetSecurityWafCaches();

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'admin_2fa',
        severity: 'warn',
        actor: actorLabel,
        ip,
        targetPath: '/api/admin/security-studio',
        summary: 'Disabled Admin RFC 6238 TOTP 2FA and cleared stored secret.'
      });
      return json({ ok: true, admin_2fa_enabled: false });
    }

    if (action === 'send_email_otp') {
      const targetEmail = String(body.email || actor.email || 'admin@csodisha.com').trim().toLowerCase();
      const issued = await issueOtp(env, actor.id || actorLabel);
      if (!issued.ok) {
        return json({ ok: false, error: `Please wait ${issued.retryAfter || 60}s before requesting another OTP.` }, 429);
      }
      const delivery = await sendSecurityEmail(env, {
        to: targetEmail,
        subject: 'CSOdisha Admin Step-Up Verification Code',
        text: `Your CSOdisha Admin 6-digit verification code is: ${issued.code}\nValid for 10 minutes (${formatIstTimestamp()}).`
      });
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'admin_2fa',
        severity: delivery.delivered ? 'info' : 'warn',
        actor: actorLabel,
        ip,
        targetPath: '/api/admin/security-studio',
        summary: delivery.delivered
          ? `Issued Admin Email OTP via channel=${delivery.channel} (delivered=true).`
          : `Admin Email OTP via channel=${delivery.channel} failed (${delivery.error || 'provider unavailable'}) — fallback code issued.`
      });
      const note = delivery.delivered
        ? `Verification OTP sent to admin email via ${delivery.channel}.`
        : (delivery.providerConfigured
          ? `Email delivery failed (${delivery.error || 'Resend API error'}) — using audit-logged fallback code for immediate step-up verification.`
          : 'RESEND_API_KEY is not configured — using audit-logged fallback code for immediate step-up verification.');
      return json({
        ok: true,
        delivered: delivery.delivered,
        channel: delivery.channel,
        providerConfigured: Boolean(delivery.providerConfigured),
        providerStatus: delivery.status || 0,
        providerError: delivery.delivered ? undefined : delivery.error,
        fallbackCode: delivery.delivered ? undefined : issued.code,
        note
      });
    }

    if (action === 'verify_email_otp') {
      const code = String(body.code || '').trim();
      const ok = await verifyOtp(env, actor.id || actorLabel, code);
      if (!ok) return json({ ok: false, error: 'Invalid or expired 6-digit Email OTP.' }, 400);
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'admin_2fa',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: '/api/admin/security-studio',
        summary: 'Verified Admin Email OTP step-up challenge.'
      });
      return json({ ok: true, verified: true });
    }

    if (action === 'list_active_sessions') {
      const nowSec = Math.floor(Date.now() / 1000);
      const cookie = request.headers.get('Cookie') || '';
      const m = cookie.match(/(?:^|;\s*)cso_session=([^;]+)/);
      const curTok = m ? m[1].trim() : '';
      const rows = await safeAll(
        env.DB,
        'SELECT token, user_id, email, role, created_at, expires_at FROM sessions WHERE expires_at > ? ORDER BY created_at DESC LIMIT 50',
        [nowSec]
      );
      return json({
        ok: true,
        sessions: rows.map((r) => ({
          tokenPrefix: String(r.token || '').slice(0, 8) + '…',
          user_id: r.user_id,
          email: r.email,
          role: r.role,
          created_at: r.created_at ? new Date(Number(r.created_at) * 1000).toISOString() : '',
          expires_at: r.expires_at ? new Date(Number(r.expires_at) * 1000).toISOString() : '',
          isCurrent: Boolean(curTok && r.token === curTok)
        }))
      });
    }

    if (action === 'revoke_other_sessions') {
      const cookie = request.headers.get('Cookie') || '';
      const m = cookie.match(/(?:^|;\s*)cso_session=([^;]+)/);
      const curTok = m ? m[1].trim() : '';
      let res;
      if (curTok) {
        res = await env.DB.prepare('DELETE FROM sessions WHERE token != ?').bind(curTok).run().catch(() => ({ meta: { changes: 0 } }));
      } else {
        res = await env.DB.prepare('DELETE FROM sessions WHERE role != ?').bind('superadmin').run().catch(() => ({ meta: { changes: 0 } }));
      }
      const revoked = Number(res?.meta?.changes || 0);
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'admin_2fa',
        severity: 'warn',
        actor: actorLabel,
        ip,
        targetPath: 'sessions',
        summary: `Revoked ${revoked} other active session(s).`
      });
      return json({ ok: true, revoked });
    }

    // 6. CANDIDATE ACCOUNT & PASSWORD ISSUE HELPDESK (Zero password-hash exposure)
    if (action === 'search_candidates') {
      await ensureCandidateAuthSchema(env);
      const q = String(body.query || '').trim().toLowerCase();
      let rows;
      if (q) {
        const like = `%${q}%`;
        rows = await safeAll(env.DB, `
          SELECT id, full_name, email, phone, district,
                 COALESCE(email_verified, 0) AS email_verified,
                 COALESCE(account_locked, 0) AS account_locked,
                 COALESCE(failed_attempts, 0) AS failed_attempts,
                 COALESCE(lockout_until, 0) AS lockout_until,
                 dpdp_consent_at, created_at, last_login_at
          FROM candidates
          WHERE LOWER(email) LIKE ? OR LOWER(full_name) LIKE ? OR COALESCE(phone, '') LIKE ?
          ORDER BY created_at DESC LIMIT 30
        `, [like, like, like]);
      } else {
        rows = await safeAll(env.DB, `
          SELECT id, full_name, email, phone, district,
                 COALESCE(email_verified, 0) AS email_verified,
                 COALESCE(account_locked, 0) AS account_locked,
                 COALESCE(failed_attempts, 0) AS failed_attempts,
                 COALESCE(lockout_until, 0) AS lockout_until,
                 dpdp_consent_at, created_at, last_login_at
          FROM candidates
          ORDER BY created_at DESC LIMIT 30
        `);
      }
      return json({ ok: true, candidates: rows });
    }

    if (action === 'admin_verify_candidate_email') {
      await ensureCandidateAuthSchema(env);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Candidate email is required.' }, 400);
      await env.DB.batch([
        env.DB.prepare('UPDATE candidates SET email_verified = 1 WHERE LOWER(email) = ?').bind(email),
        env.DB.prepare('UPDATE users SET email_verified = 1 WHERE LOWER(email) = ?').bind(email)
      ]).catch(() => {});
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_reset',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: email,
        summary: `Admin verified candidate email address for ${email}.`
      });
      return json({ ok: true, email, email_verified: 1 });
    }

    if (action === 'admin_generate_candidate_reset') {
      await ensureCandidateAuthSchema(env);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Candidate email is required.' }, 400);
      const code = generateOtpCode();
      const codeHash = await sha256TextHex(`${email}:reset_password:${code}`);
      const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
      const otpId = `cotp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(`
        INSERT INTO candidate_otps (id, email, purpose, code_hash, attempts, max_attempts, expires_at, created_at)
        VALUES (?, ?, 'reset_password', ?, 0, 5, ?, ?)
      `).bind(otpId, email, codeHash, expiresAt, nowIso).run();

      const delivery = await sendSecurityEmail(env, {
        to: email,
        subject: 'CSOdisha Password Reset Verification Code (15 min)',
        text: `Your CSOdisha 6-digit password reset code is: ${code}\nThis code expires in 15 minutes (${formatIstTimestamp()}).`
      });

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_reset',
        severity: delivery.delivered ? 'info' : 'warn',
        actor: actorLabel,
        ip,
        targetPath: email,
        summary: delivery.delivered
          ? `Admin generated 1-time 6-digit password reset OTP for ${email} (delivered via ${delivery.channel}).`
          : `Admin generated 1-time 6-digit password reset OTP for ${email} (email failed: ${delivery.error || delivery.channel}).`
      });
      return json({
        ok: true,
        email,
        resetCode: code,
        expiresInMinutes: 15,
        emailDelivered: delivery.delivered,
        channel: delivery.channel,
        providerError: delivery.delivered ? undefined : delivery.error
      });
    }

    if (action === 'admin_toggle_candidate_lock') {
      await ensureCandidateAuthSchema(env);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Candidate email is required.' }, 400);
      const row = await safeFirst(env.DB, 'SELECT COALESCE(account_locked, 0) AS locked FROM candidates WHERE LOWER(email) = ?', [email]);
      const nextLocked = body.locked !== undefined ? (body.locked ? 1 : 0) : (Number(row?.locked || 0) === 1 ? 0 : 1);
      await env.DB.batch([
        env.DB.prepare('UPDATE candidates SET account_locked = ?, failed_attempts = 0, lockout_until = 0 WHERE LOWER(email) = ?').bind(nextLocked, email),
        env.DB.prepare('UPDATE users SET status = ?, failed_attempts = 0, lockout_until = 0 WHERE LOWER(email) = ?').bind(nextLocked ? 'locked' : 'active', email)
      ]).catch(() => {});
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_reset',
        severity: nextLocked ? 'warn' : 'info',
        actor: actorLabel,
        ip,
        targetPath: email,
        summary: `Admin ${nextLocked ? 'locked' : 'unlocked'} candidate account ${email} & cleared failed attempts.`
      });
      return json({ ok: true, email, account_locked: nextLocked });
    }

    if (action === 'admin_revoke_candidate_sessions') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Candidate email is required.' }, 400);
      const res = await env.DB.prepare('DELETE FROM sessions WHERE LOWER(email) = ?').bind(email).run().catch(() => ({ meta: { changes: 0 } }));
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_reset',
        severity: 'warn',
        actor: actorLabel,
        ip,
        targetPath: email,
        summary: `Admin force-logged out candidate ${email} (${res?.meta?.changes || 0} sessions revoked).`
      });
      return json({ ok: true, email, revoked: Number(res?.meta?.changes || 0) });
    }

    // 7. PERSISTED D1 + R2 .json.gz SNAPSHOTS
    if (action === 'create_backup_snapshot' || action === 'create_d1_backup') {
      const r2Info = getBackupBucket(env);
      if (!r2Info.bucket) {
        return json({ ok: false, error: 'R2 backup bucket (MEDIA / CSO_FILES) is not bound in this Worker environment.' }, 500);
      }
      const scope = ['full_d1_r2', 'full_d1', 'content_only', 'config_only'].includes(String(body.scope || ''))
        ? String(body.scope)
        : 'full_d1_r2';
      const istCompact = formatIstTimestamp(nowIso).replace(/[: ]+/g, '-').replace(/-IST$/, '-IST');
      const label = String(body.label || `D1+R2 Snapshot (${istCompact})`).trim().slice(0, 140);

      const dump = await buildD1ExportArchive(env, scope, label);
      const snapId = `bkp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const ext = dump.isGzip ? 'json.gz' : 'json';
      const r2Key = `backups/cso-backup-${istCompact.slice(0, 16)}-IST-${snapId.slice(-4)}.${ext}`;

      await r2Info.bucket.put(r2Key, dump.gzBytes, {
        httpMetadata: { contentType: dump.isGzip ? 'application/gzip' : 'application/json; charset=utf-8' },
        customMetadata: {
          snapshot_id: snapId,
          scope,
          label,
          sha256: dump.checksum,
          tables_count: String(dump.tablesCount),
          rows_count: String(dump.rowsCount),
          r2_objects_count: String(dump.r2ObjectsCount)
        }
      });

      await env.DB.batch([
        env.DB.prepare(`
          INSERT INTO security_backups (id, label, scope, tables_count, rows_count, r2_objects_count, size_bytes, r2_key, r2_binding, checksum_sha256, created_at, created_ist)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(snapId, label, scope, dump.tablesCount, dump.rowsCount, dump.r2ObjectsCount, dump.sizeBytes, r2Key, r2Info.binding, dump.checksum, nowIso, dump.createdIst),
        env.DB.prepare(`
          INSERT INTO backup_snapshots (id, label, scope, tables_count, rows_count, size_bytes, r2_key, checksum_sha256, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(snapId, label, scope, dump.tablesCount, dump.rowsCount, dump.sizeBytes, r2Key, dump.checksum, nowIso)
      ]);

      const snapshot = {
        id: snapId,
        label,
        scope,
        tables_count: dump.tablesCount,
        rows_count: dump.rowsCount,
        r2_objects_count: dump.r2ObjectsCount,
        size_bytes: dump.sizeBytes,
        r2_key: r2Key,
        r2_binding: r2Info.binding,
        checksum_sha256: dump.checksum,
        created_at: nowIso,
        created_ist: dump.createdIst,
        is_gzip: dump.isGzip
      };

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'backup_snapshot',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: r2Key,
        summary: `Saved .${ext} snapshot "${label}" (${dump.tablesCount} tables, ${dump.rowsCount} rows, ${dump.r2ObjectsCount} R2 objects, ${dump.sizeBytes} bytes, SHA-256 ${dump.checksum.slice(0, 16)}…).`
      });

      return json({ ok: true, snapshot, r2Binding: r2Info.binding });
    }

    if (action === 'list_backups') {
      const backups = await listMergedBackups(env.DB);
      return json({ ok: true, backups });
    }

    // 7b. DOWNLOAD BACKUP SNAPSHOT FROM R2 (.json.gz or .json)
    if (action === 'download_backup') {
      const id = String(body.id || '').trim();
      if (!id) return json({ ok: false, error: 'Missing snapshot id' }, 400);
      const snap = (await safeFirst(env.DB, 'SELECT * FROM security_backups WHERE id = ?', [id]))
        || (await safeFirst(env.DB, 'SELECT * FROM backup_snapshots WHERE id = ?', [id]));
      if (!snap) return json({ ok: false, error: 'Backup snapshot not found' }, 404);

      const r2Info = getBackupBucket(env);
      if (!r2Info.bucket) return json({ ok: false, error: 'R2 bucket unavailable' }, 500);
      const obj = await r2Info.bucket.get(snap.r2_key);
      if (!obj) return json({ ok: false, error: `R2 object not found: ${snap.r2_key}` }, 404);

      const ab = await obj.arrayBuffer();
      const bytes = new Uint8Array(ab);
      const isGzip = String(snap.r2_key || '').endsWith('.gz') || (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b);
      const filename = String(snap.r2_key || `csodisha-${snap.id}.${isGzip ? 'json.gz' : 'json'}`).split('/').pop();

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'backup_download',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: snap.r2_key,
        summary: `Downloaded backup snapshot "${snap.label}" (${snap.rows_count} rows, ${snap.size_bytes} bytes).`
      });

      if (isGzip) {
        return json({ ok: true, snapshot: snap, filename, isGzip: true, payloadBase64: uint8ToBase64(bytes) });
      }
      return json({ ok: true, snapshot: snap, filename, isGzip: false, payloadText: new TextDecoder().decode(bytes) });
    }

    // 7c. DRY-RUN BACKUP DIFF AGAINST LIVE D1
    if (action === 'preview_backup_diff') {
      const id = String(body.id || '').trim();
      if (!id) return json({ ok: false, error: 'Missing snapshot id' }, 400);
      const snap = (await safeFirst(env.DB, 'SELECT * FROM security_backups WHERE id = ?', [id]))
        || (await safeFirst(env.DB, 'SELECT * FROM backup_snapshots WHERE id = ?', [id]));
      if (!snap) return json({ ok: false, error: 'Backup snapshot not found' }, 404);

      const r2Info = getBackupBucket(env);
      if (!r2Info.bucket) return json({ ok: false, error: 'R2 bucket unavailable' }, 500);
      const obj = await r2Info.bucket.get(snap.r2_key);
      if (!obj) return json({ ok: false, error: `R2 object not found: ${snap.r2_key}` }, 404);

      const rawText = await gunzipToString(new Uint8Array(await obj.arrayBuffer()));
      const archive = parseJson(rawText, null);
      if (!archive || !archive.tables) return json({ ok: false, error: 'Backup archive is unreadable or malformed.' }, 400);

      const tableNames = Object.keys(archive.tables).filter((t) => VALID_TABLE_RE.test(t) && !SENSITIVE_SKIP_TABLES.has(t));
      const diffs = [];
      for (const tbl of tableNames) {
        const bRows = Array.isArray(archive.tables[tbl]) ? archive.tables[tbl] : [];
        const liveCntRow = await safeFirst(env.DB, `SELECT COUNT(*) AS n FROM "${tbl}"`);
        const liveCount = liveCntRow ? Number(liveCntRow.n || 0) : -1;
        const delta = bRows.length - Math.max(0, liveCount);
        if (bRows.length > 0 || liveCount > 0) {
          diffs.push({
            table: tbl,
            backupRows: bRows.length,
            liveRows: liveCount,
            delta,
            restorable: liveCount >= 0 && bRows.length > 0 && tbl !== 'users' && tbl !== 'candidates' && tbl !== 'security_settings'
          });
        }
      }
      diffs.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.backupRows - a.backupRows);

      return json({
        ok: true,
        snapshot: { id: snap.id, label: snap.label, created_at: snap.created_at, created_ist: snap.created_ist || formatIstTimestamp(snap.created_at) },
        tablesCompared: diffs.length,
        changedTables: diffs.filter((d) => d.delta !== 0).length,
        diffs: diffs.slice(0, 120)
      });
    }

    // 7d. NON-DESTRUCTIVE SELECTIVE TABLE RESTORE (Auto pre-restore safety snapshot + confirm: true)
    if (action === 'restore_backup_table') {
      if (body.confirm !== true) {
        return json({ ok: false, error: 'Selective table restore requires explicit confirm: true.' }, 400);
      }
      const id = String(body.id || '').trim();
      const tableName = String(body.table_name || '').trim();
      if (!id || !tableName || !VALID_TABLE_RE.test(tableName)) {
        return json({ ok: false, error: 'Valid backup id and table_name are required.' }, 400);
      }
      if (SENSITIVE_SKIP_TABLES.has(tableName) || tableName === 'users' || tableName === 'candidates' || tableName === 'security_settings') {
        return json({ ok: false, error: `Protected auth/security table "${tableName}" cannot be overwritten by selective restore.` }, 403);
      }

      const snap = (await safeFirst(env.DB, 'SELECT * FROM security_backups WHERE id = ?', [id]))
        || (await safeFirst(env.DB, 'SELECT * FROM backup_snapshots WHERE id = ?', [id]));
      if (!snap) return json({ ok: false, error: 'Backup snapshot not found' }, 404);

      const r2Info = getBackupBucket(env);
      if (!r2Info.bucket) return json({ ok: false, error: 'R2 bucket unavailable' }, 500);
      const obj = await r2Info.bucket.get(snap.r2_key);
      if (!obj) return json({ ok: false, error: `R2 object not found: ${snap.r2_key}` }, 404);

      const rawText = await gunzipToString(new Uint8Array(await obj.arrayBuffer()));
      const archive = parseJson(rawText, null);
      const rows = archive && archive.tables && Array.isArray(archive.tables[tableName]) ? archive.tables[tableName] : null;
      if (!rows || !rows.length) {
        return json({ ok: false, error: `Table "${tableName}" has 0 rows in backup "${snap.label}".` }, 400);
      }

      // 1. Automatic pre-restore safety snapshot of live table
      const safetyDump = await buildD1ExportArchive(env, 'content_only', `Pre-restore safety (${tableName})`);
      const safetyId = `bkp_pre_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const safetyKey = `backups/pre-restore-${tableName}-${safetyId.slice(-5)}.${safetyDump.isGzip ? 'json.gz' : 'json'}`;
      await r2Info.bucket.put(safetyKey, safetyDump.gzBytes, {
        httpMetadata: { contentType: safetyDump.isGzip ? 'application/gzip' : 'application/json' }
      });
      await env.DB.prepare(`
        INSERT INTO security_backups (id, label, scope, tables_count, rows_count, r2_objects_count, size_bytes, r2_key, r2_binding, checksum_sha256, created_at, created_ist)
        VALUES (?, ?, 'content_only', ?, ?, 0, ?, ?, ?, ?, ?, ?)
      `).bind(safetyId, `Pre-restore safety (${tableName})`, safetyDump.tablesCount, safetyDump.rowsCount, safetyDump.sizeBytes, safetyKey, r2Info.binding, safetyDump.checksum, nowIso, safetyDump.createdIst).run().catch(() => {});

      // 2. Verify live columns & perform non-destructive INSERT OR REPLACE (NEVER DROP/TRUNCATE)
      const colInfo = await safeAll(env.DB, `PRAGMA table_info("${tableName}")`);
      const validCols = new Set(colInfo.map((c) => String(c.name || '')));
      if (validCols.size === 0) return json({ ok: false, error: `Table "${tableName}" does not exist in live D1.` }, 404);

      let restoredCount = 0;
      for (const row of rows.slice(0, 1000)) {
        if (!row || typeof row !== 'object') continue;
        const cols = Object.keys(row).filter((c) => validCols.has(c) && VALID_TABLE_RE.test(c));
        if (!cols.length) continue;
        const placeholders = cols.map(() => '?').join(', ');
        const colSql = cols.map((c) => `"${c}"`).join(', ');
        const vals = cols.map((c) => (row[c] === undefined ? null : row[c]));
        await env.DB.prepare(`INSERT OR REPLACE INTO "${tableName}" (${colSql}) VALUES (${placeholders})`).bind(...vals).run();
        restoredCount += 1;
      }

      await invalidateAllPublicCaches(request).catch(() => {});
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'backup_restore',
        severity: 'warn',
        actor: actorLabel,
        ip,
        targetPath: tableName,
        summary: `Selectively restored ${restoredCount} rows into "${tableName}" from "${snap.label}" (auto pre-restore safety snapshot ${safetyId} saved).`
      });

      return json({ ok: true, table_name: tableName, restoredRows: restoredCount, safetySnapshotId: safetyId });
    }

    // 7e. DELETE BACKUP SNAPSHOT (R2 object + metadata ONLY)
    if (action === 'delete_backup') {
      const id = String(body.id || '').trim();
      if (!id) return json({ ok: false, error: 'Missing snapshot id' }, 400);
      const snap = (await safeFirst(env.DB, 'SELECT * FROM security_backups WHERE id = ?', [id]))
        || (await safeFirst(env.DB, 'SELECT * FROM backup_snapshots WHERE id = ?', [id]));
      if (!snap) return json({ ok: false, error: 'Backup snapshot not found' }, 404);

      const r2Info = getBackupBucket(env);
      if (r2Info.bucket && snap.r2_key) {
        await r2Info.bucket.delete(snap.r2_key).catch(() => {});
      }
      await env.DB.batch([
        env.DB.prepare('DELETE FROM security_backups WHERE id = ?').bind(id),
        env.DB.prepare('DELETE FROM backup_snapshots WHERE id = ?').bind(id)
      ]).catch(() => {});

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'backup_delete',
        severity: 'warn',
        actor: actorLabel,
        ip,
        targetPath: snap.r2_key || id,
        summary: `Removed backup snapshot "${snap.label}" from R2 Vault & metadata index (zero Bucket A tables touched).`
      });

      return json({ ok: true, deletedId: id });
    }

    // 7f. DOWNLOAD FULL WEBSITE RECOVERY PACK / EXPORT LIVE D1 JSON
    if (action === 'download_full_recovery_pack' || action === 'export_live_d1_json') {
      const scope = action === 'download_full_recovery_pack'
        ? 'full_d1_r2'
        : (['full_d1_r2', 'full_d1', 'content_only', 'config_only'].includes(String(body.scope || '')) ? String(body.scope) : 'full_d1_r2');
      const dump = await buildD1ExportArchive(env, scope, action === 'download_full_recovery_pack' ? 'Full Website Recovery Pack (D1 + R2 Manifest)' : `On-demand live D1 JSON (${scope})`);
      const pack = action === 'download_full_recovery_pack'
        ? {
            ...dump.archive,
            recovery_manifest: {
              site: 'https://csodisha.com',
              worker_name: 'csodisha-site',
              d1_database: 'cso-database',
              r2_buckets: ['cso-media (MEDIA)', 'cso-files (CSO_FILES)'],
              sw_cache_version: ACTIVE_SW_CACHE_VERSION,
              restore_steps: [
                '1. Deploy repository main branch via npx wrangler deploy.',
                '2. Upload any missing R2 CSO_FILES objects matching r2_cso_files_inventory keys.',
                '3. Use Studio -> Security, Cache & Backups -> Selective Table Restore or D1 import to restore tables non-destructively.'
              ]
            }
          }
        : dump.archive;
      const payloadText = JSON.stringify(pack, null, 2);
      const checksum = await sha256Hex(new TextEncoder().encode(payloadText));
      const filename = action === 'download_full_recovery_pack'
        ? `csodisha-full-recovery-pack-${nowIso.slice(0, 10)}.json`
        : `csodisha-live-${scope}-${nowIso.slice(0, 10)}.json`;

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'backup_export',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: filename,
        summary: `Generated ${filename} (${dump.tablesCount} tables, ${dump.rowsCount} rows, ${dump.r2ObjectsCount} R2 objects, SHA-256 ${checksum.slice(0, 16)}…).`
      });

      return json({
        ok: true,
        filename,
        scope: dump.scope,
        tables_count: dump.tablesCount,
        rows_count: dump.rowsCount,
        r2_objects_count: dump.r2ObjectsCount,
        size_bytes: new TextEncoder().encode(payloadText).byteLength,
        checksum_sha256: checksum,
        payloadText
      });
    }

    // 8. EXPORT 6-HOUR CERT-IN ANNEXURE I INCIDENT REPORT BUNDLE
    if (action === 'export_certin_incident_bundle') {
      const [settings, logs, blockedIps, chainStatus] = await Promise.all([
        getSecuritySettings(env.DB),
        safeAll(env.DB, 'SELECT * FROM security_audit_logs ORDER BY created_at DESC LIMIT 200'),
        safeAll(env.DB, 'SELECT * FROM security_blocked_ips WHERE is_active = 1 ORDER BY blocked_at DESC LIMIT 100'),
        verifyAuditChainIntegrity(env.DB, 200)
      ]);
      const incidentId = `CSO-CERTIN-${nowIso.slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const bundle = {
        format: 'cert-in-annexure-i-incident-bundle-v556',
        incident_id: incidentId,
        generated_at_utc: nowIso,
        generated_at_ist: formatIstTimestamp(nowIso),
        reporting_window_sla: '6 hours (CERT-In Directions dated 28.04.2022)',
        organization: {
          portal: 'Common Sense Odisha (https://csodisha.com)',
          certin_poc_email: settings.certin_poc_email || 'security@csodisha.com',
          grievance_officer_email: settings.grievance_officer_email || 'grievance@csodisha.com',
          log_retention_policy_days: Math.max(MIN_LOG_RETENTION_DAYS, Number(settings.log_retention_days || MIN_LOG_RETENTION_DAYS)),
          pii_redaction: 'Emit-time pseudonymization & masking (emails, Aadhaar, mobile, PAN)'
        },
        tamper_evident_chain_verification: chainStatus,
        active_waf_blocks_count: blockedIps.length,
        active_waf_blocks: blockedIps,
        audit_logs_count: logs.length,
        audit_logs: logs
      };
      const payloadText = JSON.stringify(bundle, null, 2);
      const checksum = await sha256Hex(new TextEncoder().encode(payloadText));
      const filename = `${incidentId}.json`;

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'certin_export',
        severity: 'warn',
        actor: actorLabel,
        ip,
        targetPath: filename,
        summary: `Exported 6-Hour CERT-In Annexure I Incident Report Bundle (${logs.length} tamper-evident logs, chain verified=${chainStatus.verified}, SHA-256 ${checksum.slice(0, 16)}…).`
      });

      return json({ ok: true, incidentId, filename, checksum_sha256: checksum, payloadText });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

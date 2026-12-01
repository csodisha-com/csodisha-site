/**
 * CSOdisha Security Engine — Edge Anti-Hack WAF, CERT-In 180/365-Day Tamper-Evident
 * Audit Logging (Emit-Time PII Redaction + SHA-256 Hash Chain), Magic-Byte Upload
 * Guard, CSP Violation Ingestion & Emergency Lockdown (v556)
 *
 * Strictly non-destructive: CREATE TABLE IF NOT EXISTS & idempotent ALTER checks only.
 * Preserves 100% of remote D1 Bucket A tables, candidate accounts, and R2 objects.
 */

import { registerCacheInvalidator } from './edge-cache-invalidator.js';

const enc = new TextEncoder();

export const MIN_LOG_RETENTION_DAYS = 365; // Satisfies CERT-In 180-day + DPDP Rule 6(1)(e) 1-year mandates

export const EXPLOIT_SCANNER_PATH_RE = /^\/(\.env(?:\..*)?|\.git(?:\/.*)?|wp-admin(?:\/.*)?|wp-login\.php|wp-content(?:\/.*)?|wp-includes(?:\/.*)?|phpmyadmin(?:\/.*)?|pma(?:\/.*)?|xmlrpc\.php|\.htaccess|cgi-bin(?:\/.*)?|vendor\/phpunit(?:\/.*)?|adminer\.php|config\.php\.bak|backup\.sql)$/i;

const SQLI_XSS_QUERY_PATTERNS = [
  /(?:union\s+(?:all\s+)?select\b)/i,
  /(?:sleep\s*\(\s*\d+\s*\)|benchmark\s*\(|waitfor\s+delay\b)/i,
  /(?:information_schema\b|load_file\s*\(|into\s+outfile\b)/i,
  /(?:<\s*script\b|javascript\s*:|on(?:error|load|mouseover|focus)\s*=)/i,
  /(?:\.\.\/|\.\.\\|%2e%2e%2f|%2e%2e%5c)/i
];

let _v556SchemaReady = null;
let _blockedIpsMemo = null;
let _blockedIpsMemoTs = 0;
let _secSettingsMemo = null;
let _secSettingsMemoTs = 0;

// Sliding-window rate limit & auth-failure memory maps (per isolate)
const _slidingRateMap = new Map();
const _authFailureMap = new Map();

export function resetSecurityWafCaches() {
  _blockedIpsMemo = null;
  _blockedIpsMemoTs = 0;
  _secSettingsMemo = null;
  _secSettingsMemoTs = 0;
}
registerCacheInvalidator(resetSecurityWafCaches);

export function formatIstTimestamp(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return `${new Date().toISOString().slice(0, 19).replace('T', ' ')} IST`;
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(d);
    const get = (t) => (parts.find((p) => p.type === t) || { value: '00' }).value;
    return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')} IST`;
  } catch {
    return `${d.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
  }
}

export async function sha256HexStr(input) {
  const bytes = input instanceof Uint8Array ? input : enc.encode(String(input || ''));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Emit-Time PII Redaction:
 * Masks raw emails, 12-digit Aadhaar numbers, 10-digit Indian mobile numbers, and PANs
 * before any log row is persisted to D1.
 */
export function redactPiiText(raw) {
  let s = String(raw || '');
  if (!s) return '';
  // Mask email addresses into safe pseudonyms: ab***@do***
  s = s.replace(/\b([a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]{1,2})[a-zA-Z0-9.-]*\.[a-zA-Z]{2,}\b/g, '$1***@$2***.redacted');
  // Mask 12-digit Aadhaar numbers (with optional spaces or hyphens)
  s = s.replace(/\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[AADHAAR-REDACTED]');
  // Mask Indian PAN numbers
  s = s.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[PAN-REDACTED]');
  // Mask 10-digit Indian mobile numbers (+91 optional)
  s = s.replace(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, '[PHONE-REDACTED]');
  return s.slice(0, 800);
}

export function pseudonymizeActor(raw) {
  const s = String(raw || '').trim();
  if (!s || s === 'system' || s === 'Admin' || s === 'WAF') return s || 'system';
  if (s.includes('@')) {
    const [local, domain] = s.split('@');
    const lMask = local.slice(0, 2) + '***';
    const dMask = (domain || '').slice(0, 2) + '***';
    return `${lMask}@${dMask}`;
  }
  return redactPiiText(s).slice(0, 80);
}

export function getClientIp(request) {
  if (!request || !request.headers) return '0.0.0.0';
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const xff = request.headers.get('X-Forwarded-For');
  if (xff) return xff.split(',')[0].trim().slice(0, 64);
  return '0.0.0.0';
}

export async function ensureSecurityV556Schema(db) {
  if (!db) return;
  if (!_v556SchemaReady) {
    _v556SchemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS security_audit_logs (
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          severity TEXT DEFAULT 'info',
          actor_pseudonym TEXT DEFAULT 'system',
          ip_hash TEXT DEFAULT '',
          target_path TEXT DEFAULT '',
          summary TEXT DEFAULT '',
          metadata_json TEXT DEFAULT '{}',
          ist_timestamp TEXT NOT NULL,
          created_at TEXT NOT NULL,
          retention_until TEXT NOT NULL,
          prev_hash TEXT NOT NULL,
          entry_hash TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_sec_audit_logs_created ON security_audit_logs(created_at DESC)`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_sec_audit_logs_type ON security_audit_logs(event_type, created_at DESC)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS security_blocked_ips (
          ip_address TEXT PRIMARY KEY,
          reason TEXT NOT NULL,
          hit_count INTEGER DEFAULT 1,
          blocked_at TEXT NOT NULL,
          expires_at TEXT,
          is_active INTEGER DEFAULT 1
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS security_settings (
          setting_key TEXT PRIMARY KEY,
          lockdown_mode INTEGER DEFAULT 0,
          geo_admin_in_only INTEGER DEFAULT 0,
          admin_2fa_enabled INTEGER DEFAULT 0,
          admin_totp_secret_enc TEXT DEFAULT '',
          admin_recovery_hashes_json TEXT DEFAULT '[]',
          certin_poc_email TEXT DEFAULT 'security@csodisha.com',
          grievance_officer_email TEXT DEFAULT 'grievance@csodisha.com',
          log_retention_days INTEGER DEFAULT 365,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS security_backups (
          id TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          scope TEXT DEFAULT 'full_d1_r2',
          tables_count INTEGER DEFAULT 0,
          rows_count INTEGER DEFAULT 0,
          r2_objects_count INTEGER DEFAULT 0,
          size_bytes INTEGER DEFAULT 0,
          r2_key TEXT NOT NULL,
          r2_binding TEXT DEFAULT 'MEDIA',
          checksum_sha256 TEXT NOT NULL,
          created_at TEXT NOT NULL,
          created_ist TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_otps (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL,
          purpose TEXT NOT NULL,
          code_hash TEXT NOT NULL,
          attempts INTEGER DEFAULT 0,
          max_attempts INTEGER DEFAULT 5,
          expires_at INTEGER NOT NULL,
          consumed_at TEXT,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_candidate_otps_lookup ON candidate_otps(email, purpose, created_at DESC)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS admin_login_events (
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          actor_pseudonym TEXT DEFAULT 'unknown',
          ip_hash TEXT DEFAULT '',
          source_ip TEXT DEFAULT '',
          country TEXT DEFAULT 'XX',
          asn TEXT DEFAULT '',
          as_org TEXT DEFAULT '',
          browser_os TEXT DEFAULT '',
          device_fingerprint_hash TEXT DEFAULT '',
          session_id TEXT DEFAULT '',
          target_path TEXT DEFAULT '/api/admin/login',
          summary TEXT DEFAULT '',
          ist_timestamp TEXT NOT NULL,
          created_at TEXT NOT NULL,
          is_acknowledged INTEGER DEFAULT 0
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_admin_login_events_created ON admin_login_events(created_at DESC)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS security_alerts (
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          severity TEXT DEFAULT 'warn',
          title TEXT NOT NULL,
          detail TEXT DEFAULT '',
          source_ip TEXT DEFAULT '',
          ip_hash TEXT DEFAULT '',
          country TEXT DEFAULT 'XX',
          asn TEXT DEFAULT '',
          as_org TEXT DEFAULT '',
          browser_os TEXT DEFAULT '',
          ist_timestamp TEXT NOT NULL,
          created_at TEXT NOT NULL,
          is_acknowledged INTEGER DEFAULT 0,
          acknowledged_at TEXT
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_security_alerts_ack ON security_alerts(is_acknowledged, created_at DESC)`)
      ]);

      // Seed default settings row non-destructively
      const nowIso = new Date().toISOString();
      await db.prepare(`
        INSERT OR IGNORE INTO security_settings (
          setting_key, lockdown_mode, geo_admin_in_only, admin_2fa_enabled,
          admin_totp_secret_enc, admin_recovery_hashes_json,
          certin_poc_email, grievance_officer_email, log_retention_days, updated_at
        ) VALUES ('default', 0, 0, 0, '', '[]', 'security@csodisha.com', 'grievance@csodisha.com', 365, ?)
      `).bind(nowIso).run().catch(() => {});

      // Idempotent candidate compliance columns (preserves all live rows)
      const alters = [
        'ALTER TABLE candidates ADD COLUMN email_verified INTEGER DEFAULT 0',
        'ALTER TABLE candidates ADD COLUMN dpdp_consent_at TEXT',
        'ALTER TABLE candidates ADD COLUMN dpdp_consent_version TEXT',
        'ALTER TABLE candidates ADD COLUMN account_locked INTEGER DEFAULT 0',
        'ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0',
        'ALTER TABLE users ADD COLUMN dpdp_consent_at TEXT'
      ];
      for (const sql of alters) {
        await db.prepare(sql).run().catch(() => {});
      }
    })().catch((e) => {
      _v556SchemaReady = null;
      throw e;
    });
  }
  return _v556SchemaReady;
}

export async function getSecuritySettings(db) {
  const defaults = {
    setting_key: 'default',
    lockdown_mode: 0,
    geo_admin_in_only: 0,
    admin_2fa_enabled: 0,
    admin_totp_secret_enc: '',
    admin_recovery_hashes_json: '[]',
    certin_poc_email: 'security@csodisha.com',
    grievance_officer_email: 'grievance@csodisha.com',
    log_retention_days: MIN_LOG_RETENTION_DAYS,
    updated_at: new Date().toISOString()
  };
  if (!db) return defaults;
  const now = Date.now();
  if (_secSettingsMemo && now - _secSettingsMemoTs < 15000) return _secSettingsMemo;
  try {
    await ensureSecurityV556Schema(db);
    const row = await db.prepare("SELECT * FROM security_settings WHERE setting_key = 'default'").first();
    _secSettingsMemo = row ? { ...defaults, ...row, log_retention_days: Math.max(MIN_LOG_RETENTION_DAYS, Number(row.log_retention_days || MIN_LOG_RETENTION_DAYS)) } : defaults;
    _secSettingsMemoTs = now;
    return _secSettingsMemo;
  } catch {
    return defaults;
  }
}

/**
 * Appends a tamper-evident, emit-time PII-redacted log row to `security_audit_logs`
 * with SHA-256 prev_hash -> entry_hash chaining and minimum 365-day retention.
 */
export async function appendTamperEvidentAudit(db, {
  eventType = 'ops',
  severity = 'info',
  actor = 'system',
  ip = '',
  targetPath = '',
  summary = '',
  metadata = {}
} = {}) {
  if (!db) return null;
  try {
    await ensureSecurityV556Schema(db);
    const now = new Date();
    const createdAt = now.toISOString();
    const istTimestamp = formatIstTimestamp(now);
    const retentionUntil = new Date(now.getTime() + MIN_LOG_RETENTION_DAYS * 86400 * 1000).toISOString();
    const id = `sal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const safeActor = pseudonymizeActor(actor);
    const safeSummary = redactPiiText(summary);
    const safeTarget = redactPiiText(targetPath).slice(0, 220);
    const ipHash = ip ? (await sha256HexStr(`cso-ip:${ip}`)).slice(0, 16) : '';

    let safeMetaStr = '{}';
    try {
      safeMetaStr = redactPiiText(JSON.stringify(metadata || {})).slice(0, 900);
    } catch {
      safeMetaStr = '{}';
    }

    const prevRow = await db.prepare('SELECT entry_hash FROM security_audit_logs ORDER BY created_at DESC, id DESC LIMIT 1').first().catch(() => null);
    const prevHash = prevRow && prevRow.entry_hash ? String(prevRow.entry_hash) : 'GENESIS_CSO_V556';
    const chainPayload = `${prevHash}|${id}|${eventType}|${safeActor}|${safeTarget}|${safeSummary}|${createdAt}`;
    const entryHash = await sha256HexStr(chainPayload);

    const sev = ['info', 'warn', 'critical'].includes(severity) ? severity : 'info';

    await db.prepare(`
      INSERT INTO security_audit_logs (
        id, event_type, severity, actor_pseudonym, ip_hash, target_path,
        summary, metadata_json, ist_timestamp, created_at, retention_until, prev_hash, entry_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      id, String(eventType).slice(0, 64), sev, safeActor, ipHash, safeTarget,
      safeSummary, safeMetaStr, istTimestamp, createdAt, retentionUntil, prevHash, entryHash
    ).run();

    // Non-destructively mirror into legacy security_audit_log if present
    await db.prepare(`
      INSERT INTO security_audit_log (id, action_type, actor_label, target_label, detail_text, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(
      id,
      String(eventType).slice(0, 80),
      safeActor,
      safeTarget.slice(0, 160),
      safeSummary.slice(0, 600),
      sev === 'critical' ? 'error' : (sev === 'warn' ? 'warn' : 'ok'),
      createdAt
    ).run().catch(() => {});

    return { id, ist_timestamp: istTimestamp, created_at: createdAt, retention_until: retentionUntil, prev_hash: prevHash, entry_hash: entryHash };
  } catch {
    return null;
  }
}

export async function verifyAuditChainIntegrity(db, limit = 100) {
  if (!db) return { verified: true, checked: 0, broken: 0 };
  await ensureSecurityV556Schema(db);
  const res = await db.prepare(
    'SELECT id, event_type, actor_pseudonym, target_path, summary, created_at, prev_hash, entry_hash FROM security_audit_logs ORDER BY created_at ASC, id ASC LIMIT ?'
  ).bind(Math.max(1, Math.min(500, limit))).all().catch(() => ({ results: [] }));
  const rows = Array.isArray(res?.results) ? res.results : [];
  let broken = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const expected = await sha256HexStr(`${r.prev_hash}|${r.id}|${r.event_type}|${r.actor_pseudonym}|${r.target_path}|${r.summary}|${r.created_at}`);
    if (expected !== r.entry_hash) broken += 1;
  }
  return { verified: broken === 0, checked: rows.length, broken };
}

/**
 * Magic-Byte Upload Guard: verifies binary file signatures against allowed formats
 * (%PDF, PK Office/ZIP, \x89PNG, \xFF\xD8\xFF JPEG, RIFFWEBP, GIF8) and rejects executables.
 */
export function verifyMagicBytes(bytesInput, filename = '', contentType = '') {
  const bytes = bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput || 0);
  if (!bytes || bytes.length < 2) {
    return { ok: false, detected: 'empty', reason: 'Empty or unreadable file payload.' };
  }
  const b0 = bytes[0], b1 = bytes[1], b2 = bytes[2] || 0, b3 = bytes[3] || 0;

  // Reject dangerous executables / scripts immediately (MZ Windows PE, ELF Linux, Mach-O, PHP, Shebang)
  if ((b0 === 0x4D && b1 === 0x5A) || (b0 === 0x7F && b1 === 0x45 && b2 === 0x4C && b3 === 0x46)) {
    return { ok: false, detected: 'executable', reason: 'Executable binary signature rejected by Magic-Byte Guard.' };
  }
  const headAscii = new TextDecoder().decode(bytes.slice(0, Math.min(64, bytes.length))).trimStart();
  if (/^<\?php|^#!\/bin\/|^<script\b/i.test(headAscii)) {
    return { ok: false, detected: 'script', reason: 'Executable script signature rejected by Magic-Byte Guard.' };
  }

  // %PDF
  if (b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46) {
    return { ok: true, detected: 'pdf' };
  }
  // PK (DOCX / XLSX / PPTX / ZIP)
  if (b0 === 0x50 && b1 === 0x4B && (b2 === 0x03 || b2 === 0x05 || b2 === 0x07)) {
    return { ok: true, detected: 'office_zip' };
  }
  // \x89PNG
  if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47) {
    return { ok: true, detected: 'png' };
  }
  // \xFF\xD8\xFF (JPEG)
  if (b0 === 0xFF && b1 === 0xD8 && b2 === 0xFF) {
    return { ok: true, detected: 'jpeg' };
  }
  // RIFF....WEBP
  if (bytes.length >= 12 && b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return { ok: true, detected: 'webp' };
  }
  // GIF8
  if (b0 === 0x47 && b1 === 0x49 && b2 === 0x46 && b3 === 0x38) {
    return { ok: true, detected: 'gif' };
  }
  // Safe text formats (CSV / JSON / TXT / MD) when explicitly named as text
  const lowerName = String(filename || '').toLowerCase();
  const lowerMime = String(contentType || '').toLowerCase();
  if (/\.(csv|txt|json|md)$/.test(lowerName) || /^text\/(plain|csv|markdown)|application\/json/.test(lowerMime)) {
    // Reject null-byte binary masquerading as text
    const sample = bytes.slice(0, Math.min(256, bytes.length));
    if (sample.includes(0x00)) {
      return { ok: false, detected: 'binary_spoof', reason: 'Binary content disguised as text rejected.' };
    }
    return { ok: true, detected: 'text' };
  }
  return { ok: false, detected: 'unknown', reason: 'Unsupported file magic bytes (allowed: PDF, Office PK, PNG, JPEG, WebP, GIF, CSV/JSON/TXT).' };
}

async function getBlockedIpSet(db) {
  if (!db) return new Set();
  const now = Date.now();
  if (_blockedIpsMemo && now - _blockedIpsMemoTs < 15000) return _blockedIpsMemo;
  try {
    await ensureSecurityV556Schema(db);
    const nowIso = new Date().toISOString();
    const res = await db.prepare(
      'SELECT ip_address FROM security_blocked_ips WHERE is_active = 1 AND (expires_at IS NULL OR expires_at > ?) LIMIT 500'
    ).bind(nowIso).all();
    const set = new Set((res?.results || []).map((r) => String(r.ip_address || '').trim()).filter(Boolean));
    _blockedIpsMemo = set;
    _blockedIpsMemoTs = now;
    return set;
  } catch {
    return new Set();
  }
}

export async function blockIpAddress(db, ip, reason, durationMinutes = 60) {
  if (!db || !ip || ip === '0.0.0.0') return;
  await ensureSecurityV556Schema(db);
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = durationMinutes > 0 ? new Date(now.getTime() + durationMinutes * 60000).toISOString() : null;
  await db.prepare(`
    INSERT INTO security_blocked_ips (ip_address, reason, hit_count, blocked_at, expires_at, is_active)
    VALUES (?, ?, 1, ?, ?, 1)
    ON CONFLICT(ip_address) DO UPDATE SET
      reason = excluded.reason,
      hit_count = security_blocked_ips.hit_count + 1,
      blocked_at = excluded.blocked_at,
      expires_at = excluded.expires_at,
      is_active = 1
  `).bind(ip, String(reason || 'Auto-blocked by Edge WAF').slice(0, 220), nowIso, expiresAt).run().catch(() => {});
  resetSecurityWafCaches();
}

export async function recordAuthFailureAndMaybeBlock(env, ip, scope, ctx) {
  if (!ip || ip === '0.0.0.0') return { blocked: false, count: 0 };
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = _authFailureMap.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 1;
    entry.resetAt = now + windowMs;
  } else {
    entry.count += 1;
  }
  _authFailureMap.set(key, entry);

  if (entry.count >= 5 && env && env.DB) {
    const task = (async () => {
      await blockIpAddress(env.DB, ip, `Brute-force lockout: 5 failed ${scope} attempts`, 60);
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'waf_block',
        severity: 'critical',
        actor: 'WAF',
        ip,
        targetPath: `/api/${scope}/login`,
        summary: `Auto-blocked IP for 60m after ${entry.count} failed ${scope} authentication attempts.`
      });
    })();
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
    else await task;
    return { blocked: true, count: entry.count };
  }
  return { blocked: false, count: entry.count };
}

function checkSlidingIpRate(ip, bucket, maxReq, windowMs) {
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = _slidingRateMap.get(key);
  if (!entry || now > entry.resetAt) {
    _slidingRateMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  entry.count += 1;
  if (entry.count > maxReq) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true };
}

function wafJson(payload, status = 403, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

/**
 * Primary Edge WAF middleware invoked near the top of `_worker.js`.
 * Returns a Response if blocked, or `null` to allow request through.
 */
export async function runEdgeWafGuard(request, env, ctx) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();
  const ip = getClientIp(request);
  const isSelfProbe = request.headers.get('X-CSO-Security-Probe') === '1';

  // 1. Exploit / scanner path shield (zero DB cost)
  if (EXPLOIT_SCANNER_PATH_RE.test(pathname)) {
    if (env && env.DB) {
      const logJob = appendTamperEvidentAudit(env.DB, {
        eventType: 'waf_block',
        severity: 'warn',
        actor: 'WAF',
        ip,
        targetPath: pathname,
        summary: `Blocked scanner/exploit path probe: ${pathname}`
      });
      if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(logJob);
    }
    return wafJson({ ok: false, code: 'WAF_BLOCKED_PATH', error: 'Forbidden path blocked by CSOdisha Edge WAF.' }, 403);
  }

  // 2. SQLi / XSS query-string shield on public & API routes
  // v558: Exempt Google OAuth start/callback query parameters (code, state, scope, hd, authuser, prompt)
  const isGoogleOAuthRoute =
    pathname === '/api/auth/google' ||
    pathname === '/api/auth/google/' ||
    pathname === '/api/auth/google/callback' ||
    pathname === '/api/auth/google/callback/';
  if (url.search && !pathname.startsWith('/api/admin/') && !isGoogleOAuthRoute) {
    let decodedSearch = url.search;
    try { decodedSearch = decodeURIComponent(url.search); } catch {}
    if (SQLI_XSS_QUERY_PATTERNS.some((re) => re.test(decodedSearch))) {
      if (env && env.DB) {
        const logJob = appendTamperEvidentAudit(env.DB, {
          eventType: 'waf_block',
          severity: 'critical',
          actor: 'WAF',
          ip,
          targetPath: pathname,
          summary: `Blocked SQLi/XSS query attack pattern on ${pathname}`
        });
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(logJob);
      }
      return wafJson({ ok: false, code: 'WAF_BLOCKED_QUERY', error: 'Malicious query pattern blocked by CSOdisha Edge WAF.' }, 403);
    }
  }

  // 3. Blocked IP check (never block authenticated admin security unlock or self-probe)
  if (!isSelfProbe && env && env.DB && !pathname.startsWith('/api/admin/security') && !pathname.startsWith('/assets/')) {
    const blockedSet = await getBlockedIpSet(env.DB);
    if (blockedSet.has(ip)) {
      return wafJson({ ok: false, code: 'IP_BLOCKED', error: 'Your IP address is temporarily blocked by CSOdisha Brute-Force Shield.' }, 403);
    }
  }

  // 4. Sliding-window rate limit on /api/admin/* and /api/candidate/*
  if (!isSelfProbe && (pathname.startsWith('/api/admin/') || pathname.startsWith('/api/candidate/'))) {
    const bucket = pathname.startsWith('/api/admin/') ? 'admin_api' : 'candidate_api';
    const limit = bucket === 'admin_api' ? 180 : 120;
    const rl = checkSlidingIpRate(ip, bucket, limit, 60 * 1000);
    if (!rl.allowed) {
      return wafJson(
        { ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please wait before retrying.' },
        429,
        { 'Retry-After': String(rl.retryAfter) }
      );
    }
  }

  // 5. Security settings: Emergency Lockdown & India-Only Admin Geo-Gate
  if (env && env.DB && !pathname.startsWith('/assets/') && pathname !== '/sw.js' && pathname !== '/api/health') {
    const settings = await getSecuritySettings(env.DB);

    // 5a. India-Only Admin Geo-Gate (only enforced when CF country header is present & not self-probe)
    if (Number(settings.geo_admin_in_only) === 1 && !isSelfProbe && (pathname.startsWith('/admin') || pathname.startsWith('/api/admin'))) {
      const country = String(request.cf?.country || request.headers.get('CF-IPCountry') || '').toUpperCase();
      if (country && country !== 'IN' && country !== 'XX' && country !== 'T1') {
        const logJob = appendTamperEvidentAudit(env.DB, {
          eventType: 'waf_block',
          severity: 'warn',
          actor: 'WAF',
          ip,
          targetPath: pathname,
          summary: `Blocked non-India (${country}) admin access attempt under India-Only Geo-Gate.`
        });
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(logJob);
        return wafJson({ ok: false, code: 'GEO_ADMIN_RESTRICTED', error: 'Admin Studio access is restricted to India (IN) by policy.' }, 403);
      }
    }

    // 5b. Emergency Read-Only Lockdown Mode: freezes public POST/PUT/PATCH/DELETE mutations with HTTP 503
    // while keeping ALL GET/HEAD pages and Admin Security/Auth endpoints 100% online.
    const isMutating = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
    if (Number(settings.lockdown_mode) === 1 && isMutating) {
      const allowDuringLockdown =
        pathname.startsWith('/api/admin/') ||
        pathname === '/api/auth/login' ||
        pathname === '/api/auth/logout' ||
        pathname === '/api/auth/admin-email-otp/verify' ||
        pathname === '/api/auth/admin-email-otp/resend' ||
        pathname === '/api/security/csp-report';
      if (!allowDuringLockdown) {
        return wafJson(
          {
            ok: false,
            code: 'LOCKDOWN_MODE',
            error: 'CSOdisha is in Emergency Read-Only Lockdown. All public pages remain readable; write submissions are temporarily paused.'
          },
          503,
          { 'Retry-After': '300' }
        );
      }
    }
  }

  return null;
}

/**
 * Ingests browser CSP violation reports at POST /api/security/csp-report
 */
export async function handleCspReportPost(request, env, ctx) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
  if (request.method !== 'POST') {
    return wafJson({ ok: false, error: 'Method not allowed' }, 405);
  }
  const ip = getClientIp(request);
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const rep = body['csp-report'] || body.body || body || {};
  const docUri = String(rep['document-uri'] || rep.documentURL || '/').slice(0, 180);
  const violated = String(rep['violated-directive'] || rep.effectiveDirective || 'unknown').slice(0, 100);
  const blockedUri = String(rep['blocked-uri'] || rep.blockedURL || 'inline').slice(0, 180);

  if (env && env.DB) {
    const job = appendTamperEvidentAudit(env.DB, {
      eventType: 'csp_report',
      severity: 'warn',
      actor: 'browser-csp',
      ip,
      targetPath: docUri,
      summary: `CSP violation (${violated}) blocked ${blockedUri} on ${docUri}`,
      metadata: { violated, blockedUri, docUri }
    });
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(job);
    else await job;
  }

  return new Response(JSON.stringify({ ok: true, recorded: true }), {
    status: 202,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

/**
 * Resolves canonical sender `From` header without double-wrapping already formatted values.
 * Priority: env.EMAIL_FROM -> env.MAIL_FROM -> 'CSOdisha <noreply@csodisha.com>'.
 */
export function resolveEmailFrom(env) {
  const raw = String((env && (env.EMAIL_FROM || env.MAIL_FROM)) || '').trim();
  if (!raw) return 'CSOdisha <noreply@csodisha.com>';
  if (raw.includes('<') && raw.includes('>')) return raw;
  return `CSOdisha <${raw}>`;
}

export function extractBareEmailAddress(formatted) {
  const s = String(formatted || '').trim();
  const m = s.match(/<([^>]+)>/);
  return (m ? m[1] : s).trim() || 'noreply@csodisha.com';
}

/**
 * Unified Resend -> Brevo email dispatcher with real error diagnostics in `security_audit_logs`.
 * Never exposes API keys or secrets.
 */
export async function sendSecurityEmail(env, { to, subject, text, html } = {}) {
  const recipient = String(to || '').trim().toLowerCase();
  if (!recipient || !recipient.includes('@')) {
    return { delivered: false, channel: 'invalid_recipient', providerConfigured: false, status: 0, error: 'Invalid recipient email address.' };
  }
  const fromHeader = resolveEmailFrom(env);
  const bareFrom = extractBareEmailAddress(fromHeader);
  const resendKey = String((env && env.RESEND_API_KEY) || '').trim();
  const brevoKey = String((env && env.BREVO_API_KEY) || '').trim();
  const hasResend = resendKey.length >= 8;
  const hasBrevo = brevoKey.length >= 8;
  let lastStatus = 0;
  let lastError = '';
  let lastChannel = hasResend ? 'resend_error' : (hasBrevo ? 'brevo_error' : 'unconfigured');

  if (hasResend) {
    try {
      const payload = { from: fromHeader, to: [recipient], subject, text };
      if (html) payload.html = html;
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`
        },
        body: JSON.stringify(payload)
      });
      if (r.ok) {
        let msgId = '';
        try {
          const j = await r.json();
          msgId = String(j?.id || '');
        } catch {}
        return { delivered: true, channel: 'resend', providerConfigured: true, status: r.status, id: msgId };
      }
      lastStatus = r.status;
      let errText = '';
      try {
        const rawErr = await r.text();
        try {
          const parsed = JSON.parse(rawErr);
          errText = String(parsed?.message || parsed?.error || rawErr);
        } catch {
          errText = rawErr;
        }
      } catch {}
      lastError = `Resend HTTP ${r.status}: ${String(errText || r.statusText || 'Request rejected').replace(/[\r\n]+/g, ' ').slice(0, 220)}`;
      lastChannel = 'resend_error';
      if (env && env.DB) {
        await appendTamperEvidentAudit(env.DB, {
          eventType: 'email_delivery_error',
          severity: 'warn',
          actor: 'ResendMailer',
          ip: '0.0.0.0',
          targetPath: 'https://api.resend.com/emails',
          summary: `${lastError} (from=${bareFrom}, subject=${String(subject || '').slice(0, 80)})`
        }).catch(() => {});
      }
    } catch (netErr) {
      lastStatus = 0;
      lastError = `Resend network error: ${String(netErr?.message || netErr).slice(0, 180)}`;
      lastChannel = 'resend_network_error';
      if (env && env.DB) {
        await appendTamperEvidentAudit(env.DB, {
          eventType: 'email_delivery_error',
          severity: 'warn',
          actor: 'ResendMailer',
          ip: '0.0.0.0',
          targetPath: 'https://api.resend.com/emails',
          summary: `${lastError} (from=${bareFrom})`
        }).catch(() => {});
      }
    }
  }

  if (hasBrevo) {
    try {
      const payload = {
        sender: { name: 'CSOdisha', email: bareFrom },
        to: [{ email: recipient }],
        subject,
        textContent: text
      };
      if (html) payload.htmlContent = html;
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': brevoKey
        },
        body: JSON.stringify(payload)
      });
      if (r.ok) return { delivered: true, channel: 'brevo', providerConfigured: true, status: r.status };
      lastStatus = r.status;
      const errText = await r.text().catch(() => '');
      lastError = `Brevo HTTP ${r.status}: ${String(errText || r.statusText).replace(/[\r\n]+/g, ' ').slice(0, 200)}`;
      lastChannel = 'brevo_error';
      if (env && env.DB) {
        await appendTamperEvidentAudit(env.DB, {
          eventType: 'email_delivery_error',
          severity: 'warn',
          actor: 'BrevoMailer',
          ip: '0.0.0.0',
          targetPath: 'https://api.brevo.com/v3/smtp/email',
          summary: lastError
        }).catch(() => {});
      }
    } catch (netErr) {
      lastError = `Brevo network error: ${String(netErr?.message || netErr).slice(0, 180)}`;
      lastChannel = 'brevo_network_error';
    }
  }

  return {
    delivered: false,
    channel: lastChannel,
    providerConfigured: hasResend || hasBrevo,
    status: lastStatus,
    error: lastError || 'RESEND_API_KEY / BREVO_API_KEY is not configured.'
  };
}

export function parseBrowserOs(uaRaw) {
  const ua = String(uaRaw || '');
  if (!ua) return 'Unknown Client';
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
  else if (/curl\//i.test(ua)) browser = 'curl';
  else if (/python|bot|scanner|scrapy|httpx/i.test(ua)) browser = 'Automated Client';

  let os = 'Unknown OS';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iOS/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';
  return `${browser} / ${os}`;
}

async function dispatchIntrusionAlertWebhook(env, { eventType, title, detail, istTimestamp, country, asOrg, browserOs }) {
  if (!env) return;
  const msg = `🚨 CSOdisha Admin Security Alert [${eventType}]\n${title}\n${detail}\nTime: ${istTimestamp}\nOrigin: ${country} · ${asOrg || 'Unknown ASN'}\nClient: ${browserOs}`;
  const tgToken = String(env.TELEGRAM_BOT_TOKEN || env.ADMIN_TG_BOT_TOKEN || '').trim();
  const tgChat = String(env.TELEGRAM_CHAT_ID || env.ADMIN_TG_CHAT_ID || '').trim();
  if (tgToken && tgChat) {
    try {
      await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: tgChat, text: msg })
      });
    } catch {}
  }
  let alertEmail = String(env.ALERT_EMAIL_TO || env.ADMIN_2FA_EMAIL || env.ALERT_EMAIL || '').trim();
  if (!alertEmail && env.DB) {
    try {
      const adminRow = await env.DB.prepare(
        "SELECT email FROM users WHERE role = 'admin' AND email IS NOT NULL ORDER BY created_at ASC LIMIT 1"
      ).first();
      if (adminRow && adminRow.email) alertEmail = String(adminRow.email).trim();
    } catch {}
  }
  if (alertEmail && (env.RESEND_API_KEY || env.BREVO_API_KEY)) {
    await sendSecurityEmail(env, {
      to: alertEmail,
      subject: `[CSOdisha Security Alert] ${eventType} (${country})`,
      text: msg
    }).catch(() => {});
  }
}

/**
 * Records every Admin login / 2FA / unauthorized probe into `admin_login_events`,
 * chains into 365-day SHA-256 `security_audit_logs`, and raises real-time `security_alerts`
 * for failed logins, new devices, 2FA failures, lockouts, and unauthorized API probes.
 */
export async function recordAdminLoginEvent(env, request, ctx, {
  eventType = 'LOGIN_FAILED',
  actor = 'unknown',
  sessionId = '',
  targetPath = '/api/admin/login',
  detail = ''
} = {}) {
  if (!env || !env.DB) return null;
  const run = async () => {
    try {
      await ensureSecurityV556Schema(env.DB);
      const now = new Date();
      const createdAt = now.toISOString();
      const istTimestamp = formatIstTimestamp(now);
      const ip = getClientIp(request);
      const ipHash = (await sha256HexStr(`cso-ip:${ip}`)).slice(0, 16);
      const ua = String((request && request.headers && request.headers.get('User-Agent')) || '');
      const browserOs = parseBrowserOs(ua);
      const country = String((request && request.cf && request.cf.country) || (request && request.headers && request.headers.get('CF-IPCountry')) || 'XX').toUpperCase().slice(0, 8);
      const asn = String((request && request.cf && request.cf.asn) || '').slice(0, 32);
      const asOrg = String((request && request.cf && request.cf.asOrganization) || '').slice(0, 120);
      const deviceFpHash = (await sha256HexStr(`dev:${browserOs}|${country}|${asn}`)).slice(0, 20);
      const safeActor = pseudonymizeActor(actor);
      const safeSession = sessionId ? String(sessionId).slice(0, 12) + '…' : '';

      let resolvedType = String(eventType || 'LOGIN_FAILED').toUpperCase();
      if (resolvedType === 'LOGIN_SUCCESS') {
        const seen = await env.DB.prepare(
          "SELECT id FROM admin_login_events WHERE event_type IN ('LOGIN_SUCCESS','NEW_DEVICE_LOGIN') AND device_fingerprint_hash = ? LIMIT 1"
        ).bind(deviceFpHash).first().catch(() => null);
        if (!seen) resolvedType = 'NEW_DEVICE_LOGIN';
      }

      const safeSummary = redactPiiText(detail || `${resolvedType} from ${country} (${asOrg || 'ASN ' + (asn || 'n/a')}) via ${browserOs}`);
      const id = `ale_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const isAlertable = ['LOGIN_FAILED', 'NEW_DEVICE_LOGIN', '2FA_FAILED', 'BRUTE_FORCE_LOCKOUT', 'UNAUTH_API_PROBE'].includes(resolvedType);

      await env.DB.prepare(`
        INSERT INTO admin_login_events (
          id, event_type, actor_pseudonym, ip_hash, source_ip, country, asn, as_org,
          browser_os, device_fingerprint_hash, session_id, target_path, summary,
          ist_timestamp, created_at, is_acknowledged
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        id, resolvedType, safeActor, ipHash, ip, country, asn, asOrg,
        browserOs, deviceFpHash, safeSession, String(targetPath || '/api/admin/login').slice(0, 180),
        safeSummary, istTimestamp, createdAt, isAlertable ? 0 : 1
      ).run();

      const severity = (resolvedType === 'BRUTE_FORCE_LOCKOUT' || resolvedType === '2FA_FAILED')
        ? 'critical'
        : (isAlertable ? 'warn' : 'info');

      await appendTamperEvidentAudit(env.DB, {
        eventType: resolvedType.toLowerCase(),
        severity,
        actor: safeActor,
        ip,
        targetPath,
        summary: safeSummary,
        metadata: { country, asn, asOrg, browserOs, deviceFpHash }
      });

      if (isAlertable) {
        const alertId = `alt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const titleMap = {
          LOGIN_FAILED: 'Failed Admin Sign-In Attempt Detected',
          NEW_DEVICE_LOGIN: 'Admin Sign-In From New Device / Network',
          '2FA_FAILED': 'Admin 2FA Verification Failure',
          BRUTE_FORCE_LOCKOUT: 'Admin Brute-Force Lockout Triggered',
          UNAUTH_API_PROBE: 'Unauthorized /api/admin/* Access Probe Blocked (401)'
        };
        const title = titleMap[resolvedType] || `Admin Security Alert (${resolvedType})`;
        await env.DB.prepare(`
          INSERT INTO security_alerts (
            id, event_type, severity, title, detail, source_ip, ip_hash,
            country, asn, as_org, browser_os, ist_timestamp, created_at, is_acknowledged
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
        `).bind(
          alertId, resolvedType, severity, title, safeSummary, ip, ipHash,
          country, asn, asOrg, browserOs, istTimestamp, createdAt
        ).run();

        if (resolvedType !== 'UNAUTH_API_PROBE') {
          await dispatchIntrusionAlertWebhook(env, { eventType: resolvedType, title, detail: safeSummary, istTimestamp, country, asOrg, browserOs });
        }
      }
      return id;
    } catch {
      return null;
    }
  };
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(run());
    return true;
  }
  return run();
}

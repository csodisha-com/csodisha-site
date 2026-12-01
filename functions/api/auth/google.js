/**
 * Cloudflare Pages / Worker Functions — Candidate Google OAuth 2.0 (Authorization Code Flow)
 * Routes:
 *   GET /api/auth/google  (and /api/auth/google/)
 *   GET /api/auth/google/callback  (and /api/auth/google/callback/)
 *
 * v558 Hardening:
 * - Canonical `redirect_uri` resolution (`https://csodisha.com/api/auth/google/callback` for
 *   csodisha.com & www.csodisha.com) with pre-OAuth `www.` normalization so cookies always match.
 * - Dual OAuth `state` verification: `Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600` cookie
 *   paired with single-use SHA-256 `oauth_states` D1 store (survives mobile WebView cookie drops).
 * - Runtime `PRAGMA table_info` schema inspection for resilient `users`, `candidates`, and
 *   optional `candidate_users` upserts (`email_verified = 1`, PBKDF2-compatible salt + sentinel
 *   `password_hash`, `account_locked` / `is_blocked` / `users.status` suspension checks).
 * - Structured `GOOGLE_OAUTH_FAILED` diagnostic logging to `security_audit_logs` (zero secrets).
 * - Strictly isolated to Candidate accounts. Never authenticates RBAC admin/editor accounts.
 */

import {
  bufToHex,
  generateSalt,
  normalizeEmail,
  sanitizeFullName,
  constantTimeEqual,
  createSession,
  buildSessionCookie,
  ensureCandidateAuthSchema
} from './_utils.js';
import {
  ensureSecurityV556Schema,
  appendTamperEvidentAudit,
  getClientIp,
  sha256HexStr
} from '../../_lib/security-waf-v556.js';

const OAUTH_STATE_COOKIE = 'cso_oauth_state';
const OAUTH_STATE_TTL_SECONDS = 600;
const OAUTH_IDEMPOTENCY_GRACE_MS = 15000;
const OAUTH_INFLIGHT_POLL_MAX_MS = 5000;
const OAUTH_INFLIGHT_POLL_DELAY_MS = 400;
const OAUTH_INFLIGHT_POLL_ATTEMPTS = 3;
const CANONICAL_PROD_ORIGIN = 'https://csodisha.com';

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeConsumedAtMs(rawVal) {
  const n = Number(rawVal || 0);
  if (!n || !Number.isFinite(n)) return 0;
  return n < 1e12 ? n * 1000 : n;
}

let _oauthStatesSchemaReady = null;
const _tableColsCache = new Map();

function resolveCanonicalOrigin(url) {
  const host = String(url.hostname || '').toLowerCase();
  if (host === 'csodisha.com' || host === 'www.csodisha.com') {
    return CANONICAL_PROD_ORIGIN;
  }
  return url.origin;
}

function buildRedirectUri(url) {
  return `${resolveCanonicalOrigin(url)}/api/auth/google/callback`;
}

function redirectWithCookies(location, cookies = []) {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    Pragma: 'no-cache'
  });
  for (const c of cookies) {
    if (c) headers.append('Set-Cookie', c);
  }
  return new Response(null, { status: 302, headers });
}

function buildStateCookie(value, maxAge = OAUTH_STATE_TTL_SECONDS) {
  return `${OAUTH_STATE_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearStateCookies() {
  return [
    `${OAUTH_STATE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
    `${OAUTH_STATE_COOKIE}=; Path=/api/auth/google; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
  ];
}

function sanitizeSafeNext(raw) {
  const s = String(raw || '').trim();
  if (!s || !s.startsWith('/') || s.startsWith('//')) return '';
  if (/^\/(?:login|signup|reset-password)(?:\.html)?(?:\/|$|\?)/i.test(s)) return '';
  return s.slice(0, 300);
}

function parseStateCookie(request) {
  const cookie = request.headers.get('Cookie') || '';
  const regex = /(?:^|;\s*)cso_oauth_state=([^;]+)/g;
  let match;
  let valid = null;
  while ((match = regex.exec(cookie)) !== null) {
    try {
      const decoded = decodeURIComponent(match[1].trim());
      const parts = decoded.split(':');
      const state = parts[0] || '';
      const mode = parts[1] === 'signup' ? 'signup' : 'login';
      const next = parts.length >= 3 ? sanitizeSafeNext(parts.slice(2).join(':')) : '';
      if (state && /^[0-9a-f]{32,64}$/i.test(state)) {
        valid = { state, mode, next };
      }
    } catch (_e) {}
  }
  return valid;
}

function decodeJwtPayload(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const binary = atob(b64 + pad);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  } catch (_e) {
    return null;
  }
}

function generateOAuthState() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return bufToHex(bytes.buffer);
}

function generateUnusablePasswordHash() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return 'oauth_google_disabled_' + bufToHex(bytes.buffer);
}

async function ensureOAuthStatesSchema(db) {
  if (!db) return;
  if (!_oauthStatesSchemaReady) {
    _oauthStatesSchemaReady = (async () => {
      await db.prepare(`
        CREATE TABLE IF NOT EXISTS oauth_states (
          state_hash TEXT PRIMARY KEY,
          mode TEXT NOT NULL DEFAULT 'login',
          next_path TEXT DEFAULT '',
          created_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL,
          consumed_at INTEGER,
          result_redirect TEXT,
          result_session_token TEXT
        )
      `).run();

      // Idempotent column upgrades for existing live oauth_states tables
      const info = await db.prepare('PRAGMA table_info(oauth_states)').all().catch(() => ({ results: [] }));
      const existing = new Set((info?.results || []).map((r) => String(r.name || '').trim()));
      const requiredCols = [
        ['consumed_at', 'INTEGER'],
        ['result_redirect', 'TEXT'],
        ['result_session_token', 'TEXT']
      ];
      for (const [col, type] of requiredCols) {
        if (!existing.has(col)) {
          await db.prepare(`ALTER TABLE oauth_states ADD COLUMN ${col} ${type}`).run().catch(() => {});
        }
      }
    })().catch((err) => {
      _oauthStatesSchemaReady = null;
      throw err;
    });
  }
  await _oauthStatesSchemaReady;
}

async function getTableColumns(db, tableName) {
  if (!db) return new Set();
  if (_tableColsCache.has(tableName)) return _tableColsCache.get(tableName);
  try {
    const res = await db.prepare(`PRAGMA table_info(${tableName})`).all();
    const cols = new Set((res?.results || []).map((r) => String(r.name || '').trim()).filter(Boolean));
    if (cols.size > 0) _tableColsCache.set(tableName, cols);
    return cols;
  } catch {
    return new Set();
  }
}

async function logGoogleOAuthDiagnostic(env, request, ctx, code, detail, severity = 'warn') {
  if (!env || !env.DB) return;
  const ip = getClientIp(request);
  const pathname = (() => {
    try { return new URL(request.url).pathname; } catch { return '/api/auth/google/callback'; }
  })();
  const safeCode = String(code || 'unknown').replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 64);
  const safeDetail = String(detail || '').replace(/[\r\n]+/g, ' ').slice(0, 260);
  const task = (async () => {
    try {
      await ensureSecurityV556Schema(env.DB);
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'GOOGLE_OAUTH_FAILED',
        severity,
        actor: 'GoogleOAuth',
        ip,
        targetPath: pathname,
        summary: `[${safeCode}] ${safeDetail}`
      });
    } catch {}
  })();
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
  else await task;
}

async function persistOAuthState(env, ctx, { state, mode, nextPath }) {
  if (!env || !env.DB) return;
  try {
    await ensureOAuthStatesSchema(env.DB);
    const nowMs = Date.now();
    const nowUnix = Math.floor(nowMs / 1000);
    const expiresAt = nowUnix + OAUTH_STATE_TTL_SECONDS;
    const stateHash = await sha256HexStr(state);
    await env.DB.prepare(`
      INSERT OR REPLACE INTO oauth_states (
        state_hash, mode, next_path, created_at, expires_at, consumed_at, result_redirect, result_session_token
      ) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL)
    `).bind(stateHash, mode, nextPath || '', nowUnix, expiresAt).run();
    const prune = Promise.all([
      env.DB.prepare('DELETE FROM oauth_states WHERE expires_at < ?').bind(nowUnix - 3600).run().catch(() => {}),
      env.DB.prepare('UPDATE oauth_states SET result_session_token = NULL WHERE result_session_token IS NOT NULL AND consumed_at IS NOT NULL AND consumed_at < ?')
        .bind(nowMs - OAUTH_IDEMPOTENCY_GRACE_MS).run().catch(() => {})
    ]);
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(prune);
  } catch {}
}

async function persistOAuthResult(env, stateHash, resultRedirect, resultSessionToken = '') {
  if (!env || !env.DB || !stateHash || !resultRedirect) return;
  try {
    await ensureOAuthStatesSchema(env.DB);
    await env.DB.prepare(
      'UPDATE oauth_states SET result_redirect = ?, result_session_token = ? WHERE state_hash = ?'
    ).bind(resultRedirect, resultSessionToken || null, stateHash).run();
  } catch {}
}

async function resolveGraceWindowReplay(db, stateHash, initialRow, parsedCookie) {
  const mode = (parsedCookie && parsedCookie.mode) || (initialRow.mode === 'signup' ? 'signup' : 'login');
  const next = (parsedCookie && parsedCookie.next) || sanitizeSafeNext(initialRow.next_path);
  const consumedMs = normalizeConsumedAtMs(initialRow.consumed_at);
  const ageMs = Date.now() - consumedMs;

  // Outside the 15-second grace window: true replay attack -> reject and scrub any cached token
  if (ageMs > OAUTH_IDEMPOTENCY_GRACE_MS) {
    await db.prepare('UPDATE oauth_states SET result_session_token = NULL WHERE state_hash = ?')
      .bind(stateHash).run().catch(() => {});
    return { ok: false, reason: 'state_already_consumed', mode, next, stateHash };
  }

  // First request already saved its completed redirect/session within the 15-second grace window
  if (initialRow.result_redirect) {
    return {
      ok: true,
      idempotentReplay: true,
      resultRedirect: initialRow.result_redirect,
      resultSessionToken: initialRow.result_session_token || '',
      mode,
      next,
      stateHash
    };
  }

  // First request is still mid-flight within 5 seconds: poll briefly (400ms x 3) for completed redirect
  if (ageMs <= OAUTH_INFLIGHT_POLL_MAX_MS) {
    for (let attempt = 0; attempt < OAUTH_INFLIGHT_POLL_ATTEMPTS; attempt++) {
      await sleepMs(OAUTH_INFLIGHT_POLL_DELAY_MS);
      const latest = await db.prepare(
        'SELECT result_redirect, result_session_token FROM oauth_states WHERE state_hash = ? LIMIT 1'
      ).bind(stateHash).first().catch(() => null);
      if (latest && latest.result_redirect) {
        return {
          ok: true,
          idempotentReplay: true,
          resultRedirect: latest.result_redirect,
          resultSessionToken: latest.result_session_token || '',
          mode,
          next,
          stateHash
        };
      }
    }
  }

  // Still inside 15s grace window after polling (first request completed or stalled without result_redirect)
  return {
    ok: true,
    idempotentReplay: true,
    resultRedirect: next || '/student-dashboard/',
    resultSessionToken: '',
    mode,
    next,
    stateHash
  };
}

async function verifyAndConsumeOAuthState(env, request, returnedState) {
  const parsedCookie = parseStateCookie(request);
  const nowMs = Date.now();
  const nowUnix = Math.floor(nowMs / 1000);

  // If the browser sent a state cookie that disagrees with Google's returned state, reject immediately.
  if (parsedCookie && !constantTimeEqual(returnedState, parsedCookie.state)) {
    return { ok: false, reason: 'state_cookie_mismatch', mode: parsedCookie.mode, next: parsedCookie.next };
  }

  let dbRow = null;
  if (env && env.DB) {
    try {
      await ensureOAuthStatesSchema(env.DB);
      const stateHash = await sha256HexStr(returnedState);
      dbRow = await env.DB.prepare(
        'SELECT state_hash, mode, next_path, expires_at, consumed_at, result_redirect, result_session_token FROM oauth_states WHERE state_hash = ? LIMIT 1'
      ).bind(stateHash).first();
      if (dbRow) {
        if (dbRow.consumed_at) {
          return await resolveGraceWindowReplay(env.DB, stateHash, dbRow, parsedCookie);
        }
        if (Number(dbRow.expires_at || 0) < nowUnix) {
          return { ok: false, reason: 'state_expired', mode: dbRow.mode || 'login', next: sanitizeSafeNext(dbRow.next_path) };
        }
        const upd = await env.DB.prepare(
          'UPDATE oauth_states SET consumed_at = ? WHERE state_hash = ? AND consumed_at IS NULL'
        ).bind(nowMs, stateHash).run();
        if (upd?.meta && Number(upd.meta.changes || 0) === 0) {
          // Concurrent duplicate callback beat us by milliseconds — re-read and serve idempotently within 15s grace window
          const racedRow = await env.DB.prepare(
            'SELECT state_hash, mode, next_path, expires_at, consumed_at, result_redirect, result_session_token FROM oauth_states WHERE state_hash = ? LIMIT 1'
          ).bind(stateHash).first().catch(() => null);
          if (racedRow && racedRow.consumed_at) {
            return await resolveGraceWindowReplay(env.DB, stateHash, racedRow, parsedCookie);
          }
          return { ok: false, reason: 'state_replay_blocked', mode: dbRow.mode || 'login', next: sanitizeSafeNext(dbRow.next_path) };
        }
        return {
          ok: true,
          stateHash,
          mode: (parsedCookie && parsedCookie.mode) || (dbRow.mode === 'signup' ? 'signup' : 'login'),
          next: (parsedCookie && parsedCookie.next) || sanitizeSafeNext(dbRow.next_path)
        };
      }
    } catch {}
  }

  // Cookie matched cleanly even if D1 state write was skipped or transiently unavailable
  if (parsedCookie && constantTimeEqual(returnedState, parsedCookie.state)) {
    return { ok: true, stateHash: '', mode: parsedCookie.mode, next: parsedCookie.next };
  }

  return { ok: false, reason: 'state_missing_cookie_and_db', mode: 'login', next: '' };
}

function buildDynamicInsert(tableName, colsSet, record) {
  const cols = [];
  const placeholders = [];
  const values = [];
  for (const [k, v] of Object.entries(record)) {
    if (!colsSet.has(k)) continue;
    cols.push(k);
    placeholders.push('?');
    values.push(v);
  }
  return {
    sql: `INSERT INTO ${tableName} (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`,
    values
  };
}

function buildDynamicUpdateById(tableName, colsSet, idValue, updates) {
  const sets = [];
  const values = [];
  for (const [k, spec] of Object.entries(updates)) {
    if (!colsSet.has(k)) continue;
    if (spec && typeof spec === 'object' && spec.sqlExpr) {
      sets.push(`${k} = ${spec.sqlExpr}`);
      if (Array.isArray(spec.binds)) values.push(...spec.binds);
    } else {
      sets.push(`${k} = ?`);
      values.push(spec);
    }
  }
  if (!sets.length) return null;
  values.push(idValue);
  return {
    sql: `UPDATE ${tableName} SET ${sets.join(', ')} WHERE id = ?`,
    values
  };
}

export async function handleGoogleAuthStart({ request, env, ctx }) {
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const fallbackPath = mode === 'signup' ? '/signup.html' : '/login.html';

  // Normalize www.csodisha.com -> https://csodisha.com BEFORE setting state cookie so cookie origin matches callback origin
  if (String(url.hostname || '').toLowerCase() === 'www.csodisha.com') {
    const canonicalStart = new URL('/api/auth/google', CANONICAL_PROD_ORIGIN);
    canonicalStart.search = url.search;
    return redirectWithCookies(canonicalStart.toString());
  }

  const clientId = env && env.GOOGLE_CLIENT_ID ? String(env.GOOGLE_CLIENT_ID).trim() : '';
  const clientSecret = env && env.GOOGLE_CLIENT_SECRET ? String(env.GOOGLE_CLIENT_SECRET).trim() : '';
  if (!clientId) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'missing_client_id', 'GOOGLE_CLIENT_ID secret is not configured.');
    return redirectWithCookies(`${fallbackPath}?error=google_not_configured`);
  }
  if (!clientSecret) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'missing_client_secret', 'GOOGLE_CLIENT_SECRET secret is not configured.');
    return redirectWithCookies(`${fallbackPath}?error=google_not_configured`);
  }

  const state = generateOAuthState();
  const nextPath = sanitizeSafeNext(url.searchParams.get('next') || url.searchParams.get('redirect'));
  const redirectUri = buildRedirectUri(url);

  await persistOAuthState(env, ctx, { state, mode, nextPath });

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');

  const statePayload = nextPath ? `${state}:${mode}:${nextPath}` : `${state}:${mode}`;
  return redirectWithCookies(authUrl.toString(), [buildStateCookie(statePayload)]);
}

export async function handleGoogleAuthCallback({ request, env, ctx }) {
  const url = new URL(request.url);
  const clearedCookies = clearStateCookies();

  const oauthError = url.searchParams.get('error');
  const code = url.searchParams.get('code') || '';
  const returnedState = url.searchParams.get('state') || '';

  if (oauthError) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'oauth_provider_error', `Google returned error=${oauthError}`);
    return redirectWithCookies('/login.html?error=google_auth_failed', clearedCookies);
  }

  if (!code || !returnedState || !/^[0-9a-f]{32,64}$/i.test(returnedState)) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'missing_code_or_state', 'Callback missing valid OAuth code or state parameter.');
    return redirectWithCookies('/login.html?error=google_auth_failed', clearedCookies);
  }

  const stateCheck = await verifyAndConsumeOAuthState(env, request, returnedState);
  const mode = stateCheck.mode === 'signup' ? 'signup' : 'login';
  const nextPath = stateCheck.next || '';
  const fallbackPath = mode === 'signup' ? '/signup.html' : '/login.html';

  if (!stateCheck.ok) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'state_mismatch', `OAuth state verification failed (${stateCheck.reason}).`);
    return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
  }

  // v559: Idempotent duplicate callback within 15-second grace window — return exact saved 302 & session cookie without logging error
  if (stateCheck.idempotentReplay) {
    const replayCookies = stateCheck.resultSessionToken
      ? [buildSessionCookie(stateCheck.resultSessionToken), ...clearedCookies]
      : clearedCookies;
    return redirectWithCookies(stateCheck.resultRedirect || '/student-dashboard/', replayCookies);
  }

  const stateHash = stateCheck.stateHash || '';

  const clientId = env && env.GOOGLE_CLIENT_ID ? String(env.GOOGLE_CLIENT_ID).trim() : '';
  const clientSecret = env && env.GOOGLE_CLIENT_SECRET ? String(env.GOOGLE_CLIENT_SECRET).trim() : '';
  if (!clientId) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'missing_client_id', 'GOOGLE_CLIENT_ID missing during callback.');
    return redirectWithCookies(`${fallbackPath}?error=google_not_configured`, clearedCookies);
  }
  if (!clientSecret) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'missing_client_secret', 'GOOGLE_CLIENT_SECRET missing during callback.');
    return redirectWithCookies(`${fallbackPath}?error=google_not_configured`, clearedCookies);
  }
  if (!env || !env.DB) {
    await logGoogleOAuthDiagnostic(env, request, ctx, 'missing_db', 'D1 database binding unavailable during Google OAuth callback.', 'critical');
    return redirectWithCookies(`${fallbackPath}?error=google_not_configured`, clearedCookies);
  }

  try {
    await ensureCandidateAuthSchema(env);
    await ensureSecurityV556Schema(env.DB);
    const redirectUri = buildRedirectUri(url);

    let tokenRes;
    try {
      tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        }).toString()
      });
    } catch (netErr) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'token_exchange_network_error', `Network failure contacting oauth2.googleapis.com: ${String(netErr?.message || netErr).slice(0, 120)}`);
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    if (!tokenRes.ok) {
      let safeErrCode = 'unknown';
      let safeErrDesc = '';
      try {
        const errBody = await tokenRes.json();
        safeErrCode = String(errBody?.error || 'unknown').slice(0, 60);
        safeErrDesc = String(errBody?.error_description || '').slice(0, 140);
      } catch {}
      await logGoogleOAuthDiagnostic(
        env,
        request,
        ctx,
        `token_exchange_${tokenRes.status}`,
        `Google token exchange failed (HTTP ${tokenRes.status}, error=${safeErrCode}, desc=${safeErrDesc}, redirect_uri=${redirectUri}).`
      );
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    const tokenData = await tokenRes.json().catch(() => null);
    if (!tokenData || (!tokenData.access_token && !tokenData.id_token)) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'token_missing_payload', 'Google token response contained neither access_token nor id_token.');
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    const idClaims = tokenData.id_token ? decodeJwtPayload(tokenData.id_token) : null;
    if (idClaims && idClaims.aud && idClaims.aud !== clientId) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'id_token_aud_mismatch', 'Google ID token audience does not match GOOGLE_CLIENT_ID.');
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    let profile = idClaims && typeof idClaims === 'object' ? { ...idClaims } : {};
    if (tokenData.access_token) {
      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      }).catch(() => null);
      if (userInfoRes && userInfoRes.ok) {
        const ui = await userInfoRes.json().catch(() => null);
        if (ui && typeof ui === 'object') {
          profile = { ...profile, ...ui };
        }
      }
    }

    if (profile.aud && profile.aud !== clientId) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'id_token_aud_mismatch', 'Merged Google profile audience mismatch.');
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    const googleSub = String(profile.sub || '').trim();
    const cleanEmail = normalizeEmail(profile.email || '');
    const emailVerified = profile.email_verified === true || profile.email_verified === 'true' || profile.email_verified === 1;

    if (!googleSub || !cleanEmail) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'userinfo_missing_identity', 'Google profile missing sub or email.');
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }
    if (!emailVerified) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'email_not_verified', 'Google account email is not verified.');
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    const avatarUrl = typeof profile.picture === 'string' && profile.picture.startsWith('https://')
      ? profile.picture.slice(0, 500)
      : null;

    const rawName = String(profile.name || cleanEmail.split('@')[0] || 'Candidate Aspirant');
    const nameCheck = sanitizeFullName(rawName);
    const fullName = nameCheck.value || 'Candidate Aspirant';

    const nowUnix = Math.floor(Date.now() / 1000);
    const nowIso = new Date().toISOString();

    // Runtime schema inspection across users, candidates, and optional candidate_users
    const [userCols, candCols, candUsersCols] = await Promise.all([
      getTableColumns(env.DB, 'users'),
      getTableColumns(env.DB, 'candidates'),
      getTableColumns(env.DB, 'candidate_users')
    ]);

    const userRow = await env.DB.prepare(
      'SELECT * FROM users WHERE google_sub = ? OR LOWER(email) = ? LIMIT 1'
    ).bind(googleSub, cleanEmail).first();

    // Admin isolation: never allow Google OAuth to sign into staff/admin accounts
    if (userRow && (userRow.role === 'admin' || userRow.role === 'editor')) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'admin_google_blocked', 'Blocked Google OAuth attempt for staff/admin email.');
      await persistOAuthResult(env, stateHash, '/login.html?error=google_admin_blocked', '');
      return redirectWithCookies('/login.html?error=google_admin_blocked', clearedCookies);
    }

    const candRow = await env.DB.prepare(
      'SELECT * FROM candidates WHERE google_sub = ? OR LOWER(email) = ? LIMIT 1'
    ).bind(googleSub, cleanEmail).first();

    // Respect account suspension / lock across users.status, candidates.account_locked / is_blocked
    const userStatus = userRow && userRow.status ? String(userRow.status).toLowerCase() : 'active';
    const isBlockedUser = userStatus === 'blocked' || userStatus === 'suspended' || userStatus === 'banned';
    const isLockedCand = Boolean(
      candRow && (
        Number(candRow.account_locked || 0) === 1 ||
        Number(candRow.is_blocked || 0) === 1 ||
        ['blocked', 'suspended', 'banned'].includes(String(candRow.status || '').toLowerCase())
      )
    );
    if (isBlockedUser || isLockedCand) {
      await logGoogleOAuthDiagnostic(env, request, ctx, 'account_locked', 'Blocked Google OAuth sign-in for suspended/locked candidate account.');
      await persistOAuthResult(env, stateHash, '/login.html?error=account_restricted', '');
      return redirectWithCookies('/login.html?error=account_restricted', clearedCookies);
    }

    let userId;
    let isNew = false;

    try {
      if (userRow || candRow) {
        userId = (userRow && userRow.id) || (candRow && candRow.id);

        // 1) Upsert `users` FIRST so sessions FK (`REFERENCES users(id)`) is always satisfied
        if (userRow) {
          const uUpd = buildDynamicUpdateById('users', userCols, userRow.id, {
            google_sub: { sqlExpr: 'COALESCE(google_sub, ?)', binds: [googleSub] },
            avatar_url: { sqlExpr: 'COALESCE(?, avatar_url)', binds: [avatarUrl] },
            email_verified: 1,
            updated_at: nowUnix,
            last_login_at: nowIso
          });
          if (uUpd) await env.DB.prepare(uUpd.sql).bind(...uUpd.values).run();
        } else {
          const salt = generateSalt();
          const pwHash = generateUnusablePasswordHash();
          const uIns = buildDynamicInsert('users', userCols, {
            id: userId,
            email: cleanEmail,
            password_hash: pwHash,
            salt,
            role: 'candidate',
            status: 'active',
            google_sub: googleSub,
            avatar_url: avatarUrl,
            auth_provider: 'google',
            email_verified: 1,
            dpdp_consent_at: nowIso,
            failed_attempts: 0,
            lockout_until: 0,
            created_at: nowUnix,
            updated_at: nowUnix,
            last_login_at: nowIso
          });
          await env.DB.prepare(uIns.sql).bind(...uIns.values).run();
        }

        // 2) Upsert `candidates` matching `candRow.id` if present (prevents ID mismatch misses)
        if (candRow) {
          const cUpd = buildDynamicUpdateById('candidates', candCols, candRow.id, {
            google_sub: { sqlExpr: 'COALESCE(google_sub, ?)', binds: [googleSub] },
            avatar_url: { sqlExpr: 'COALESCE(?, avatar_url)', binds: [avatarUrl] },
            email_verified: 1,
            last_login_at: nowIso
          });
          if (cUpd) await env.DB.prepare(cUpd.sql).bind(...cUpd.values).run();
        } else {
          const salt = generateSalt();
          const pwHash = generateUnusablePasswordHash();
          const cIns = buildDynamicInsert('candidates', candCols, {
            id: userId,
            full_name: fullName,
            email: cleanEmail,
            phone: null,
            district: 'Khordha (Bhubaneswar)',
            password_hash: pwHash,
            salt,
            failed_attempts: 0,
            lockout_until: 0,
            target_streams: '["opsc","ossc"]',
            google_sub: googleSub,
            avatar_url: avatarUrl,
            auth_provider: 'google',
            email_verified: 1,
            dpdp_consent_at: nowIso,
            dpdp_consent_version: 'DPDP-2025-v1',
            account_locked: 0,
            last_login_at: nowIso
          });
          await env.DB.prepare(cIns.sql).bind(...cIns.values).run();
        }
      } else {
        isNew = true;
        userId = 'cso_usr_' + Date.now().toString(36) + '_' + generateSalt().slice(0, 8);
        const salt = generateSalt();
        const pwHash = generateUnusablePasswordHash();

        const uIns = buildDynamicInsert('users', userCols, {
          id: userId,
          email: cleanEmail,
          password_hash: pwHash,
          salt,
          role: 'candidate',
          status: 'active',
          google_sub: googleSub,
          avatar_url: avatarUrl,
          auth_provider: 'google',
          email_verified: 1,
          dpdp_consent_at: nowIso,
          failed_attempts: 0,
          lockout_until: 0,
          created_at: nowUnix,
          updated_at: nowUnix,
          last_login_at: nowIso
        });
        await env.DB.prepare(uIns.sql).bind(...uIns.values).run();

        const cIns = buildDynamicInsert('candidates', candCols, {
          id: userId,
          full_name: fullName,
          email: cleanEmail,
          phone: null,
          district: 'Khordha (Bhubaneswar)',
          password_hash: pwHash,
          salt,
          failed_attempts: 0,
          lockout_until: 0,
          target_streams: '["opsc","ossc"]',
          google_sub: googleSub,
          avatar_url: avatarUrl,
          auth_provider: 'google',
          email_verified: 1,
          dpdp_consent_at: nowIso,
          dpdp_consent_version: 'DPDP-2025-v1',
          account_locked: 0,
          last_login_at: nowIso
        });
        await env.DB.prepare(cIns.sql).bind(...cIns.values).run();
      }

      // Optional compatibility mirror if a `candidate_users` table exists in D1
      if (candUsersCols.size > 0) {
        try {
          const existingCu = await env.DB.prepare(
            'SELECT id FROM candidate_users WHERE LOWER(email) = ? LIMIT 1'
          ).bind(cleanEmail).first();
          if (existingCu) {
            const cuUpd = buildDynamicUpdateById('candidate_users', candUsersCols, existingCu.id, {
              google_sub: { sqlExpr: 'COALESCE(google_sub, ?)', binds: [googleSub] },
              email_verified: 1,
              avatar_url: { sqlExpr: 'COALESCE(?, avatar_url)', binds: [avatarUrl] },
              updated_at: nowIso,
              last_login_at: nowIso
            });
            if (cuUpd) await env.DB.prepare(cuUpd.sql).bind(...cuUpd.values).run();
          } else {
            const salt = generateSalt();
            const pwHash = generateUnusablePasswordHash();
            const cuIns = buildDynamicInsert('candidate_users', candUsersCols, {
              id: userId,
              email: cleanEmail,
              full_name: fullName,
              password_hash: pwHash,
              salt,
              google_sub: googleSub,
              avatar_url: avatarUrl,
              auth_provider: 'google',
              email_verified: 1,
              account_locked: 0,
              is_blocked: 0,
              created_at: nowIso,
              updated_at: nowIso
            });
            await env.DB.prepare(cuIns.sql).bind(...cuIns.values).run();
          }
        } catch {}
      }
    } catch (dbErr) {
      await logGoogleOAuthDiagnostic(
        env,
        request,
        ctx,
        'db_upsert_error',
        `D1 candidate upsert failed: ${String(dbErr?.message || dbErr).slice(0, 180)}`,
        'critical'
      );
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    let sessionToken;
    try {
      const sess = await createSession(env, {
        userId,
        email: cleanEmail,
        role: 'candidate'
      });
      sessionToken = sess.token;
    } catch (sessErr) {
      await logGoogleOAuthDiagnostic(
        env,
        request,
        ctx,
        'session_create_error',
        `Failed to create candidate session: ${String(sessErr?.message || sessErr).slice(0, 180)}`,
        'critical'
      );
      return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
    }

    const sessionCookie = buildSessionCookie(sessionToken);
    let dest = nextPath ? nextPath : (isNew ? '/student-dashboard/?welcome=1' : '/student-dashboard/');
    if (!/[?&]auth=google_ok\b/.test(dest)) {
      dest += (dest.includes('?') ? '&' : '?') + 'auth=google_ok';
    }

    // Save completed redirect + session token for 15-second idempotent duplicate callback grace window
    await persistOAuthResult(env, stateHash, dest, sessionToken);

    return redirectWithCookies(dest, [sessionCookie, ...clearedCookies]);
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    await logGoogleOAuthDiagnostic(
      env,
      request,
      ctx,
      'unexpected_callback_error',
      `Unhandled OAuth callback error: ${String(err?.message || err).slice(0, 180)}`,
      'critical'
    );
    return redirectWithCookies(`${fallbackPath}?error=google_auth_failed`, clearedCookies);
  }
}

export async function onRequestGet({ request, env, ctx }) {
  const url = new URL(request.url);
  const p = url.pathname.replace(/\/+$/, '');
  if (p.endsWith('/callback')) {
    return handleGoogleAuthCallback({ request, env, ctx });
  }
  return handleGoogleAuthStart({ request, env, ctx });
}

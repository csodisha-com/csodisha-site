/**
 * Candidate Auth Hardening & DPDP Rules 2025 (Rules 3, 6, 8) Self-Service API (v556)
 * Routes:
 *   POST     /api/candidate/register
 *   POST     /api/candidate/login
 *   POST     /api/candidate/verify-email
 *   POST     /api/candidate/forgot-password
 *   POST     /api/candidate/reset-password
 *   POST     /api/candidate/change-password
 *   GET/POST /api/candidate/export-data      (DPDP Section 11 / Rule 8 JSON export)
 *   POST     /api/candidate/delete-account   (DPDP Section 12 self-service erasure)
 *   GET      /api/candidate/compliance-state (Authenticated email_verified & consent status)
 *
 * Web Crypto PBKDF2-SHA256 (100,000 iterations + random 16-byte salt), 6-digit OTPs
 * (15-min expiry, max 5 attempts), disposable email blocking, 5-attempt login lockout.
 */

import {
  CORS_HEADERS,
  jsonResponse,
  generateSalt,
  generateOtpCode,
  hashPassword,
  EMAIL_REGEX,
  normalizeEmail,
  isDisposableEmail,
  validatePasswordStrength,
  sanitizeFullName,
  normalizeIndianPhone,
  constantTimeEqual,
  createSession,
  buildSessionCookie,
  getSessionFromRequest,
  ensureCandidateAuthSchema,
  findAuthUserByIdentifier
} from '../auth/_utils.js';
import { sha256Hex as sha256TextHex } from '../../_lib/admin-2fa.js';
import {
  ensureSecurityV556Schema,
  appendTamperEvidentAudit,
  recordAuthFailureAndMaybeBlock,
  getClientIp,
  formatIstTimestamp,
  sendSecurityEmail
} from '../../_lib/security-waf-v556.js';

const OTP_EXPIRY_SEC = 15 * 60;
const OTP_MAX_ATTEMPTS = 5;
const LOGIN_LOCKOUT_SEC = 15 * 60;

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res?.results) ? res.results : [];
  } catch {
    return [];
  }
}

async function issueCandidateOtp(env, email, purpose) {
  await ensureSecurityV556Schema(env.DB);
  const code = generateOtpCode();
  const codeHash = await sha256TextHex(`${email}:${purpose}:${code}`);
  const expiresAt = Math.floor(Date.now() / 1000) + OTP_EXPIRY_SEC;
  const nowIso = new Date().toISOString();
  const id = `cotp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await env.DB.prepare(`
    INSERT INTO candidate_otps (id, email, purpose, code_hash, attempts, max_attempts, expires_at, created_at)
    VALUES (?, ?, ?, ?, 0, ?, ?, ?)
  `).bind(id, email, purpose, codeHash, OTP_MAX_ATTEMPTS, expiresAt, nowIso).run();
  return { id, code, expiresAt };
}

async function verifyCandidateOtp(env, email, purpose, rawCode) {
  await ensureSecurityV556Schema(env.DB);
  const code = String(rawCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) return { ok: false, error: 'Enter a valid 6-digit verification code.' };
  const row = await env.DB.prepare(`
    SELECT * FROM candidate_otps
    WHERE LOWER(email) = ? AND purpose = ? AND consumed_at IS NULL
    ORDER BY created_at DESC LIMIT 1
  `).bind(email, purpose).first();
  if (!row) return { ok: false, error: 'No active verification code found. Request a new 6-digit OTP.' };

  const nowSec = Math.floor(Date.now() / 1000);
  if (Number(row.expires_at) < nowSec) {
    return { ok: false, error: 'This 6-digit code has expired (15-minute limit). Please request a new code.' };
  }
  if (Number(row.attempts || 0) >= Number(row.max_attempts || OTP_MAX_ATTEMPTS)) {
    return { ok: false, error: 'Maximum 5 verification attempts exceeded. Please request a new code.' };
  }

  const expectedHash = await sha256TextHex(`${email}:${purpose}:${code}`);
  if (!constantTimeEqual(expectedHash, row.code_hash)) {
    const nextAttempts = Number(row.attempts || 0) + 1;
    await env.DB.prepare('UPDATE candidate_otps SET attempts = ? WHERE id = ?').bind(nextAttempts, row.id).run();
    const left = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
    return { ok: false, error: `Incorrect 6-digit code (${left} attempt${left === 1 ? '' : 's'} remaining).` };
  }

  await env.DB.prepare('UPDATE candidate_otps SET consumed_at = ? WHERE id = ?')
    .bind(new Date().toISOString(), row.id).run();
  return { ok: true };
}

export async function handleCandidateAuthDpdpApi(request, env, ctx, subPath) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (!env || !env.DB) return jsonResponse({ ok: false, error: 'Database unavailable' }, 500);

  await ensureCandidateAuthSchema(env);
  await ensureSecurityV556Schema(env.DB);

  const ip = getClientIp(request);
  const nowIso = new Date().toISOString();
  const route = String(subPath || '').replace(/^\/+|\/+$/g, '').toLowerCase();

  // -------------------------------------------------------------------------
  // 1. POST /api/candidate/register
  // -------------------------------------------------------------------------
  if (route === 'register' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body) return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);

    if (body.dpdpConsent !== true) {
      return jsonResponse({ ok: false, error: 'DPDP Rule 3 explicit consent is required to create an account.' }, 400);
    }

    const nameCheck = sanitizeFullName(body.fullName || body.name);
    if (nameCheck.error) return jsonResponse({ ok: false, error: nameCheck.error }, 400);

    const email = normalizeEmail(body.email);
    if (!EMAIL_REGEX.test(email)) return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
    if (isDisposableEmail(email)) {
      return jsonResponse({ ok: false, error: 'Disposable or temporary email domains are not permitted.' }, 400);
    }

    const pwErr = validatePasswordStrength(body.password, { name: nameCheck.value, email });
    if (pwErr) return jsonResponse({ ok: false, error: pwErr }, 400);

    const phoneCheck = normalizeIndianPhone(body.phone || '');
    if (phoneCheck.error) return jsonResponse({ ok: false, error: phoneCheck.error }, 400);

    const district = String(body.district || 'Khordha (Bhubaneswar)').trim().slice(0, 80);

    const existing = await findAuthUserByIdentifier(env, email);
    if (existing.userRecord) {
      return jsonResponse({ ok: false, error: 'An account with this email already exists. Please sign in or reset your password.' }, 409);
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(body.password, salt, 100000);
    const userId = `cand_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const nowSec = Math.floor(Date.now() / 1000);
    const consentVersion = 'dpdp-rules-2025-v1';

    await env.DB.batch([
      env.DB.prepare(`
        INSERT INTO users (id, email, password_hash, salt, role, status, auth_provider, email_verified, dpdp_consent_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'candidate', 'active', 'password', 0, ?, ?, ?)
      `).bind(userId, email, passwordHash, salt, nowIso, nowSec, nowSec),
      env.DB.prepare(`
        INSERT INTO candidates (id, full_name, email, phone, district, password_hash, salt, auth_provider, email_verified, dpdp_consent_at, dpdp_consent_version, account_locked)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'password', 0, ?, ?, 0)
      `).bind(userId, nameCheck.value, email, phoneCheck.value, district, passwordHash, salt, nowIso, consentVersion)
    ]);

    const otp = await issueCandidateOtp(env, email, 'verify_email');
    const delivery = await sendSecurityEmail(env, {
      to: email,
      subject: 'Verify Your CSOdisha Student Account (6-Digit OTP)',
      text: `Welcome to Common Sense Odisha!\nYour 6-digit email verification code is: ${otp.code}\nValid for 15 minutes (${formatIstTimestamp()}).`
    });

    const sess = await createSession(env, { userId, email, role: 'candidate' });
    await appendTamperEvidentAudit(env.DB, {
      eventType: 'candidate_auth',
      severity: 'info',
      actor: email,
      ip,
      targetPath: '/api/candidate/register',
      summary: `Registered candidate account with DPDP consent (${consentVersion}); email OTP channel=${delivery.channel}.`
    });

    return jsonResponse(
      {
        ok: true,
        user: { id: userId, fullName: nameCheck.value, email, district, email_verified: 0, dpdp_consent_at: nowIso },
        verificationSent: delivery.delivered,
        verificationChannel: delivery.channel,
        message: delivery.delivered
          ? 'Account created! Enter the 6-digit verification code sent to your email.'
          : 'Account created! You can verify your email from Profile or ask Studio Helpdesk if email delivery is unavailable.'
      },
      201,
      { 'Set-Cookie': buildSessionCookie(sess.token) }
    );
  }

  // -------------------------------------------------------------------------
  // 2. POST /api/candidate/login
  // -------------------------------------------------------------------------
  if (route === 'login' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body) return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);

    const identifier = String(body.email || body.identifier || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!identifier || !password) {
      return jsonResponse({ ok: false, error: 'Email and password are required.' }, 400);
    }

    const { userRecord, candidateMeta } = await findAuthUserByIdentifier(env, identifier);
    const nowSec = Math.floor(Date.now() / 1000);

    if (!userRecord || !userRecord.password_hash || !userRecord.salt) {
      await recordAuthFailureAndMaybeBlock(env, ip, 'candidate', ctx);
      return jsonResponse({ ok: false, error: 'Invalid email or password.' }, 401);
    }

    if (String(userRecord.status || 'active') === 'locked' || Number(candidateMeta?.account_locked || 0) === 1) {
      return jsonResponse({ ok: false, error: 'Account is locked. Please contact CSOdisha Support or reset your password.' }, 403);
    }

    if (Number(userRecord.lockout_until || 0) > nowSec) {
      const waitMin = Math.max(1, Math.ceil((Number(userRecord.lockout_until) - nowSec) / 60));
      return jsonResponse({ ok: false, error: `Too many failed login attempts. Try again in ${waitMin} minute(s) or reset your password.` }, 429);
    }

    const computed = await hashPassword(password, userRecord.salt, 100000);
    if (!constantTimeEqual(computed, userRecord.password_hash)) {
      const nextFails = Number(userRecord.failed_attempts || 0) + 1;
      const lockUntil = nextFails >= 5 ? nowSec + LOGIN_LOCKOUT_SEC : 0;
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET failed_attempts = ?, lockout_until = ? WHERE id = ?').bind(nextFails, lockUntil, userRecord.id),
        env.DB.prepare('UPDATE candidates SET failed_attempts = ?, lockout_until = ? WHERE LOWER(email) = ?').bind(nextFails, lockUntil, String(userRecord.email).toLowerCase())
      ]).catch(() => {});
      await recordAuthFailureAndMaybeBlock(env, ip, 'candidate', ctx);
      return jsonResponse({
        ok: false,
        error: lockUntil ? 'Account temporarily locked for 15 minutes after 5 failed attempts.' : 'Invalid email or password.'
      }, lockUntil ? 429 : 401);
    }

    await env.DB.batch([
      env.DB.prepare('UPDATE users SET failed_attempts = 0, lockout_until = 0, last_login_at = ? WHERE id = ?').bind(nowIso, userRecord.id),
      env.DB.prepare('UPDATE candidates SET failed_attempts = 0, lockout_until = 0, last_login_at = ? WHERE LOWER(email) = ?').bind(nowIso, String(userRecord.email).toLowerCase())
    ]).catch(() => {});

    const sess = await createSession(env, { userId: userRecord.id, email: userRecord.email, role: userRecord.role || 'candidate' });
    await appendTamperEvidentAudit(env.DB, {
      eventType: 'candidate_auth',
      severity: 'info',
      actor: userRecord.email,
      ip,
      targetPath: '/api/candidate/login',
      summary: 'Candidate authenticated via PBKDF2-SHA256.'
    });

    const verifiedRow = await env.DB.prepare('SELECT COALESCE(email_verified, 0) AS ev, dpdp_consent_at FROM candidates WHERE LOWER(email) = ?').bind(String(userRecord.email).toLowerCase()).first().catch(() => null);
    return jsonResponse(
      {
        ok: true,
        user: {
          id: userRecord.id,
          fullName: candidateMeta?.full_name || userRecord.username || 'Student',
          email: userRecord.email,
          district: candidateMeta?.district || 'Khordha',
          email_verified: Number(verifiedRow?.ev || 0),
          dpdp_consent_at: verifiedRow?.dpdp_consent_at || null
        }
      },
      200,
      { 'Set-Cookie': buildSessionCookie(sess.token) }
    );
  }

  // -------------------------------------------------------------------------
  // 3. POST /api/candidate/verify-email (send or verify 6-digit OTP)
  // -------------------------------------------------------------------------
  if (route === 'verify-email' && request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const session = await getSessionFromRequest(request, env);
    const email = normalizeEmail(body.email || session?.email || '');
    if (!EMAIL_REGEX.test(email)) return jsonResponse({ ok: false, error: 'Valid email is required.' }, 400);

    if (body.action === 'send' || !body.code) {
      const otp = await issueCandidateOtp(env, email, 'verify_email');
      const delivery = await sendSecurityEmail(env, {
        to: email,
        subject: 'CSOdisha Email Verification Code (6-Digit OTP)',
        text: `Your CSOdisha 6-digit email verification code is: ${otp.code}\nValid for 15 minutes (${formatIstTimestamp()}).`
      });
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_auth',
        severity: delivery.delivered ? 'info' : 'warn',
        actor: email,
        ip,
        targetPath: '/api/candidate/verify-email',
        summary: delivery.delivered
          ? `Issued email verification OTP (delivered=true, channel=${delivery.channel}).`
          : `Issued email verification OTP (delivery failed: ${delivery.error || delivery.channel}).`
      });
      return jsonResponse({
        ok: true,
        sent: true,
        delivered: delivery.delivered,
        channel: delivery.channel,
        message: delivery.delivered
          ? 'A 6-digit verification code has been sent to your email (valid 15 minutes).'
          : 'Verification code generated. If email delivery is delayed, contact Admin Helpdesk for instant verification.'
      });
    }

    const check = await verifyCandidateOtp(env, email, 'verify_email', body.code);
    if (!check.ok) return jsonResponse({ ok: false, error: check.error }, 400);

    await env.DB.batch([
      env.DB.prepare('UPDATE candidates SET email_verified = 1 WHERE LOWER(email) = ?').bind(email),
      env.DB.prepare('UPDATE users SET email_verified = 1 WHERE LOWER(email) = ?').bind(email)
    ]).catch(() => {});

    await appendTamperEvidentAudit(env.DB, {
      eventType: 'candidate_auth',
      severity: 'info',
      actor: email,
      ip,
      targetPath: '/api/candidate/verify-email',
      summary: 'Candidate verified email address via 6-digit OTP.'
    });

    return jsonResponse({ ok: true, email_verified: 1, message: 'Email verified successfully!' });
  }

  // -------------------------------------------------------------------------
  // 4. POST /api/candidate/forgot-password
  // -------------------------------------------------------------------------
  if (route === 'forgot-password' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email || '');
    if (!EMAIL_REGEX.test(email)) return jsonResponse({ ok: false, error: 'Enter a valid email address.' }, 400);

    const { userRecord } = await findAuthUserByIdentifier(env, email);
    if (userRecord) {
      const otp = await issueCandidateOtp(env, email, 'reset_password');
      const delivery = await sendSecurityEmail(env, {
        to: email,
        subject: 'CSOdisha Password Reset Code (6-Digit OTP · 15 min)',
        text: `Your CSOdisha 6-digit password reset code is: ${otp.code}\nValid for 15 minutes (${formatIstTimestamp()}). If you did not request this, ignore this email.`
      });
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_reset',
        severity: delivery.delivered ? 'info' : 'warn',
        actor: email,
        ip,
        targetPath: '/api/candidate/forgot-password',
        summary: delivery.delivered
          ? `Issued password reset OTP (delivered=true, channel=${delivery.channel}).`
          : `Issued password reset OTP (delivery failed: ${delivery.error || delivery.channel}).`
      });
    }

    // Constant anti-enumeration response
    return jsonResponse({
      ok: true,
      message: 'If an account matches this email, a 6-digit password reset OTP (valid 15 minutes) has been issued.'
    });
  }

  // -------------------------------------------------------------------------
  // 5. POST /api/candidate/reset-password
  // -------------------------------------------------------------------------
  if (route === 'reset-password' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body) return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);

    const email = normalizeEmail(body.email || '');
    const code = String(body.code || '').trim();
    const newPassword = String(body.newPassword || body.password || '');
    if (!EMAIL_REGEX.test(email)) return jsonResponse({ ok: false, error: 'Valid email is required.' }, 400);

    const pwErr = validatePasswordStrength(newPassword, { email });
    if (pwErr) return jsonResponse({ ok: false, error: pwErr }, 400);

    const check = await verifyCandidateOtp(env, email, 'reset_password', code);
    if (!check.ok) return jsonResponse({ ok: false, error: check.error }, 400);

    const salt = generateSalt();
    const passwordHash = await hashPassword(newPassword, salt, 100000);
    const nowSec = Math.floor(Date.now() / 1000);

    await env.DB.batch([
      env.DB.prepare('UPDATE users SET password_hash = ?, salt = ?, failed_attempts = 0, lockout_until = 0, status = ?, updated_at = ? WHERE LOWER(email) = ?')
        .bind(passwordHash, salt, 'active', nowSec, email),
      env.DB.prepare('UPDATE candidates SET password_hash = ?, salt = ?, failed_attempts = 0, lockout_until = 0, account_locked = 0 WHERE LOWER(email) = ?')
        .bind(passwordHash, salt, email),
      env.DB.prepare('DELETE FROM sessions WHERE LOWER(email) = ?').bind(email)
    ]).catch(() => {});

    await appendTamperEvidentAudit(env.DB, {
      eventType: 'candidate_reset',
      severity: 'info',
      actor: email,
      ip,
      targetPath: '/api/candidate/reset-password',
      summary: 'Candidate completed PBKDF2-SHA256 password reset via 6-digit OTP and cleared active sessions.'
    });

    return jsonResponse({ ok: true, message: 'Password reset successfully! Please sign in with your new password.' });
  }

  // -------------------------------------------------------------------------
  // 6. POST /api/candidate/change-password (Authenticated)
  // -------------------------------------------------------------------------
  if (route === 'change-password' && request.method === 'POST') {
    const session = await getSessionFromRequest(request, env);
    if (!session) return jsonResponse({ ok: false, error: 'Sign in required.' }, 401);

    const body = await request.json().catch(() => null);
    if (!body) return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');

    const { userRecord } = await findAuthUserByIdentifier(env, session.email);
    if (!userRecord) return jsonResponse({ ok: false, error: 'Account not found.' }, 404);

    if (userRecord.password_hash && userRecord.salt) {
      const curHash = await hashPassword(currentPassword, userRecord.salt, 100000);
      if (!constantTimeEqual(curHash, userRecord.password_hash)) {
        return jsonResponse({ ok: false, error: 'Current password is incorrect.' }, 400);
      }
    }

    const pwErr = validatePasswordStrength(newPassword, { email: session.email });
    if (pwErr) return jsonResponse({ ok: false, error: pwErr }, 400);

    const salt = generateSalt();
    const passwordHash = await hashPassword(newPassword, salt, 100000);
    const nowSec = Math.floor(Date.now() / 1000);
    const email = normalizeEmail(session.email);

    await env.DB.batch([
      env.DB.prepare('UPDATE users SET password_hash = ?, salt = ?, updated_at = ? WHERE LOWER(email) = ?').bind(passwordHash, salt, nowSec, email),
      env.DB.prepare('UPDATE candidates SET password_hash = ?, salt = ? WHERE LOWER(email) = ?').bind(passwordHash, salt, email)
    ]).catch(() => {});

    await appendTamperEvidentAudit(env.DB, {
      eventType: 'candidate_auth',
      severity: 'info',
      actor: email,
      ip,
      targetPath: '/api/candidate/change-password',
      summary: 'Candidate changed account password using PBKDF2-SHA256 (100,000 iterations).'
    });

    return jsonResponse({ ok: true, message: 'Password updated successfully.' });
  }

  // -------------------------------------------------------------------------
  // 7. GET/POST /api/candidate/export-data (DPDP Rule 8 / Section 11 Export)
  // -------------------------------------------------------------------------
  if (route === 'export-data' && (request.method === 'GET' || request.method === 'POST')) {
    const session = await getSessionFromRequest(request, env);
    if (!session) return jsonResponse({ ok: false, error: 'Sign in required to export your personal data.' }, 401);

    const email = normalizeEmail(session.email);
    const [candRow, bookmarks, checklist, studyProg] = await Promise.all([
      env.DB.prepare(`
        SELECT id, full_name, email, username, phone, district, target_streams,
               COALESCE(email_verified, 0) AS email_verified, dpdp_consent_at, dpdp_consent_version,
               created_at, last_login_at
        FROM candidates WHERE id = ? OR LOWER(email) = ? LIMIT 1
      `).bind(session.userId, email).first().catch(() => null),
      safeAll(env.DB, 'SELECT * FROM candidate_bookmarks WHERE user_id = ? LIMIT 500', [session.userId]),
      safeAll(env.DB, 'SELECT * FROM candidate_checklist WHERE user_id = ? LIMIT 500', [session.userId]),
      safeAll(env.DB, 'SELECT * FROM candidate_study_progress WHERE candidate_id = ? LIMIT 500', [session.userId])
    ]);

    const exportBundle = {
      format: 'csodisha-dpdp-2025-personal-data-export-v1',
      legal_basis: 'Digital Personal Data Protection Act 2023 (Section 11) & DPDP Rules 2025 (Rule 8)',
      exported_at_utc: nowIso,
      exported_at_ist: formatIstTimestamp(nowIso),
      data_fiduciary: {
        name: 'Common Sense Odisha (csodisha.com)',
        grievance_officer_email: 'grievance@csodisha.com',
        privacy_notice: 'https://csodisha.com/about/privacy-policy'
      },
      account_profile: candRow || { id: session.userId, email },
      bookmarks,
      checklist,
      study_progress: studyProg
    };

    await appendTamperEvidentAudit(env.DB, {
      eventType: 'dpdp_export',
      severity: 'info',
      actor: email,
      ip,
      targetPath: '/api/candidate/export-data',
      summary: 'Candidate exercised DPDP Section 11 / Rule 8 right to export personal data JSON.'
    });

    return jsonResponse({
      ok: true,
      filename: `csodisha-my-data-${nowIso.slice(0, 10)}.json`,
      data: exportBundle
    });
  }

  // -------------------------------------------------------------------------
  // 8. POST /api/candidate/delete-account (DPDP Section 12 Erasure)
  // -------------------------------------------------------------------------
  if (route === 'delete-account' && request.method === 'POST') {
    const session = await getSessionFromRequest(request, env);
    if (!session) return jsonResponse({ ok: false, error: 'Sign in required.' }, 401);

    const body = await request.json().catch(() => ({}));
    if (body.confirm !== true && String(body.confirmText || '').toUpperCase() !== 'DELETE') {
      return jsonResponse({ ok: false, error: 'Explicit erasure confirmation (confirm: true or DELETE) is required.' }, 400);
    }

    const email = normalizeEmail(session.email);
    const uid = session.userId;

    // Prevent accidental deletion of admin/superadmin accounts via public candidate erasure
    if (session.role === 'admin' || session.role === 'superadmin') {
      return jsonResponse({ ok: false, error: 'Admin accounts cannot be deleted via the public student erasure endpoint.' }, 403);
    }

    const statements = [
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ? OR LOWER(email) = ?').bind(uid, email),
      env.DB.prepare('DELETE FROM candidate_otps WHERE LOWER(email) = ?').bind(email),
      env.DB.prepare('DELETE FROM candidates WHERE id = ? OR LOWER(email) = ?').bind(uid, email),
      env.DB.prepare("DELETE FROM users WHERE (id = ? OR LOWER(email) = ?) AND role = 'candidate'").bind(uid, email)
    ];
    for (const st of statements) {
      await st.run().catch(() => {});
    }
    // Optional satellite tables (ignore if not present)
    await env.DB.prepare('DELETE FROM candidate_bookmarks WHERE user_id = ?').bind(uid).run().catch(() => {});
    await env.DB.prepare('DELETE FROM candidate_checklist WHERE user_id = ?').bind(uid).run().catch(() => {});
    await env.DB.prepare('DELETE FROM candidate_study_progress WHERE candidate_id = ?').bind(uid).run().catch(() => {});

    await appendTamperEvidentAudit(env.DB, {
      eventType: 'dpdp_erasure',
      severity: 'warn',
      actor: email,
      ip,
      targetPath: '/api/candidate/delete-account',
      summary: 'Candidate exercised DPDP Section 12 self-service right to permanent account erasure.'
    });

    return jsonResponse(
      { ok: true, deleted: true, message: 'Your account and personal data have been permanently erased under DPDP Section 12.' },
      200,
      { 'Set-Cookie': buildSessionCookie('', 0) }
    );
  }

  // -------------------------------------------------------------------------
  // 9. GET /api/candidate/compliance-state (Authenticated status for /candidate-hub/)
  // -------------------------------------------------------------------------
  if (route === 'compliance-state' && request.method === 'GET') {
    const session = await getSessionFromRequest(request, env);
    if (!session) {
      return jsonResponse({ ok: true, authenticated: false, grievanceOfficerEmail: 'grievance@csodisha.com' });
    }
    const email = normalizeEmail(session.email);
    const row = await env.DB.prepare(`
      SELECT COALESCE(email_verified, 0) AS email_verified, dpdp_consent_at, dpdp_consent_version, COALESCE(account_locked, 0) AS account_locked
      FROM candidates WHERE id = ? OR LOWER(email) = ? LIMIT 1
    `).bind(session.userId, email).first().catch(() => null);
    return jsonResponse({
      ok: true,
      authenticated: true,
      email: session.email,
      email_verified: Number(row?.email_verified || 0) === 1,
      dpdp_consent_at: row?.dpdp_consent_at || null,
      dpdp_consent_version: row?.dpdp_consent_version || 'dpdp-rules-2025-v1',
      grievanceOfficerEmail: 'grievance@csodisha.com'
    });
  }

  return jsonResponse({ ok: false, error: `Unknown candidate auth endpoint: ${route}` }, 404);
}

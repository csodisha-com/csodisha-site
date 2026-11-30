/**
 * Cloudflare Pages / Worker Function — Authenticated Candidate Account & Profile Update (v504)
 * Route: POST /api/candidate/account
 *
 * Updates non-destructively the authenticated candidate's full_name, phone, district,
 * and academic profile metadata (target_streams JSON) in D1.
 */
import {
  CORS_HEADERS,
  jsonResponse,
  getSessionFromRequest,
  ensureCandidateAuthSchema
} from '../auth/_utils.js';

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env || !env.DB) {
      return jsonResponse({ success: false, error: 'Database service unavailable' }, 500);
    }
    await ensureCandidateAuthSchema(env);
    const session = await getSessionFromRequest(request, env);
    if (!session) {
      return jsonResponse({ success: false, error: 'Unauthorized' }, 401);
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ success: false, error: 'Invalid JSON payload' }, 400);
    }

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : null;
    const phoneRaw = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '') : null;
    const district = typeof body.district === 'string' ? body.district.trim().slice(0, 80) : null;
    const emailRaw = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 160) : null;

    if (phoneRaw && !/^[6-9]\d{9}$/.test(phoneRaw)) {
      return jsonResponse({ success: false, error: 'Enter a valid 10-digit Indian mobile number.' }, 400);
    }
    if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      return jsonResponse({ success: false, error: 'Enter a valid email address.' }, 400);
    }

    const updates = [];
    const params = [];
    if (fullName) { updates.push('full_name = ?'); params.push(fullName); }
    if (phoneRaw !== null) { updates.push('phone = ?'); params.push(phoneRaw); }
    if (district) { updates.push('district = ?'); params.push(district); }
    if (Array.isArray(body.targetStreams)) {
      updates.push('target_streams = ?');
      params.push(JSON.stringify(body.targetStreams.slice(0, 20)));
    }

    if (updates.length > 0) {
      params.push(session.userId, session.email);
      await env.DB.prepare(
        `UPDATE candidates SET ${updates.join(', ')} WHERE id = ? OR email = ?`
      ).bind(...params).run();
    }

    return jsonResponse({
      success: true,
      updated: {
        fullName: fullName || undefined,
        phone: phoneRaw || undefined,
        district: district || undefined,
        email: emailRaw || session.email
      }
    }, 200);
  } catch (err) {
    console.error('Candidate Account POST Error:', err);
    return jsonResponse({ success: false, error: 'Failed to update account settings' }, 500);
  }
}

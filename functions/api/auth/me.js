/**
 * Cloudflare Pages / Worker Functions — Session introspection
 * Route: GET /api/auth/me
 *
 * Resolves identity exclusively from the HttpOnly session cookie (or Bearer
 * header). Returns the active candidate profile for session restoration.
 */

import {
  CORS_HEADERS,
  jsonResponse,
  getSessionFromRequest,
  ensureCandidateAuthSchema
} from './_utils.js';
import { getCandidateControls } from '../../_lib/candidate-controls.js';
import { getCandidateGovernance } from '../../_lib/candidate-hub-governance.js';

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS
  });
}

export async function onRequestGet({ request, env }) {
  try {
    if (!env || !env.DB) {
      return jsonResponse({ success: false, authenticated: false, error: 'Database service unavailable' }, 500);
    }

    await ensureCandidateAuthSchema(env);

    const session = await getSessionFromRequest(request, env);
    if (!session) {
      return jsonResponse({ success: false, authenticated: false, user: null }, 401);
    }

    // Load the verified profile for the session owner
    const profile = await env.DB.prepare(`
      SELECT c.id, c.full_name, c.email, c.phone, c.district, c.target_streams, COALESCE(c.account_locked, 0) AS account_locked
      FROM candidates c
      WHERE c.id = ? OR LOWER(c.email) = LOWER(?)
      LIMIT 1
    `).bind(session.userId, session.email).first();

    if (profile && Number(profile.account_locked || 0) === 1) {
      return jsonResponse({
        success: false,
        authenticated: false,
        restricted: true,
        code: 'ACCOUNT_RESTRICTED',
        error: 'Your candidate account is currently restricted. Please contact support.',
        account_status: 'blocked'
      }, 403);
    }

    let targetStreams = ['opsc', 'ossc'];
    if (profile && profile.target_streams) {
      try { targetStreams = JSON.parse(profile.target_streams); } catch (e) {}
    }

    // users.role is authoritative (sessions.role may be stale)
    const roleRow = await env.DB.prepare('SELECT role FROM users WHERE id = ?').bind(session.userId).first().catch(() => null);
    const [controls, governance] = await Promise.all([
      getCandidateControls(env, session.userId),
      getCandidateGovernance(env, session.userId, session.email)
    ]);
    if (
      governance.account_status === 'blocked' ||
      governance.account_status === 'suspended' ||
      controls.account_status === 'banned' ||
      controls.account_status === 'suspended'
    ) {
      const statusVal = governance.account_status !== 'active' ? governance.account_status : controls.account_status;
      const reasonVal = governance.block_reason || controls.restriction_reason || `Account is ${statusVal}.`;
      return jsonResponse({
        success: false,
        authenticated: false,
        restricted: true,
        code: 'ACCOUNT_RESTRICTED',
        error: reasonVal,
        account_status: statusVal,
        block_reason: reasonVal,
        restriction_reason: reasonVal,
        suspended_until: controls.suspended_until
      }, 403);
    }

    const prefsRow = await env.DB.prepare(
      'SELECT domain_slug, track_slug, primary_exam, selected_exams_json, selected_streams_json, updated_at FROM candidate_exam_preferences WHERE user_id = ?'
    ).bind(session.userId).first().catch(() => null);

    let preferences = null;
    if (prefsRow) {
      let selectedExams = [];
      let selectedStreams = {};
      try { selectedExams = JSON.parse(prefsRow.selected_exams_json || '[]'); } catch (e) {}
      try { selectedStreams = JSON.parse(prefsRow.selected_streams_json || '{}'); } catch (e) {}
      preferences = {
        domain: prefsRow.domain_slug || null,
        track: prefsRow.track_slug || null,
        primaryExam: prefsRow.primary_exam || null,
        selectedExams: Array.isArray(selectedExams) ? selectedExams : [],
        selectedStreams: selectedStreams && typeof selectedStreams === 'object' ? selectedStreams : {},
        updatedAt: prefsRow.updated_at || null
      };
    }

    const user = {
      id: session.userId,
      email: session.email,
      name: profile ? profile.full_name : 'Candidate Aspirant',
      fullName: profile ? profile.full_name : 'Candidate Aspirant',
      phone: profile && profile.phone ? profile.phone : '',
      district: profile ? profile.district : 'Balasore (Baleswar)',
      targetStreams,
      role: (roleRow && roleRow.role) || 'candidate'
    };

    return jsonResponse({
      ok: true,
      success: true,
      authenticated: true,
      user,
      controls,
      preferences
    }, 200);

  } catch (error) {
    console.error('Session Me Error:', error);
    return jsonResponse({ success: false, authenticated: false, error: 'Session lookup failed.' }, 500);
  }
}

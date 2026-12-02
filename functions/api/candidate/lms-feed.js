/**
 * Student LMS Live Feed API (v562)
 * Route: GET /api/candidate/lms-feed
 * Returns published courses, notices, assignments/calendar events, resources/tests,
 * AND for authenticated candidates: `onboarding_completed`, `preferences` (`studentPreferences`),
 * `blueprint`, live `ageProfile`, `stateUt`, `eligibleJobs`, `nearMatchJobs`, `eligibleExams`,
 * `districtRadar`, `careerBridge`, `docChecklist`, `presets`, `recentQuizAttempts`,
 * `closingSoon72hCount`, `eligibilityWindow`, `readinessScore`, `minor_safe_mode`, and `directMaterials` from D1.
 */
import { ensureLmsSchema } from '../admin/lms.js';
import { getSessionFromRequest } from '../auth/_utils.js';
import {
  ensureOnboardingArchitectSchema,
  computeLivePersonalizedFeeds,
  computeReadinessScore,
  buildDeterministicTrackAssignments,
  getWidgetOrderForMode,
  SGI_BADGE
} from './onboarding-design.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function safeParseArray(raw, fallback = []) {
  if (!raw) return fallback;
  if (Array.isArray(raw)) return raw;
  try {
    const v = JSON.parse(String(raw));
    return Array.isArray(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export async function handleCandidateLmsFeed(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }
  if (!env || !env.DB) {
    return new Response(JSON.stringify({
      ok: false,
      courses: [],
      notices: [],
      assignments: [],
      resources: [],
      onboarding_completed: 0,
      preferences: null,
      studentPreferences: null,
      blueprint: null,
      directMaterials: [],
      presets: [],
      docChecklist: [],
      recentQuizAttempts: [],
      nearMatchJobs: [],
      readinessScore: 0
    }), { status: 200, headers: JSON_HEADERS });
  }
  try {
    await ensureLmsSchema(env);
    await ensureOnboardingArchitectSchema(env.DB);
    const session = await getSessionFromRequest(request, env).catch(() => null);

    let studentPreferences = null;
    let onboardingCompleted = 0;
    let blueprint = null;
    let directMaterials = [];
    let liveFeeds = null;
    let readinessScore = 0;
    let trackAssignments = [];

    if (session && session.email) {
      const email = String(session.email).trim().toLowerCase();
      const candRow = await env.DB.prepare('SELECT id, district, COALESCE(account_locked, 0) AS locked FROM candidates WHERE LOWER(email) = ? LIMIT 1')
        .bind(email).first().catch(() => null);
      if (candRow && Number(candRow.locked) === 1) {
        return new Response(JSON.stringify({ ok: false, blocked: true, error: 'Account suspended. Contact CSOdisha Student Helpdesk.' }), {
          status: 403,
          headers: JSON_HEADERS
        });
      }
      const candId = (candRow && candRow.id) || session.userId;
      const [prefRow, matRes, bpRow] = await Promise.all([
        env.DB.prepare('SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ? LIMIT 1').bind(email).first().catch(() => null),
        env.DB.prepare('SELECT * FROM candidate_direct_materials WHERE LOWER(candidate_email) = ? ORDER BY created_at DESC LIMIT 40').bind(email).all().catch(() => ({ results: [] })),
        env.DB.prepare('SELECT * FROM candidate_dashboard_blueprints WHERE candidate_id = ? LIMIT 1').bind(candId).first().catch(() => null)
      ]);
      studentPreferences = prefRow || null;
      onboardingCompleted = Number(prefRow?.onboarding_completed || 0) === 1 ? 1 : 0;
      directMaterials = Array.isArray(matRes?.results) ? matRes.results : [];

      liveFeeds = await computeLivePersonalizedFeeds(
        env.DB,
        prefRow || { state_ut: 'Odisha', district: candRow?.district || 'Khordha', category: 'UR' },
        candId
      ).catch(() => null);

      const fallbackTrackAssigns = buildDeterministicTrackAssignments({
        prefs: prefRow || { district: candRow?.district || 'Khordha' },
        liveFeeds: liveFeeds || { homeDistrict: candRow?.district || 'Khordha' }
      });

      if (bpRow) {
        const mode = (prefRow && prefRow.workspace_mode) || 'balanced';
        const savedTrackAssigns = safeParseArray(bpRow.track_assignments_json, []);
        trackAssignments = savedTrackAssigns.length ? savedTrackAssigns : fallbackTrackAssigns;
        blueprint = {
          candidate_id: bpRow.candidate_id,
          hero_title_en: bpRow.hero_title_en || '',
          hero_title_or: bpRow.hero_title_or || '',
          subtitle_en: bpRow.subtitle_en || '',
          subtitle_or: bpRow.subtitle_or || '',
          widget_order: safeParseArray(bpRow.widget_order_json, getWidgetOrderForMode(mode)),
          priority_tags: safeParseArray(bpRow.priority_tags_json, []),
          daily_roadmap: safeParseArray(bpRow.daily_roadmap_json, []),
          career_bridge: safeParseArray(bpRow.career_bridge_json, []),
          track_assignments: trackAssignments,
          eligibility_summary_en: bpRow.eligibility_summary_en || '',
          eligibility_summary_or: bpRow.eligibility_summary_or || '',
          ai_provider: bpRow.ai_provider || 'deterministic',
          generated_at: bpRow.generated_at || ''
        };
      } else {
        trackAssignments = fallbackTrackAssigns;
      }

      readinessScore = computeReadinessScore({
        prefs: prefRow,
        docChecklist: liveFeeds ? liveFeeds.docChecklist : [],
        roadmap: blueprint ? blueprint.daily_roadmap : [],
        quizAttempts: liveFeeds ? liveFeeds.recentQuizAttempts : []
      });
    }

    const [courses, notices, assignments, resources] = await Promise.all([
      env.DB.prepare("SELECT * FROM lms_courses WHERE status = 'published' ORDER BY sort_order ASC, updated_at DESC LIMIT 50").all(),
      env.DB.prepare("SELECT * FROM lms_notices WHERE status = 'published' ORDER BY publish_date DESC, updated_at DESC LIMIT 50").all(),
      env.DB.prepare("SELECT * FROM lms_assignments WHERE status = 'published' ORDER BY due_date ASC, updated_at DESC LIMIT 50").all(),
      env.DB.prepare("SELECT * FROM lms_resources WHERE status = 'published' ORDER BY updated_at DESC LIMIT 80").all()
    ]);

    const validRow = (r) => {
      const t = String((r && r.title) || '').trim();
      return t.length >= 3 && !/^(\d{4}-\d{2}-\d{2}|-+|n\/a|null|undefined)$/i.test(t);
    };

    return new Response(JSON.stringify({
      ok: true,
      sgi_badge: SGI_BADGE,
      courses: (courses.results || []).filter(validRow),
      notices: (notices.results || []).filter(validRow),
      assignments: (assignments.results || []).filter(validRow),
      resources: (resources.results || []).filter(validRow),
      onboarding_completed: onboardingCompleted,
      preferences: studentPreferences,
      studentPreferences,
      blueprint,
      ageProfile: liveFeeds ? liveFeeds.ageProfile : null,
      minor_safe_mode: Boolean(liveFeeds && liveFeeds.ageProfile && liveFeeds.ageProfile.isMinor),
      stateUt: liveFeeds ? liveFeeds.stateUt : 'Odisha',
      homeDistrict: liveFeeds ? liveFeeds.homeDistrict : null,
      neighboringDistricts: liveFeeds ? liveFeeds.neighboringDistricts : [],
      eligibleJobs: liveFeeds ? liveFeeds.eligibleJobs : [],
      nearMatchJobs: liveFeeds ? liveFeeds.nearMatchJobs : [],
      eligibleExams: liveFeeds ? liveFeeds.eligibleExams : [],
      districtRadar: liveFeeds ? liveFeeds.districtRadar : [],
      careerBridge: liveFeeds ? liveFeeds.careerBridge : [],
      docChecklist: liveFeeds ? liveFeeds.docChecklist : [],
      presets: liveFeeds ? liveFeeds.presets : [],
      recentQuizAttempts: liveFeeds ? liveFeeds.recentQuizAttempts : [],
      closingSoon72hCount: liveFeeds ? liveFeeds.closingSoon72hCount : 0,
      eligibilityWindow: liveFeeds ? liveFeeds.eligibilityWindow : null,
      trackAssignments,
      readinessScore,
      directMaterials
    }), { status: 200, headers: JSON_HEADERS });
  } catch (err) {
    console.error('Candidate LMS Feed error:', err);
    return new Response(JSON.stringify({
      ok: false,
      courses: [],
      notices: [],
      assignments: [],
      resources: [],
      onboarding_completed: 0,
      preferences: null,
      studentPreferences: null,
      blueprint: null,
      directMaterials: [],
      presets: [],
      docChecklist: [],
      recentQuizAttempts: [],
      nearMatchJobs: [],
      readinessScore: 0
    }), { status: 200, headers: JSON_HEADERS });
  }
}

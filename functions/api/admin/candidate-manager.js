/**
 * Admin Studio — Unified Candidate Manager 360° Desk API (v557)
 * Routes:
 *   GET/POST /api/admin/candidates
 *   GET/POST /api/admin/candidate-manager
 * Guarded by requireAdmin (HTTP 401 JSON) + X-CSO-CSRF: 1 on POST.
 * Never exposes password_hash or salt. Uses ONLY $0 free-tier AI stack.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import { sha256Hex as sha256TextHex } from '../../_lib/admin-2fa.js';
import { ensureCandidateAuthSchema, generateOtpCode } from '../auth/_utils.js';
import {
  ensureSecurityV556Schema,
  appendTamperEvidentAudit,
  formatIstTimestamp,
  getClientIp,
  sendSecurityEmail
} from '../../_lib/security-waf-v556.js';

const NO_STORE = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE });
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const r = await stmt.all();
    return Array.isArray(r?.results) ? r.results : [];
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

let schemaReady = null;
export async function ensureCandidateManagerSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await ensureSecurityV556Schema(db);
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_preferences (
          candidate_email TEXT PRIMARY KEY,
          candidate_id TEXT DEFAULT '',
          exam_track TEXT DEFAULT 'OSSC / OSSSC',
          district TEXT DEFAULT 'Khordha',
          preferred_lang TEXT DEFAULT 'en',
          dashboard_focus TEXT DEFAULT 'overview',
          mentor_banner TEXT DEFAULT '',
          updated_by TEXT DEFAULT 'Admin',
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_direct_materials (
          id TEXT PRIMARY KEY,
          candidate_email TEXT NOT NULL,
          candidate_id TEXT DEFAULT '',
          item_kind TEXT NOT NULL,
          item_id TEXT DEFAULT '',
          title TEXT NOT NULL,
          url TEXT DEFAULT '',
          note TEXT DEFAULT '',
          assigned_by TEXT DEFAULT 'Admin',
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_cand_direct_mat_email ON candidate_direct_materials(candidate_email, created_at DESC)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_dashboard_blueprints (
          candidate_id TEXT PRIMARY KEY,
          hero_title_en TEXT DEFAULT '',
          hero_title_or TEXT DEFAULT '',
          subtitle_en TEXT DEFAULT '',
          subtitle_or TEXT DEFAULT '',
          widget_order_json TEXT DEFAULT '[]',
          priority_tags_json TEXT DEFAULT '[]',
          daily_roadmap_json TEXT DEFAULT '[]',
          career_bridge_json TEXT DEFAULT '[]',
          eligibility_summary_en TEXT DEFAULT '',
          eligibility_summary_or TEXT DEFAULT '',
          ai_provider TEXT DEFAULT 'deterministic',
          generated_at TEXT NOT NULL
        )`)
      ]);

      // v561 + v562: Idempotent PRAGMA table_info + ALTER TABLE column extensions on candidate_preferences
      const info = await db.prepare('PRAGMA table_info(candidate_preferences)').all().catch(() => ({ results: [] }));
      const existing = new Set((info?.results || []).map((r) => String(r.name || '').trim()));
      const requiredCols = [
        ['onboarding_completed', 'INTEGER DEFAULT 0'],
        ['qualification', "TEXT DEFAULT ''"],
        ['stream', "TEXT DEFAULT ''"],
        ['category', "TEXT DEFAULT 'UR'"],
        ['birth_date', "TEXT DEFAULT ''"],
        ['birth_year', 'INTEGER'],
        ['home_district', "TEXT DEFAULT ''"],
        ['target_exams_json', "TEXT DEFAULT '[]'"],
        ['language_mode', "TEXT DEFAULT 'bilingual'"],
        ['daily_study_hours', "TEXT DEFAULT '2-4 hrs'"],
        ['weak_subjects_json', "TEXT DEFAULT '[]'"],
        ['workspace_mode', "TEXT DEFAULT 'balanced'"],
        ['ai_personalization_consent', 'INTEGER DEFAULT 1'],
        ['age_years', 'INTEGER'],
        ['state_ut', "TEXT DEFAULT 'Odisha'"],
        ['current_stage', "TEXT DEFAULT ''"],
        ['learning_style', "TEXT DEFAULT 'balanced'"],
        ['study_slot', "TEXT DEFAULT 'morning'"],
        ['calibration_level', "TEXT DEFAULT 'practice'"],
        ['strict_match_only', 'INTEGER DEFAULT 1'],
        ['closing_alerts_enabled', 'INTEGER DEFAULT 1'],
        ['weekly_digest_enabled', 'INTEGER DEFAULT 0'],
        ['active_preset_id', "TEXT DEFAULT ''"],
        ['preference_hash', "TEXT DEFAULT ''"]
      ];
      for (const [col, def] of requiredCols) {
        if (!existing.has(col)) {
          await db.prepare(`ALTER TABLE candidate_preferences ADD COLUMN ${col} ${def}`).run().catch(() => {});
        }
      }

      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_preference_presets (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          preset_name TEXT NOT NULL,
          preferences_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_doc_checklist (
          candidate_id TEXT NOT NULL,
          doc_key TEXT NOT NULL,
          label_en TEXT DEFAULT '',
          label_or TEXT DEFAULT '',
          checked INTEGER DEFAULT 0,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (candidate_id, doc_key)
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_quiz_attempts (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          subject TEXT NOT NULL,
          score INTEGER NOT NULL,
          total INTEGER NOT NULL,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_ai_notice_cache (
          cache_key TEXT PRIMARY KEY,
          item_type TEXT NOT NULL,
          item_id TEXT DEFAULT '',
          qualification TEXT DEFAULT '',
          language_mode TEXT DEFAULT 'bilingual',
          decoded_json TEXT NOT NULL,
          ai_provider TEXT DEFAULT 'deterministic',
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS curated_references (
          id TEXT PRIMARY KEY,
          domain TEXT DEFAULT 'Competitive & Govt',
          track_slug TEXT DEFAULT '',
          subject TEXT DEFAULT '',
          ref_type TEXT NOT NULL,
          title TEXT NOT NULL,
          url TEXT NOT NULL,
          author_or_channel TEXT DEFAULT '',
          language_mode TEXT DEFAULT 'bilingual',
          verified_by_admin INTEGER DEFAULT 1,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_requests (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          request_type TEXT NOT NULL,
          track_slug TEXT DEFAULT '',
          subject_or_book TEXT NOT NULL,
          details TEXT DEFAULT '',
          status TEXT DEFAULT 'submitted',
          unread_by_student INTEGER DEFAULT 0,
          unread_by_admin INTEGER DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_messages (
          id TEXT PRIMARY KEY,
          request_id TEXT NOT NULL,
          sender_role TEXT NOT NULL,
          body TEXT NOT NULL,
          attachment_type TEXT DEFAULT '',
          attachment_ref TEXT DEFAULT '',
          created_at TEXT NOT NULL
        )`)
      ]);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

export async function handleAdminCandidateManagerApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Admin authentication required' }, err?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureCandidateAuthSchema(env);
  await ensureCandidateManagerSchema(env.DB);
  const nowIso = new Date().toISOString();
  const actorLabel = String(actor.email || actor.username || actor.id || 'Admin');
  const ip = getClientIp(request);

  if (request.method === 'GET') {
    const [students, prefs, matCounts, qCounts, mediaCatalog, studyCatalog, lmsCourses, lmsResources] = await Promise.all([
      safeAll(env.DB, `
        SELECT id, full_name, email, phone, district,
               COALESCE(email_verified, 0) AS email_verified,
               COALESCE(account_locked, 0) AS account_locked,
               COALESCE(failed_attempts, 0) AS failed_attempts,
               dpdp_consent_at, created_at, last_login_at
        FROM candidates
        ORDER BY created_at DESC LIMIT 200
      `),
      safeAll(env.DB, 'SELECT * FROM candidate_preferences LIMIT 200'),
      safeAll(env.DB, 'SELECT LOWER(candidate_email) AS em, COUNT(*) AS n FROM candidate_direct_materials GROUP BY LOWER(candidate_email)'),
      safeAll(env.DB, "SELECT LOWER(COALESCE(author_email, '')) AS em, COUNT(*) AS n FROM community_posts WHERE status IN ('pending','open') GROUP BY LOWER(COALESCE(author_email, ''))"),
      safeAll(env.DB, "SELECT id, title_en AS title, r2_key, mime_type FROM media_files WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 40"),
      safeAll(env.DB, "SELECT id, slug, title_en AS title FROM study_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 40"),
      safeAll(env.DB, "SELECT id, title FROM lms_courses WHERE status = 'published' ORDER BY sort_order ASC LIMIT 30"),
      safeAll(env.DB, "SELECT id, title, resource_type, url FROM lms_resources WHERE status = 'published' ORDER BY updated_at DESC LIMIT 40")
    ]);

    const prefMap = new Map(prefs.map((p) => [String(p.candidate_email || '').toLowerCase(), p]));
    const matMap = new Map(matCounts.map((m) => [String(m.em || '').toLowerCase(), Number(m.n || 0)]));
    const qMap = new Map(qCounts.map((q) => [String(q.em || '').toLowerCase(), Number(q.n || 0)]));

    const enriched = students.map((s) => {
      const em = String(s.email || '').toLowerCase();
      return {
        ...s,
        preferences: prefMap.get(em) || null,
        assignedMaterialsCount: matMap.get(em) || 0,
        openQueriesCount: qMap.get(em) || 0
      };
    });

    return json({
      ok: true,
      syncedAt: nowIso,
      syncedIst: formatIstTimestamp(nowIso),
      students: enriched,
      catalog: {
        mediaPdfs: mediaCatalog.map((m) => ({ id: m.id, title: m.title || m.r2_key, url: m.r2_key ? `/files/${m.r2_key}` : '' })),
        studyGuides: studyCatalog.map((g) => ({ id: g.id, title: g.title, url: g.slug ? `/study-library/?slug=${encodeURIComponent(g.slug)}` : '/study-library/' })),
        lmsCourses: lmsCourses.map((c) => ({ id: c.id, title: c.title, url: '/candidate-hub/#courses' })),
        lmsTests: lmsResources.map((r) => ({ id: r.id, title: r.title, url: r.url || '/candidate-hub/#tests' }))
      }
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    // 1. LOAD STUDENT 360° INSPECTOR DETAILS (with v561 AI Blueprint & Eligibility Profile)
    if (action === 'get_student_360') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Student email is required.' }, 400);
      const [student, preferences, materials, posts, inquiries] = await Promise.all([
        safeFirst(env.DB, `
          SELECT id, full_name, email, phone, district,
                 COALESCE(email_verified, 0) AS email_verified,
                 COALESCE(account_locked, 0) AS account_locked,
                 COALESCE(failed_attempts, 0) AS failed_attempts,
                 dpdp_consent_at, created_at, last_login_at
          FROM candidates WHERE LOWER(email) = ? LIMIT 1
        `, [email]),
        safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [email]),
        safeAll(env.DB, 'SELECT * FROM candidate_direct_materials WHERE LOWER(candidate_email) = ? ORDER BY created_at DESC LIMIT 50', [email]),
        safeAll(env.DB, "SELECT id, title_en, body_en, status, official_reply, created_at FROM community_posts WHERE LOWER(COALESCE(author_email, '')) = ? ORDER BY created_at DESC LIMIT 30", [email]),
        safeAll(env.DB, "SELECT id, tracking_code, subject, message, status, response_text, created_at FROM about_public_inquiries WHERE LOWER(COALESCE(email, '')) = ? ORDER BY created_at DESC LIMIT 20", [email])
      ]);
      const candId = (student && student.id) || (preferences && preferences.candidate_id) || '';
      let blueprint = null;
      let presets = [];
      let docChecklistRows = [];
      let quizAttempts = [];
      if (candId) {
        const [bp, pRows, dRows, qRows] = await Promise.all([
          safeFirst(env.DB, 'SELECT * FROM candidate_dashboard_blueprints WHERE candidate_id = ?', [candId]),
          safeAll(env.DB, 'SELECT id, preset_name, preferences_json, updated_at FROM candidate_preference_presets WHERE candidate_id = ? ORDER BY updated_at DESC LIMIT 3', [candId]),
          safeAll(env.DB, 'SELECT doc_key, label_en, label_or, checked, updated_at FROM candidate_doc_checklist WHERE candidate_id = ?', [candId]),
          safeAll(env.DB, 'SELECT id, subject, score, total, created_at FROM candidate_quiz_attempts WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 10', [candId])
        ]);
        presets = pRows;
        docChecklistRows = dRows;
        quizAttempts = qRows;
        if (bp) {
          const parseArr = (s) => { try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
          blueprint = {
            ...bp,
            widget_order: parseArr(bp.widget_order_json),
            priority_tags: parseArr(bp.priority_tags_json),
            daily_roadmap: parseArr(bp.daily_roadmap_json),
            career_bridge: parseArr(bp.career_bridge_json)
          };
        }
      }
      const totalDocs = 8;
      const checkedDocs = docChecklistRows.filter((d) => Number(d.checked) === 1).length;
      const rm = (blueprint && Array.isArray(blueprint.daily_roadmap)) ? blueprint.daily_roadmap : [];
      const rmDone = rm.filter((t) => Boolean(t.done)).length;
      let readinessScore = 0;
      if (Number(preferences?.onboarding_completed || 0) === 1) readinessScore += 15;
      if (Number(preferences?.age_years) >= 14 || preferences?.birth_date || preferences?.birth_year) readinessScore += 5;
      readinessScore += Math.round((checkedDocs / totalDocs) * 35);
      if (rm.length) readinessScore += Math.round((rmDone / rm.length) * 25);
      if (quizAttempts.length) {
        const latest = quizAttempts[0];
        const ratio = Number(latest.total) > 0 ? Math.min(1, Number(latest.score || 0) / Number(latest.total)) : 0.5;
        readinessScore += Math.round(10 + ratio * 10);
      } else if (preferences?.calibration_level) {
        readinessScore += preferences.calibration_level === 'revision' ? 14 : (preferences.calibration_level === 'practice' ? 10 : 6);
      }
      readinessScore = Math.max(0, Math.min(100, Math.round(readinessScore)));

      const activePreset = presets.find((p) => p.id === (preferences && preferences.active_preset_id)) || null;
      let wideSubjects = [];
      try {
        const ws = JSON.parse((preferences && preferences.weak_subjects_json) || '[]');
        if (Array.isArray(ws)) wideSubjects = ws;
      } catch {}

      return json({
        ok: true,
        student,
        preferences,
        blueprint,
        materials,
        posts,
        inquiries,
        presets,
        activePresetName: activePreset ? activePreset.preset_name : '',
        wideSubjects,
        docChecklistSummary: { checked: checkedDocs, total: totalDocs, items: docChecklistRows },
        quizAttempts,
        readinessScore
      });
    }

    // 2. CUSTOMIZE STUDENT DASHBOARD PREFERENCES (v561 + v562 2-Way Mentor Sync)
    if (action === 'save_student_preferences') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Student email is required.' }, 400);
      const examTrack = String(body.exam_track || 'OSSC / OSSSC').trim().slice(0, 80);
      const stateUt = String(body.state_ut || 'Odisha').trim().slice(0, 60);
      const district = String(body.district || body.home_district || 'Khordha').trim().slice(0, 80);
      const prefLang = ['or', 'hi'].includes(String(body.preferred_lang || '')) ? String(body.preferred_lang) : 'en';
      const langMode = ['en', 'or', 'bilingual', 'bilingual_hi', 'hi'].includes(String(body.language_mode || '')) ? String(body.language_mode) : (prefLang === 'or' ? 'or' : 'bilingual');
      const dashFocus = ['overview', 'courses', 'notices', 'materials', 'tests'].includes(String(body.dashboard_focus || '')) ? String(body.dashboard_focus) : 'overview';
      const mentorBanner = String(body.mentor_banner || '').replace(/[<>]/g, '').trim().slice(0, 320);
      const qualification = String(body.qualification || '').trim().slice(0, 80);
      const stream = String(body.stream || '').trim().slice(0, 80);
      const category = ['UR', 'SEBC', 'OBC', 'SC', 'ST', 'EWS', 'PwBD', 'PwD', 'Women', 'Ex-Serviceman'].includes(String(body.category || '')) ? String(body.category) : 'UR';
      const workspaceMode = ['study', 'balanced', 'application', 'career_discovery'].includes(String(body.workspace_mode || '')) ? String(body.workspace_mode) : 'balanced';
      const calibrationLevel = ['foundation', 'practice', 'revision'].includes(String(body.calibration_level || '')) ? String(body.calibration_level) : 'practice';
      const ageNum = Number(body.age_years);
      const ageYears = Number.isFinite(ageNum) && ageNum >= 14 && ageNum <= 65 ? Math.floor(ageNum) : null;

      await env.DB.batch([
        env.DB.prepare(`
          INSERT INTO candidate_preferences (
            candidate_email, candidate_id, exam_track, state_ut, district, home_district,
            preferred_lang, language_mode, dashboard_focus, mentor_banner, qualification, stream,
            category, workspace_mode, calibration_level, age_years, updated_by, updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(candidate_email) DO UPDATE SET
            exam_track = excluded.exam_track,
            state_ut = excluded.state_ut,
            district = excluded.district,
            home_district = excluded.home_district,
            preferred_lang = excluded.preferred_lang,
            language_mode = excluded.language_mode,
            dashboard_focus = excluded.dashboard_focus,
            mentor_banner = excluded.mentor_banner,
            qualification = CASE WHEN excluded.qualification != '' THEN excluded.qualification ELSE candidate_preferences.qualification END,
            stream = CASE WHEN excluded.stream != '' THEN excluded.stream ELSE candidate_preferences.stream END,
            category = excluded.category,
            workspace_mode = excluded.workspace_mode,
            calibration_level = excluded.calibration_level,
            age_years = COALESCE(excluded.age_years, candidate_preferences.age_years),
            updated_by = excluded.updated_by,
            updated_at = excluded.updated_at
        `).bind(email, String(body.candidate_id || ''), examTrack, stateUt, district, district, prefLang, langMode, dashFocus, mentorBanner, qualification, stream, category, workspaceMode, calibrationLevel, ageYears, actorLabel, nowIso),
        env.DB.prepare('UPDATE candidates SET district = ? WHERE LOWER(email) = ?').bind(district, email)
      ]);
      await invalidateAllPublicCaches(request, ['/api/candidate/lms-feed']).catch(() => {});
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_prefs',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: email,
        summary: `Customized student dashboard preferences (track=${examTrack}, district=${district}, lang=${prefLang}, mode=${workspaceMode}, cat=${category}).`
      });
      return json({ ok: true, email });
    }

    if (action === 'reset_student_onboarding') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Student email is required.' }, 400);
      await env.DB.prepare('UPDATE candidate_preferences SET onboarding_completed = 0, updated_by = ?, updated_at = ? WHERE LOWER(candidate_email) = ?')
        .bind(actorLabel, nowIso, email).run();
      await invalidateAllPublicCaches(request, ['/api/candidate/lms-feed']).catch(() => {});
      return json({ ok: true, email, onboarding_completed: 0 });
    }

    // 3. ASSIGN / REMOVE DIRECT STUDY MATERIALS, PDFs & COURSES
    if (action === 'assign_direct_material') {
      const email = String(body.email || '').trim().toLowerCase();
      const title = String(body.title || '').trim().slice(0, 180);
      if (!email || !title) return json({ ok: false, error: 'Student email and material title are required.' }, 400);
      const kind = ['media_pdf', 'study_guide', 'lms_course', 'lms_test'].includes(String(body.item_kind || '')) ? String(body.item_kind) : 'media_pdf';
      const id = `cdm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      await env.DB.prepare(`
        INSERT INTO candidate_direct_materials (id, candidate_email, candidate_id, item_kind, item_id, title, url, note, assigned_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        id, email, String(body.candidate_id || ''), kind, String(body.item_id || '').slice(0, 120),
        title, String(body.url || '').slice(0, 400), String(body.note || '').slice(0, 300), actorLabel, nowIso
      ).run();
      await invalidateAllPublicCaches(request, ['/api/candidate/lms-feed']).catch(() => {});
      return json({ ok: true, id });
    }

    if (action === 'remove_direct_material' && body.id) {
      await env.DB.prepare('DELETE FROM candidate_direct_materials WHERE id = ?').bind(String(body.id)).run();
      return json({ ok: true, deleted: true });
    }

    // 4. BLOCK / UNLOCK / VERIFY / RESET PIN / FORCE LOGOUT / DPDP EXPORT
    if (action === 'toggle_block_student') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Email required.' }, 400);
      const row = await safeFirst(env.DB, 'SELECT COALESCE(account_locked, 0) AS locked FROM candidates WHERE LOWER(email) = ?', [email]);
      const next = body.locked !== undefined ? (body.locked ? 1 : 0) : (Number(row?.locked || 0) === 1 ? 0 : 1);
      await env.DB.batch([
        env.DB.prepare('UPDATE candidates SET account_locked = ?, failed_attempts = 0, lockout_until = 0 WHERE LOWER(email) = ?').bind(next, email),
        env.DB.prepare('UPDATE users SET status = ?, failed_attempts = 0, lockout_until = 0 WHERE LOWER(email) = ?').bind(next ? 'blocked' : 'active', email),
        ...(next ? [env.DB.prepare('DELETE FROM sessions WHERE LOWER(email) = ?').bind(email)] : [])
      ]).catch(() => {});
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_lock',
        severity: next ? 'warn' : 'info',
        actor: actorLabel,
        ip,
        targetPath: email,
        summary: `Admin ${next ? 'blocked/suspended' : 'unlocked'} student account ${email}.`
      });
      return json({ ok: true, email, account_locked: next });
    }

    if (action === 'verify_student_email') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Email required.' }, 400);
      await env.DB.batch([
        env.DB.prepare('UPDATE candidates SET email_verified = 1 WHERE LOWER(email) = ?').bind(email),
        env.DB.prepare('UPDATE users SET email_verified = 1 WHERE LOWER(email) = ?').bind(email)
      ]).catch(() => {});
      return json({ ok: true, email, email_verified: 1 });
    }

    if (action === 'generate_reset_pin') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return json({ ok: false, error: 'Email required.' }, 400);
      const code = generateOtpCode();
      const codeHash = await sha256TextHex(`${email}:reset_password:${code}`);
      const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
      const otpId = `cotp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(`
        INSERT INTO candidate_otps (id, email, purpose, code_hash, attempts, max_attempts, expires_at, created_at)
        VALUES (?, ?, 'reset_password', ?, 0, 5, ?, ?)
      `).bind(otpId, email, codeHash, expiresAt, nowIso).run();
      await sendSecurityEmail(env, {
        to: email,
        subject: 'CSOdisha Password Reset PIN (15 min)',
        text: `Your 6-digit password reset PIN is: ${code} (valid 15 minutes).`
      }).catch(() => {});
      await appendTamperEvidentAudit(env.DB, {
        eventType: 'candidate_reset',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: email,
        summary: `Generated 1-time 6-digit Password Reset PIN for ${email} via Candidate Manager 360°.`
      });
      return json({ ok: true, email, resetPin: code, expiresInMinutes: 15 });
    }

    if (action === 'force_logout_student') {
      const email = String(body.email || '').trim().toLowerCase();
      const res = await env.DB.prepare('DELETE FROM sessions WHERE LOWER(email) = ?').bind(email).run().catch(() => ({ meta: { changes: 0 } }));
      return json({ ok: true, revoked: Number(res?.meta?.changes || 0) });
    }

    if (action === 'export_student_dpdp') {
      const email = String(body.email || '').trim().toLowerCase();
      const [student, prefs, mats] = await Promise.all([
        safeFirst(env.DB, 'SELECT id, full_name, email, phone, district, email_verified, dpdp_consent_at, created_at, last_login_at FROM candidates WHERE LOWER(email) = ?', [email]),
        safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [email]),
        safeAll(env.DB, 'SELECT * FROM candidate_direct_materials WHERE LOWER(candidate_email) = ?', [email])
      ]);
      return json({
        ok: true,
        filename: `dpdp-export-${email.replace(/[^a-z0-9]/gi, '_')}-${nowIso.slice(0, 10)}.json`,
        payload: { exported_at: nowIso, exported_ist: formatIstTimestamp(nowIso), student, preferences: prefs, direct_materials: mats }
      });
    }

    // 5. APPROVE / REJECT / SOLVE STUDENT CONTENT & QUERIES + $0 AI REPLY
    if (action === 'moderate_student_query') {
      const kind = body.kind === 'inquiry' ? 'inquiry' : 'post';
      const id = String(body.id || '').trim();
      const decision = String(body.decision || 'approve');
      const reply = String(body.reply || '').trim().slice(0, 1500);
      if (!id) return json({ ok: false, error: 'Missing query id.' }, 400);

      if (kind === 'inquiry') {
        const nextSt = decision === 'reject' ? 'closed' : 'resolved';
        await env.DB.prepare('UPDATE about_public_inquiries SET status = ?, response_text = ?, updated_at = ? WHERE id = ?')
          .bind(nextSt, reply || 'Resolved by CSOdisha Student Helpdesk.', nowIso, id).run().catch(() => {});
      } else {
        const nextSt = decision === 'reject' ? 'hidden' : 'published';
        await env.DB.prepare('UPDATE community_posts SET status = ?, official_reply = COALESCE(NULLIF(?, ""), official_reply), updated_at = ? WHERE id = ?')
          .bind(nextSt, reply, nowIso, id).run().catch(() => {});
      }
      await invalidateAllPublicCaches(request).catch(() => {});
      return json({ ok: true, id, decision });
    }

    if (action === 'ai_draft_student_reply') {
      const question = String(body.question || '').trim().slice(0, 1000);
      if (!question) return json({ ok: false, error: 'Question text required.' }, 400);
      let reply = 'Thank you for reaching out to CSOdisha Student Desk. Please verify official exam dates and eligibility directly against the primary .gov.in notification PDF linked on your dashboard.';
      let provider = 'deterministic_fallback';
      try {
        const ai = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          structuredJson: true,
          maxTokens: 600,
          temperature: 0.2,
          systemPrompt: 'You are CSOdisha Official Mentor Desk for Odisha OPSC/OSSC/OSSSC/OTET aspirants. Return STRICT JSON: {"reply":"Concise, helpful bilingual EN + Odia official answer (max 120 words) citing official .gov.in verification."}',
          userPrompt: `Draft an official verified reply to this student query:\n${question}`
        });
        if (ai && ai.ok && ai.parsed && ai.parsed.reply) {
          reply = String(ai.parsed.reply);
          provider = ai.provider || provider;
        }
      } catch {}
      return json({ ok: true, reply, provider });
    }

    // 6. v564 STUDENT REQUESTS & CONTENT DEMAND INBOX + CURATED REFERENCES PUBLISHER
    if (action === 'list_requests_inbox') {
      const [reqs, msgs, demandRows, refs] = await Promise.all([
        safeAll(env.DB, `
          SELECT r.*, c.full_name, c.email, c.district
          FROM candidate_requests r
          LEFT JOIN candidates c ON c.id = r.candidate_id
          ORDER BY r.unread_by_admin DESC, r.updated_at DESC LIMIT 80
        `),
        safeAll(env.DB, 'SELECT * FROM candidate_messages ORDER BY created_at ASC LIMIT 400'),
        safeAll(env.DB, "SELECT COALESCE(NULLIF(track_slug, ''), 'General') AS track, COUNT(*) AS demand_count FROM candidate_requests GROUP BY COALESCE(NULLIF(track_slug, ''), 'General') ORDER BY demand_count DESC LIMIT 20"),
        safeAll(env.DB, 'SELECT * FROM curated_references ORDER BY created_at DESC LIMIT 60')
      ]);
      const byReq = new Map();
      for (const m of msgs) {
        if (!byReq.has(m.request_id)) byReq.set(m.request_id, []);
        byReq.get(m.request_id).push(m);
      }
      const enriched = reqs.map((r) => ({ ...r, messages: byReq.get(r.id) || [] }));
      const unreadAdminCount = enriched.filter((r) => Number(r.unread_by_admin || 0) === 1).length;
      return json({ ok: true, requests: enriched, unreadAdminCount, demandByTrack: demandRows, curatedReferences: refs });
    }

    if (action === 'reply_student_request') {
      const requestId = String(body.request_id || '').trim();
      const replyBody = String(body.body || '').replace(/[<>]/g, '').trim().slice(0, 1500);
      const attachmentType = ['study_library', 'r2_pdf', 'youtube', 'website', 'book', ''].includes(String(body.attachment_type || ''))
        ? String(body.attachment_type || '')
        : '';
      const attachmentRef = String(body.attachment_ref || '').replace(/[<>]/g, '').trim().slice(0, 400);
      const nextStatus = ['submitted', 'in_review', 'fulfilled', 'resolved'].includes(String(body.status || ''))
        ? String(body.status)
        : 'fulfilled';
      if (!requestId || !replyBody) return json({ ok: false, error: 'request_id and reply body are required.' }, 400);

      const msgId = `cmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.batch([
        env.DB.prepare(`
          INSERT INTO candidate_messages (id, request_id, sender_role, body, attachment_type, attachment_ref, created_at)
          VALUES (?, ?, 'admin', ?, ?, ?, ?)
        `).bind(msgId, requestId, replyBody, attachmentType, attachmentRef, nowIso),
        env.DB.prepare(`
          UPDATE candidate_requests
          SET status = ?, unread_by_student = 1, unread_by_admin = 0, updated_at = ?
          WHERE id = ?
        `).bind(nextStatus, nowIso, requestId)
      ]);
      await invalidateAllPublicCaches(request, ['/api/candidate/lms-feed']).catch(() => {});
      return json({ ok: true, id: msgId, request_id: requestId, status: nextStatus });
    }

    if (action === 'add_curated_reference') {
      const title = String(body.title || '').replace(/[<>]/g, '').trim().slice(0, 180);
      const url = String(body.url || '').trim().slice(0, 400);
      const refType = ['book', 'website', 'youtube', 'pyq'].includes(String(body.ref_type || '')) ? String(body.ref_type) : 'book';
      if (!title || !url) return json({ ok: false, error: 'Reference title and URL are required.' }, 400);
      if (!/^(\/|https?:\/\/)/i.test(url)) return json({ ok: false, error: 'URL must start with / or https://' }, 400);

      let authorOrChannel = String(body.author_or_channel || actorLabel).slice(0, 100);
      let thumbnailUrl = String(body.thumbnail_url || '').trim().slice(0, 400);
      // v566: Server-side $0 YouTube oEmbed metadata fetch (zero API key) for admin-verified YouTube links
      if ((refType === 'youtube' || /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url)) && !thumbnailUrl) {
        try {
          const ctrl = new AbortController();
          const tmr = setTimeout(() => ctrl.abort(), 4000);
          const oRes = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: ctrl.signal });
          clearTimeout(tmr);
          if (oRes.ok) {
            const oData = await oRes.json().catch(() => null);
            if (oData && typeof oData.thumbnail_url === 'string' && /^https:\/\//i.test(oData.thumbnail_url)) {
              thumbnailUrl = oData.thumbnail_url.slice(0, 400);
            }
            if (oData && oData.author_name && (!body.author_or_channel || !String(body.author_or_channel).trim())) {
              authorOrChannel = String(oData.author_name).replace(/[<>]/g, '').trim().slice(0, 100);
            }
          }
        } catch {}
      }

      const id = `cref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(`
        INSERT INTO curated_references (id, domain, track_slug, subject, ref_type, title, url, author_or_channel, language_mode, thumbnail_url, verified_by_admin, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).bind(
        id,
        String(body.domain || 'Competitive & Govt').slice(0, 80),
        String(body.track_slug || '').slice(0, 80),
        String(body.subject || '').slice(0, 80),
        refType,
        title,
        url,
        authorOrChannel,
        String(body.language_mode || 'bilingual').slice(0, 20),
        thumbnailUrl,
        nowIso
      ).run();
      await invalidateAllPublicCaches(request, ['/api/candidate/lms-feed']).catch(() => {});
      return json({ ok: true, id, thumbnail_url: thumbnailUrl, author_or_channel: authorOrChannel });
    }

    if (action === 'delete_curated_reference' && body.id) {
      await env.DB.prepare('DELETE FROM curated_references WHERE id = ?').bind(String(body.id)).run();
      return json({ ok: true, deleted: true });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

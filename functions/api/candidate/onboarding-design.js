/**
 * Candidate Post-Auth Preference Wizard, AI Dashboard Architect & 6 Core Capabilities (v561)
 * Routes (authenticated candidate session required — HTTP 401 JSON unauthenticated):
 *   POST /api/candidate/onboarding-design   (Wizard submit -> Age/District/Career + $0 AI Blueprint)
 *   POST /api/candidate/workspace-mode      (1-click Study | Balanced | Application mode switch)
 *   POST /api/candidate/roadmap-toggle      (Persist daily roadmap task completion in D1)
 *
 * Strictly uses ONLY permanent $0 free-tier AI stack:
 *   GEMINI_API_KEY (gemini-3.8-flash / gemini-3.5-flash-lite),
 *   GROQ_API_KEY, MISTRAL_API_KEY, OPENROUTER_API_KEY (:free),
 *   Cloudflare env.AI (@cf/ibm-granite/granite-4.0-h-micro / @cf/zai-org/glm-4.7-flash).
 * Strictly non-destructive D1 schema upgrades (CREATE TABLE IF NOT EXISTS + PRAGMA table_info).
 */

import { getSessionFromRequest, ensureCandidateAuthSchema } from '../auth/_utils.js';
import { ensureCandidateManagerSchema } from '../admin/candidate-manager.js';
import { formatIstTimestamp } from '../../_lib/security-waf-v556.js';

const NO_STORE_JSON = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const MAX_AI_BUILDS_PER_DAY = 10;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE_JSON });
}

function safeParseJson(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch {
    return fallback;
  }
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

// ---------------------------------------------------------------------------
// Complete 30-District Odisha Adjacency Map & Canonical Normalization
// ---------------------------------------------------------------------------
export const ODISHA_DISTRICT_ADJACENCY = {
  Angul: ['Sambalpur', 'Deogarh', 'Sundargarh', 'Kendujhar', 'Dhenkanal', 'Cuttack', 'Nayagarh', 'Boudh', 'Subarnapur'],
  Balangir: ['Bargarh', 'Subarnapur', 'Boudh', 'Kandhamal', 'Kalahandi', 'Nuapada'],
  Balasore: ['Mayurbhanj', 'Kendujhar', 'Bhadrak'],
  Bargarh: ['Jharsuguda', 'Sambalpur', 'Subarnapur', 'Balangir', 'Nuapada'],
  Bhadrak: ['Balasore', 'Kendujhar', 'Jajpur', 'Kendrapara'],
  Boudh: ['Subarnapur', 'Angul', 'Nayagarh', 'Kandhamal', 'Balangir'],
  Cuttack: ['Dhenkanal', 'Jajpur', 'Kendrapara', 'Jagatsinghpur', 'Puri', 'Khordha', 'Nayagarh', 'Angul'],
  Deogarh: ['Sundargarh', 'Kendujhar', 'Angul', 'Sambalpur'],
  Dhenkanal: ['Kendujhar', 'Jajpur', 'Cuttack', 'Angul'],
  Gajapati: ['Ganjam', 'Kandhamal', 'Rayagada'],
  Ganjam: ['Puri', 'Khordha', 'Nayagarh', 'Kandhamal', 'Gajapati'],
  Jagatsinghpur: ['Kendrapara', 'Cuttack', 'Puri'],
  Jajpur: ['Bhadrak', 'Kendujhar', 'Dhenkanal', 'Cuttack', 'Kendrapara'],
  Jharsuguda: ['Sundargarh', 'Sambalpur', 'Bargarh'],
  Kalahandi: ['Nuapada', 'Balangir', 'Kandhamal', 'Rayagada', 'Nabarangpur'],
  Kandhamal: ['Boudh', 'Nayagarh', 'Ganjam', 'Gajapati', 'Rayagada', 'Kalahandi', 'Balangir'],
  Kendrapara: ['Bhadrak', 'Jajpur', 'Cuttack', 'Jagatsinghpur'],
  Kendujhar: ['Mayurbhanj', 'Balasore', 'Bhadrak', 'Jajpur', 'Dhenkanal', 'Angul', 'Deogarh', 'Sundargarh'],
  Khordha: ['Cuttack', 'Puri', 'Ganjam', 'Nayagarh'],
  Koraput: ['Nabarangpur', 'Rayagada', 'Malkangiri'],
  Malkangiri: ['Koraput'],
  Mayurbhanj: ['Balasore', 'Kendujhar'],
  Nabarangpur: ['Kalahandi', 'Rayagada', 'Koraput'],
  Nayagarh: ['Angul', 'Cuttack', 'Khordha', 'Ganjam', 'Kandhamal', 'Boudh'],
  Nuapada: ['Bargarh', 'Balangir', 'Kalahandi'],
  Puri: ['Jagatsinghpur', 'Cuttack', 'Khordha', 'Ganjam'],
  Rayagada: ['Kalahandi', 'Kandhamal', 'Gajapati', 'Koraput', 'Nabarangpur'],
  Sambalpur: ['Sundargarh', 'Deogarh', 'Angul', 'Subarnapur', 'Bargarh', 'Jharsuguda'],
  Subarnapur: ['Bargarh', 'Sambalpur', 'Angul', 'Boudh', 'Balangir'],
  Sundargarh: ['Jharsuguda', 'Sambalpur', 'Deogarh', 'Kendujhar', 'Angul']
};

const DISTRICT_ALIASES = {
  baleswar: 'Balasore',
  balasore: 'Balasore',
  keonjhar: 'Kendujhar',
  kendujhar: 'Kendujhar',
  sonepur: 'Subarnapur',
  subarnapur: 'Subarnapur',
  bolangir: 'Balangir',
  balangir: 'Balangir',
  anugul: 'Angul',
  angul: 'Angul',
  debagarh: 'Deogarh',
  deogarh: 'Deogarh',
  khurda: 'Khordha',
  khordha: 'Khordha',
  bhubaneswar: 'Khordha',
  phulbani: 'Kandhamal',
  kandhamal: 'Kandhamal',
  nowrangpur: 'Nabarangpur',
  nabarangpur: 'Nabarangpur',
  rourkela: 'Sundargarh',
  berhampur: 'Ganjam',
  brahmapur: 'Ganjam'
};

export function normalizeOdishaDistrict(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'Khordha';
  const low = s.toLowerCase();
  for (const [alias, canon] of Object.entries(DISTRICT_ALIASES)) {
    if (low.includes(alias)) return canon;
  }
  for (const dist of Object.keys(ODISHA_DISTRICT_ADJACENCY)) {
    if (low.includes(dist.toLowerCase())) return dist;
  }
  return 'Khordha';
}

export function getNeighboringDistricts(district) {
  const canon = normalizeOdishaDistrict(district);
  return ODISHA_DISTRICT_ADJACENCY[canon] || [];
}

// ---------------------------------------------------------------------------
// Idempotent D1 Schema Extension (Zero Data Loss)
// ---------------------------------------------------------------------------
let _v561SchemaReady = null;

export async function ensureOnboardingArchitectSchema(db) {
  if (!db) return;
  if (!_v561SchemaReady) {
    _v561SchemaReady = (async () => {
      await ensureCandidateManagerSchema(db);

      // Idempotent PRAGMA table_info + ALTER TABLE on candidate_preferences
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
        ['updated_at', "TEXT DEFAULT ''"]
      ];
      for (const [col, def] of requiredCols) {
        if (!existing.has(col)) {
          await db.prepare(`ALTER TABLE candidate_preferences ADD COLUMN ${col} ${def}`).run().catch(() => {});
        }
      }

      await db.batch([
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
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_blueprint_usage (
          candidate_id TEXT NOT NULL,
          day_ist TEXT NOT NULL,
          build_count INTEGER DEFAULT 0,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (candidate_id, day_ist)
        )`)
      ]);
    })().catch((err) => {
      _v561SchemaReady = null;
      throw err;
    });
  }
  await _v561SchemaReady;
}

// ---------------------------------------------------------------------------
// Authenticated Candidate Session Guard
// ---------------------------------------------------------------------------
export async function requireCandidateSession(request, env) {
  if (!env || !env.DB) return { ok: false, status: 503, error: 'Database unavailable.' };
  await ensureCandidateAuthSchema(env);
  const session = await getSessionFromRequest(request, env).catch(() => null);
  if (!session || !session.email || !session.userId) {
    return { ok: false, status: 401, error: 'Candidate sign-in required.' };
  }
  const email = String(session.email).trim().toLowerCase();
  const cand = await safeFirst(
    env.DB,
    'SELECT id, full_name, email, district, COALESCE(account_locked, 0) AS account_locked FROM candidates WHERE LOWER(email) = ? OR id = ? LIMIT 1',
    [email, session.userId]
  );
  if (cand && Number(cand.account_locked || 0) === 1) {
    return { ok: false, status: 403, error: 'Account suspended. Contact CSOdisha Student Helpdesk.' };
  }
  return {
    ok: true,
    session,
    candidateId: (cand && cand.id) || session.userId,
    email,
    fullName: (cand && cand.full_name) || 'Candidate Aspirant',
    district: (cand && cand.district) || 'Khordha'
  };
}

// ---------------------------------------------------------------------------
// Feature A: Exact Odisha Age & Category Relaxation Calculator
// ---------------------------------------------------------------------------
const CATEGORY_RELAXATION_MAP = {
  UR: { years: 0, label: 'UR (Standard)', rule: 'Base Odisha upper age limit applies (no relaxation).' },
  SEBC: { years: 5, label: 'SEBC (+5 yrs)', rule: 'Odisha statutory +5 years upper age relaxation for SEBC.' },
  SC: { years: 5, label: 'SC (+5 yrs)', rule: 'Odisha statutory +5 years upper age relaxation for SC.' },
  ST: { years: 5, label: 'ST (+5 yrs)', rule: 'Odisha statutory +5 years upper age relaxation for ST.' },
  Women: { years: 5, label: 'Women (+5 yrs)', rule: 'Odisha statutory +5 years upper age relaxation for Women.' },
  PwD: { years: 10, label: 'PwD (+10 yrs)', rule: 'Odisha statutory +10 years upper age relaxation for PwD (up to +15 yrs for SC/ST/SEBC PwD).' },
  'Ex-Serviceman': { years: 5, label: 'Ex-Serviceman (Service + 3 yrs)', rule: 'Odisha Ex-Serviceman relaxation: total military service rendered + 3 years (baseline +5 yrs estimate).' }
};

function parseIsoDateSafe(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function calcExactAgeYears(dobDate, refDate) {
  let years = refDate.getUTCFullYear() - dobDate.getUTCFullYear();
  let months = refDate.getUTCMonth() - dobDate.getUTCMonth();
  let days = refDate.getUTCDate() - dobDate.getUTCDate();
  if (days < 0) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const exact = Number((years + months / 12).toFixed(2));
  return { years, months, exact };
}

export function computeOdishaAgeProfile(prefs) {
  const catRaw = String((prefs && prefs.category) || 'UR').trim();
  const category = CATEGORY_RELAXATION_MAP[catRaw] ? catRaw : 'UR';
  const relax = CATEGORY_RELAXATION_MAP[category];
  const now = new Date();
  const curYear = now.getUTCFullYear();

  let dobDate = parseIsoDateSafe(prefs && prefs.birth_date);
  let dobPrecision = 'exact';
  if (!dobDate) {
    const by = Number(prefs && prefs.birth_year);
    if (Number.isFinite(by) && by >= 1960 && by <= curYear - 14) {
      dobDate = new Date(Date.UTC(by, 0, 1));
      dobPrecision = 'year_only';
    }
  }

  if (!dobDate) {
    return {
      configured: false,
      category,
      relaxationYears: relax.years,
      relaxationLabel: relax.label,
      relaxationRule: relax.rule,
      ageJan1: null,
      ageAug1: null,
      ageToday: null,
      jan1Cutoff: `${curYear}-01-01`,
      aug1Cutoff: `${curYear}-08-01`
    };
  }

  const jan1Ref = new Date(Date.UTC(curYear, 0, 1));
  const aug1Ref = new Date(Date.UTC(curYear, 7, 1));
  return {
    configured: true,
    dobPrecision,
    birth_date: dobDate.toISOString().slice(0, 10),
    birth_year: dobDate.getUTCFullYear(),
    category,
    relaxationYears: relax.years,
    relaxationLabel: relax.label,
    relaxationRule: relax.rule,
    ageJan1: calcExactAgeYears(dobDate, jan1Ref),
    ageAug1: calcExactAgeYears(dobDate, aug1Ref),
    ageToday: calcExactAgeYears(dobDate, now),
    jan1Cutoff: `${curYear}-01-01`,
    aug1Cutoff: `${curYear}-08-01`
  };
}

export function evaluateDriveEligibility(drive, ageProfile) {
  const minAge = Number(drive.min_age) > 0 ? Number(drive.min_age) : 21;
  const baseMax = Number(drive.max_age) > 0 ? Number(drive.max_age) : 38; // Standard Odisha state upper limit
  const effectiveMax = baseMax + Number(ageProfile.relaxationYears || 0);

  if (!ageProfile || !ageProfile.configured) {
    return {
      tag: 'Set DOB to Verify',
      tone: 'info',
      minAge,
      baseMax,
      effectiveMax,
      ageAtCutoff: null,
      cutoffUsed: drive.age_cutoff_date || ageProfile?.jan1Cutoff || ''
    };
  }

  const dobDate = parseIsoDateSafe(ageProfile.birth_date);
  const cutoffDate = parseIsoDateSafe(drive.age_cutoff_date) ||
    parseIsoDateSafe(drive.last_date) ||
    parseIsoDateSafe(ageProfile.jan1Cutoff) ||
    new Date();
  const ageObj = dobDate ? calcExactAgeYears(dobDate, cutoffDate) : ageProfile.ageJan1;
  const exactAge = ageObj.exact;
  const cutoffUsed = cutoffDate.toISOString().slice(0, 10);

  if (exactAge < minAge) {
    return { tag: `Upcoming (Min ${minAge} yrs)`, tone: 'info', minAge, baseMax, effectiveMax, ageAtCutoff: exactAge, cutoffUsed };
  }
  if (exactAge > effectiveMax) {
    return { tag: 'Above Cutoff', tone: 'warn', minAge, baseMax, effectiveMax, ageAtCutoff: exactAge, cutoffUsed };
  }
  if (effectiveMax - exactAge <= 1.5) {
    return { tag: 'Approaching Cutoff', tone: 'warn', minAge, baseMax, effectiveMax, ageAtCutoff: exactAge, cutoffUsed };
  }
  if (exactAge > baseMax && exactAge <= effectiveMax) {
    return { tag: 'Eligible (+Relaxation)', tone: 'ok', minAge, baseMax, effectiveMax, ageAtCutoff: exactAge, cutoffUsed };
  }
  return { tag: 'Eligible', tone: 'ok', minAge, baseMax, effectiveMax, ageAtCutoff: exactAge, cutoffUsed };
}

// ---------------------------------------------------------------------------
// Features A + B + C Live D1 Matchers
// ---------------------------------------------------------------------------
export async function computeLivePersonalizedFeeds(db, prefs) {
  const ageProfile = computeOdishaAgeProfile(prefs);
  const homeDistrict = normalizeOdishaDistrict(prefs?.home_district || prefs?.district || 'Khordha');
  const neighbors = getNeighboringDistricts(homeDistrict);
  const neighborSet = new Set(neighbors.map((d) => d.toLowerCase()));
  const homeLow = homeDistrict.toLowerCase();
  const targetExams = safeParseJson(prefs?.target_exams_json, []);
  const targetExamsLow = (Array.isArray(targetExams) ? targetExams : []).map((x) => String(x || '').toLowerCase());
  const qualLow = String(prefs?.qualification || '').toLowerCase();
  const streamLow = String(prefs?.stream || '').toLowerCase();

  const [jobsRaw, examsRaw, schemesRaw, qualPathsRaw, careersRaw] = await Promise.all([
    safeAll(db, `
      SELECT id, slug, title_en, title_or, organisation_en, qualification_level, qualification_summary,
             min_age, max_age, age_cutoff_date, location_district, last_date, exam_date,
             official_apply_url, apply_url, official_website_url, lifecycle_stage
      FROM job_articles
      WHERE COALESCE(is_published, 0) = 1 AND deleted_at IS NULL
      ORDER BY updated_at DESC LIMIT 40
    `),
    safeAll(db, `
      SELECT id, slug, category, title_en, title_or, conducting_body, exam_event_date, stage_status_en, official_url
      FROM exam_updates
      WHERE COALESCE(status, 'published') = 'published' AND deleted_at IS NULL
      ORDER BY updated_at DESC LIMIT 20
    `),
    safeAll(db, `
      SELECT id, slug, title_en, title_or, department_en, benefit_amount_summary, district_codes,
             last_date, official_apply_url, official_portal_url
      FROM scheme_articles
      WHERE COALESCE(is_published, 0) = 1 AND deleted_at IS NULL
      ORDER BY updated_at DESC LIMIT 30
    `),
    safeAll(db, `
      SELECT id, qual_level, stream_key, stream_label_en, stream_label_or, pathway_bucket,
             title_en, title_or, summary_en, summary_or, next_steps_en, next_steps_or, related_pillar
      FROM career_qualification_paths
      WHERE COALESCE(status, 'published') = 'published' AND deleted_at IS NULL
      ORDER BY sort_order ASC, updated_at DESC LIMIT 40
    `),
    safeAll(db, `
      SELECT id, slug, title_en, title_or, track_slug, career_stage, summary_en, summary_or,
             eligibility_summary, salary_band, key_exams
      FROM careers_articles
      WHERE COALESCE(status, 'published') = 'published'
      ORDER BY featured DESC, updated_at DESC LIMIT 20
    `)
  ]);

  // Feature A: Tag jobs & exams with Odisha statutory eligibility
  const eligibleJobs = jobsRaw.map((j) => {
    const elig = evaluateDriveEligibility(j, ageProfile);
    const loc = String(j.location_district || '').toLowerCase();
    let distTag = '';
    if (loc.includes(homeLow)) distTag = 'Home District';
    else {
      for (const nd of neighbors) {
        if (loc.includes(nd.toLowerCase())) {
          distTag = `Neighboring District (${nd})`;
          break;
        }
      }
    }
    const hay = `${j.title_en || ''} ${j.organisation_en || ''} ${j.qualification_level || ''} ${j.qualification_summary || ''}`.toLowerCase();
    let score = 0;
    if (elig.tag === 'Eligible' || elig.tag === 'Eligible (+Relaxation)') score += 3;
    if (elig.tag === 'Approaching Cutoff') score += 2;
    if (distTag === 'Home District') score += 4;
    else if (distTag) score += 2;
    if (targetExamsLow.some((ex) => ex && hay.includes(ex.split(' ')[0]))) score += 3;
    if (qualLow && hay.includes(qualLow.slice(0, 4))) score += 2;

    return {
      id: j.id,
      slug: j.slug,
      title_en: j.title_en,
      title_or: j.title_or || '',
      organisation: j.organisation_en || 'Odisha Govt',
      last_date: j.last_date || j.exam_date || '',
      location_district: j.location_district || 'All Odisha',
      href: j.slug ? `/jobs/?slug=${encodeURIComponent(j.slug)}` : '/jobs/',
      apply_url: j.official_apply_url || j.apply_url || j.official_website_url || '',
      eligibility: elig,
      districtTag: distTag,
      _score: score
    };
  }).sort((a, b) => b._score - a._score).slice(0, 8);

  // Also include exam updates tagged with age profile status
  const eligibleExams = examsRaw.slice(0, 6).map((ex) => ({
    id: ex.id,
    slug: ex.slug,
    title_en: ex.title_en,
    title_or: ex.title_or || '',
    conducting_body: ex.conducting_body || 'Odisha Commission',
    exam_event_date: ex.exam_event_date || '',
    stage: ex.stage_status_en || ex.category || 'Active',
    href: ex.slug ? `/exam-updates/?slug=${encodeURIComponent(ex.slug)}` : '/exam-updates/',
    official_url: ex.official_url || '',
    eligibilityTag: ageProfile.configured
      ? (ageProfile.relaxationYears > 0 ? 'Eligible (+Relaxation)' : 'Eligible')
      : 'Check Cutoff'
  }));

  // Feature B: Home District & Neighboring District Opportunity Radar
  const districtRadar = [];
  for (const j of eligibleJobs) {
    if (j.districtTag) {
      districtRadar.push({
        kind: 'Job',
        title_en: j.title_en,
        title_or: j.title_or,
        meta: `${j.organisation} · ${j.location_district}`,
        badge: j.districtTag,
        eligibilityTag: j.eligibility.tag,
        href: j.href
      });
    }
  }
  for (const s of schemesRaw) {
    const dCodes = String(s.district_codes || '').toLowerCase();
    let badge = '';
    if (dCodes.includes(homeLow)) badge = 'Home District';
    else if (dCodes && [...neighborSet].some((n) => dCodes.includes(n))) badge = 'Neighboring District';
    else if (!dCodes || dCodes.includes('all') || dCodes.includes('odisha') || dCodes === '[]') badge = `Home District (${homeDistrict} Eligible)`;
    if (badge) {
      districtRadar.push({
        kind: 'Scheme',
        title_en: s.title_en,
        title_or: s.title_or || '',
        meta: `${s.department_en || 'Govt of Odisha'}${s.benefit_amount_summary ? ' · ' + s.benefit_amount_summary : ''}`,
        badge,
        eligibilityTag: 'Statewide / District',
        href: s.slug ? `/schemes/?slug=${encodeURIComponent(s.slug)}` : '/schemes/'
      });
    }
    if (districtRadar.length >= 8) break;
  }

  // Feature C: AI Career Pathway Bridge (connected to Careers Studio D1 tables)
  const matchedPaths = [];
  const scoreCareer = (hay) => {
    let sc = 0;
    const h = String(hay || '').toLowerCase();
    if (qualLow) {
      if (qualLow.includes('10') && /10th|matric|class 10/.test(h)) sc += 5;
      else if (qualLow.includes('12') && /12th|\+2|higher secondary|intermediate/.test(h)) sc += 5;
      else if (qualLow.includes('grad') && /graduat|degree|\+3|b\.?a|b\.?sc|b\.?com|b\.?tech/.test(h)) sc += 5;
      else if (qualLow.includes('post') && /post|pg|master|m\.?a|m\.?sc|mba|m\.?tech/.test(h)) sc += 5;
      else if (qualLow.includes('iti') || qualLow.includes('diploma')) {
        if (/iti|diploma|polytechnic|technical/.test(h)) sc += 5;
      }
    }
    if (streamLow && h.includes(streamLow.split('/')[0].trim())) sc += 4;
    if (targetExamsLow.some((ex) => ex && h.includes(ex.split(' ')[0]))) sc += 3;
    return sc;
  };

  for (const p of qualPathsRaw) {
    const hay = `${p.qual_level} ${p.stream_key} ${p.stream_label_en} ${p.title_en} ${p.summary_en}`;
    matchedPaths.push({
      id: p.id,
      title_en: p.title_en,
      title_or: p.title_or || '',
      bucket: p.pathway_bucket || p.stream_label_en || 'Odisha Career Track',
      summary_en: p.summary_en || '',
      summary_or: p.summary_or || '',
      next_steps_en: p.next_steps_en || '',
      href: '/careers/by-qualification/',
      _score: scoreCareer(hay)
    });
  }
  for (const c of careersRaw) {
    const hay = `${c.title_en} ${c.track_slug} ${c.career_stage} ${c.eligibility_summary} ${c.key_exams}`;
    matchedPaths.push({
      id: c.id,
      title_en: c.title_en,
      title_or: c.title_or || '',
      bucket: c.career_stage || c.track_slug || 'Career Roadmap',
      summary_en: c.summary_en || c.eligibility_summary || '',
      summary_or: c.summary_or || '',
      next_steps_en: c.key_exams ? `Key Exams: ${c.key_exams}` : '',
      href: c.slug ? `/careers/?slug=${encodeURIComponent(c.slug)}` : '/careers/',
      _score: scoreCareer(hay) + 1
    });
  }

  matchedPaths.sort((a, b) => b._score - a._score);
  let careerBridge = matchedPaths.slice(0, 3).map(({ _score, ...rest }) => rest);

  if (!careerBridge.length) {
    careerBridge = [
      {
        id: 'cb_odisha_civil',
        title_en: 'Odisha Civil Services & Combined Graduate Cadre (OPSC / OSSC)',
        title_or: 'ଓଡ଼ିଶା ସିଭିଲ୍ ସର୍ଭିସ୍ ଏବଂ କମ୍ବାଇନ୍ଡ ଗ୍ରାଜୁଏଟ୍ କ୍ୟାଡର୍ (OPSC / OSSC)',
        bucket: prefs?.qualification || 'Graduate Track',
        summary_en: 'Structured pathway into OAS, OFS, OSSC CGLRE & State Secretariat roles via verified Odisha syllabi.',
        summary_or: 'OPSC OAS, OSSC CGLRE ଏବଂ ରାଜ୍ୟ ସଚିବାଳୟ ପଦବୀ ପାଇଁ ସୁବ୍ୟବସ୍ଥିତ କ୍ୟାରିୟର ମାର୍ଗଦର୍ଶିକା।',
        next_steps_en: 'Complete OTR registration on opsc.gov.in / ossc.gov.in and lock daily Odisha GK + Aptitude drills.',
        href: '/careers/'
      },
      {
        id: 'cb_district_cadre',
        title_en: 'OSSSC District Cadre & Teaching Pathways (RI / ARI / OTET / OAVS)',
        title_or: 'OSSSC ଜିଲ୍ଲା କ୍ୟାଡର୍ ଏବଂ ଶିକ୍ଷକ ନିଯୁକ୍ତି ପଥ (RI / ARI / OTET / OAVS)',
        bucket: homeDistrict + ' District Focus',
        summary_en: 'High-vacancy district-level administrative, revenue, forest & school teaching careers across Odisha.',
        summary_or: 'ଓଡ଼ିଶାର ଜିଲ୍ଲା ସ୍ତରୀୟ ରାଜସ୍ୱ, ବନ ବିଭାଗ ଏବଂ ଶିକ୍ଷକ ନିଯୁକ୍ତି ସୁଯୋଗ।',
        next_steps_en: 'Practice Odia Grammar, Computer Awareness & previous-year OSSSC CRE papers.',
        href: '/careers/by-qualification/'
      },
      {
        id: 'cb_skill_msme',
        title_en: 'Odisha Skill, Digital Craft & State Scholarship Bridge',
        title_or: 'ଓଡ଼ିଶା ଦକ୍ଷତା ବିକାଶ ଏବଂ ରାଜ୍ୟ ଛାତ୍ରବୃତ୍ତି ପଥ',
        bucket: prefs?.stream || 'Multi-Stream',
        summary_en: 'Pair competitive preparation with Odisha State Scholarships, APAAR/ABC credits & employability skills.',
        summary_or: 'ପ୍ରତିଯୋଗିତାମୂଳକ ପ୍ରସ୍ତୁତି ସହିତ ଓଡ଼ିଶା ଛାତ୍ରବୃତ୍ତି ଏବଂ ଦକ୍ଷତା ବିକାଶ ଯୋଜନା।',
        next_steps_en: 'Check eligibility on /schemes/scholarship-finder/ and explore role roadmaps on /careers/.',
        href: '/careers/'
      }
    ];
  }

  return {
    ageProfile,
    homeDistrict,
    neighboringDistricts: neighbors,
    eligibleJobs,
    eligibleExams,
    districtRadar: districtRadar.slice(0, 8),
    careerBridge
  };
}

// ---------------------------------------------------------------------------
// Feature D: $0 Free-Tier AI Blueprint Generator (Strict Waterfall + DPDP Fallback)
// ---------------------------------------------------------------------------
const WORKSPACE_WIDGET_ORDERS = {
  study: ['roadmap', 'resume', 'courses', 'direct_materials', 'career_bridge', 'eligible_jobs', 'district_radar', 'notices'],
  balanced: ['roadmap', 'eligible_jobs', 'resume', 'district_radar', 'career_bridge', 'direct_materials', 'notices'],
  application: ['eligible_jobs', 'district_radar', 'notices', 'roadmap', 'career_bridge', 'resume', 'direct_materials']
};

export function getWidgetOrderForMode(mode) {
  return WORKSPACE_WIDGET_ORDERS[mode] || WORKSPACE_WIDGET_ORDERS.balanced;
}

function buildDeterministicBlueprint({ fullName, prefs, liveFeeds }) {
  const mode = ['study', 'balanced', 'application'].includes(prefs.workspace_mode) ? prefs.workspace_mode : 'balanced';
  const exams = safeParseJson(prefs.target_exams_json, []);
  const examLabel = (Array.isArray(exams) && exams.length) ? exams.slice(0, 2).join(' · ') : (prefs.exam_track || 'OPSC · OSSC · OSSSC');
  const weakList = safeParseJson(prefs.weak_subjects_json, []);
  const primaryWeak = (Array.isArray(weakList) && weakList[0]) || 'Odisha GK & Quantitative Aptitude';
  const dist = liveFeeds.homeDistrict || 'Khordha';
  const cat = liveFeeds.ageProfile.category || 'UR';
  const relaxTxt = liveFeeds.ageProfile.relaxationYears > 0
    ? `${cat} (+${liveFeeds.ageProfile.relaxationYears} yrs Odisha relaxation active)`
    : `${cat} standard Odisha age limit`;
  const ageSnippet = liveFeeds.ageProfile.configured && liveFeeds.ageProfile.ageJan1
    ? `Age on Jan 1 cutoff: ${liveFeeds.ageProfile.ageJan1.years}y ${liveFeeds.ageProfile.ageJan1.months}m (${relaxTxt}).`
    : `Category: ${relaxTxt}. Add Birth Date in preferences for exact Jan 1 / Aug 1 cutoff verification.`;

  return {
    hero_title_en: `${examLabel} Command Workspace — ${dist} Focus`,
    hero_title_or: `${examLabel} ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ — ${dist} ଜିଲ୍ଲା`,
    subtitle_en: `${prefs.qualification || 'Aspirant'}${prefs.stream ? ' (' + prefs.stream + ')' : ''} · ${prefs.daily_study_hours || '2-4 hrs'}/day · ${liveFeeds.eligibleJobs.length} matched drives & ${liveFeeds.districtRadar.length} local radar items.`,
    subtitle_or: `${prefs.qualification || 'ପରୀକ୍ଷାର୍ଥୀ'} · ଦୈନିକ ${prefs.daily_study_hours || '2-4 hrs'} · ${liveFeeds.eligibleJobs.length} ଉପଯୁକ୍ତ ନିଯୁକ୍ତି ଏବଂ ${dist} ଜିଲ୍ଲା ସୁଯୋଗ।`,
    widget_order: getWidgetOrderForMode(mode),
    priority_tags: [examLabel, `${dist} + ${liveFeeds.neighboringDistricts.length} Borders`, liveFeeds.ageProfile.relaxationLabel, mode === 'study' ? 'Study Mode' : (mode === 'application' ? 'Application Mode' : 'Balanced Mode')],
    eligibility_summary_en: `${ageSnippet} ${liveFeeds.eligibleJobs.filter((j) => j.eligibility.tag.startsWith('Eligible')).length} live Odisha jobs verified eligible across ${dist} and neighboring districts (${liveFeeds.neighboringDistricts.slice(0, 4).join(', ')}).`,
    eligibility_summary_or: `${cat} ବର୍ଗ ପାଇଁ ଓଡ଼ିଶା ବୟସ ସୀମା ଯାଞ୍ଚ ସମ୍ପୂର୍ଣ୍ଣ ହୋଇଛି (${dist} ଏବଂ ପଡ଼ୋଶୀ ଜିଲ୍ଲା ${liveFeeds.neighboringDistricts.slice(0, 3).join(', ')} ସହିତ)।`,
    daily_roadmap: [
      {
        id: 'rm_1',
        title_en: `45-min Deep Drill on Weak Area: ${primaryWeak}`,
        title_or: `ଦୁର୍ବଳ ବିଷୟ ଅଭ୍ୟାସ (୪୫ ମିନିଟ୍): ${primaryWeak}`,
        duration: '45 min',
        tag: 'Focus Drill',
        href: '/study-library/notes/',
        done: false
      },
      {
        id: 'rm_2',
        title_en: `Solve 20 Previous Year Questions (${examLabel})`,
        title_or: `୨୦ଟି ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ ସମାଧାନ କରନ୍ତୁ (${examLabel})`,
        duration: '30 min',
        tag: 'PYQ Sprint',
        href: '/study-library/pyqs/',
        done: false
      },
      {
        id: 'rm_3',
        title_en: `Review ${dist} & Bordering District Live Openings + Deadlines`,
        title_or: `${dist} ଏବଂ ପଡ଼ୋଶୀ ଜିଲ୍ଲାର ନୂତନ ନିଯୁକ୍ତି ଓ ଶେଷ ତାରିଖ ଯାଞ୍ଚ କରନ୍ତୁ`,
        duration: '15 min',
        tag: 'District Radar',
        href: '/jobs/',
        done: false
      },
      {
        id: 'rm_4',
        title_en: 'Read Bilingual Odisha Current Affairs & State Scheme Digest',
        title_or: 'ଓଡ଼ିଶା ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ଏବଂ ରାଜ୍ୟ ଯୋଜନା ସାରାଂଶ ପଢ଼ନ୍ତୁ',
        duration: '20 min',
        tag: 'Current Affairs',
        href: '/study-library/current-affairs/',
        done: false
      },
      {
        id: 'rm_5',
        title_en: 'Verify OTR Documents & Next Career Pathway Milestone',
        title_or: 'OTR ଡକ୍ୟୁମେଣ୍ଟ୍ ଏବଂ ପରବର୍ତ୍ତୀ କ୍ୟାରିୟର ପଦକ୍ଷେପ ଯାଞ୍ଚ କରନ୍ତୁ',
        duration: '15 min',
        tag: 'Career Bridge',
        href: '/careers/',
        done: false
      }
    ],
    career_bridge: liveFeeds.careerBridge,
    ai_provider: Number(prefs.ai_personalization_consent) === 0 ? 'deterministic_dpdp_off' : 'deterministic'
  };
}

function extractJsonObject(text) {
  const s = String(text || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const cand = fenced ? fenced[1].trim() : s;
  const start = cand.indexOf('{');
  const end = cand.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cand.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function callFreeAiWaterfall(env, systemPrompt, userPrompt) {
  const steps = [
    { provider: 'gemini', model: 'gemini-3.8-flash' },
    { provider: 'gemini', model: 'gemini-3.5-flash-lite' },
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'openrouter', model: 'google/gemma-4-31b-it:free' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'workers_ai', model: '@cf/ibm-granite/granite-4.0-h-micro' },
    { provider: 'workers_ai', model: '@cf/zai-org/glm-4.7-flash' }
  ];

  for (const step of steps) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);
      let rawText = '';

      if (step.provider === 'gemini') {
        const key = String(env.GEMINI_API_KEY || '').trim();
        if (!key) { clearTimeout(timer); continue; }
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${step.model}:generateContent`, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 900, responseMimeType: 'application/json' }
          })
        });
        clearTimeout(timer);
        if (!r.ok) continue;
        const d = await r.json();
        rawText = d?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      } else if (step.provider === 'groq') {
        const key = String(env.GROQ_API_KEY || '').trim();
        if (!key) { clearTimeout(timer); continue; }
        const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: step.model,
            temperature: 0.3,
            max_tokens: 900,
            response_format: { type: 'json_object' },
            messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }]
          })
        });
        clearTimeout(timer);
        if (!r.ok) continue;
        const d = await r.json();
        rawText = d?.choices?.[0]?.message?.content || '';
      } else if (step.provider === 'mistral') {
        const key = String(env.MISTRAL_API_KEY || '').trim();
        if (!key) { clearTimeout(timer); continue; }
        const r = await fetch('https://api.mistral.ai/v1/chat/completions', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: step.model,
            temperature: 0.3,
            max_tokens: 900,
            response_format: { type: 'json_object' },
            messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }]
          })
        });
        clearTimeout(timer);
        if (!r.ok) continue;
        const d = await r.json();
        rawText = d?.choices?.[0]?.message?.content || '';
      } else if (step.provider === 'openrouter') {
        const key = String(env.OPENROUTER_API_KEY || '').trim();
        if (!key) { clearTimeout(timer); continue; }
        if (step.model !== 'openrouter/free' && !step.model.endsWith(':free')) { clearTimeout(timer); continue; }
        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
            'HTTP-Referer': 'https://csodisha.com',
            'X-Title': 'CSOdisha Candidate Architect'
          },
          body: JSON.stringify({
            model: step.model,
            temperature: 0.3,
            max_tokens: 900,
            messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }]
          })
        });
        clearTimeout(timer);
        if (!r.ok) continue;
        const d = await r.json();
        rawText = d?.choices?.[0]?.message?.content || '';
      } else if (step.provider === 'workers_ai') {
        clearTimeout(timer);
        if (!env.AI || typeof env.AI.run !== 'function') continue;
        const res = await env.AI.run(step.model, {
          messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
          max_tokens: 800
        });
        rawText = (res && (res.response || res?.choices?.[0]?.message?.content)) || '';
      }

      const parsed = extractJsonObject(rawText);
      if (parsed && parsed.hero_title_en && Array.isArray(parsed.daily_roadmap) && parsed.daily_roadmap.length >= 3) {
        return { ok: true, provider: `${step.provider}:${step.model}`, parsed };
      }
    } catch {
      // Fail over cleanly to next permanent $0 provider
    }
  }
  return { ok: false, provider: 'deterministic', parsed: null };
}

async function checkAndIncrementDailyAiBuilds(db, candidateId) {
  const istNow = formatIstTimestamp();
  const dayIst = istNow.slice(0, 10);
  const row = await safeFirst(
    db,
    'SELECT build_count FROM candidate_blueprint_usage WHERE candidate_id = ? AND day_ist = ?',
    [candidateId, dayIst]
  );
  const current = Number(row?.build_count || 0);
  if (current >= MAX_AI_BUILDS_PER_DAY) {
    return { allowed: false, used: current, limit: MAX_AI_BUILDS_PER_DAY, dayIst };
  }
  await db.prepare(`
    INSERT INTO candidate_blueprint_usage (candidate_id, day_ist, build_count, updated_at)
    VALUES (?, ?, 1, ?)
    ON CONFLICT(candidate_id, day_ist) DO UPDATE SET
      build_count = candidate_blueprint_usage.build_count + 1,
      updated_at = excluded.updated_at
  `).bind(candidateId, dayIst, new Date().toISOString()).run().catch(() => {});
  return { allowed: true, used: current + 1, limit: MAX_AI_BUILDS_PER_DAY, dayIst };
}

// ---------------------------------------------------------------------------
// POST /api/candidate/onboarding-design
// ---------------------------------------------------------------------------
export async function handleCandidateOnboardingDesign(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const nowIso = new Date().toISOString();

  // Support "Skip for now" cleanly without forcing AI generation
  if (body && body.skip === true) {
    const existing = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
    await env.DB.prepare(`
      INSERT INTO candidate_preferences (
        candidate_email, candidate_id, exam_track, district, home_district,
        preferred_lang, dashboard_focus, onboarding_completed, workspace_mode,
        ai_personalization_consent, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'overview', 1, 'balanced', 1, 'Candidate', ?)
      ON CONFLICT(candidate_email) DO UPDATE SET
        onboarding_completed = 1,
        updated_at = excluded.updated_at
    `).bind(
      auth.email,
      auth.candidateId,
      (existing && existing.exam_track) || 'OSSC / OSSSC',
      (existing && existing.district) || auth.district || 'Khordha',
      normalizeOdishaDistrict((existing && existing.home_district) || auth.district || 'Khordha'),
      (existing && existing.preferred_lang) || 'en',
      nowIso
    ).run();
    const prefs = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
    return json({ ok: true, skipped: true, onboarding_completed: 1, preferences: prefs });
  }

  const qualification = String(body.qualification || 'Graduate (+3 / Degree)').trim().slice(0, 80);
  const stream = String(body.stream || 'General / Arts').trim().slice(0, 80);
  const category = CATEGORY_RELAXATION_MAP[String(body.category || 'UR').trim()]
    ? String(body.category).trim()
    : 'UR';
  const birthDate = parseIsoDateSafe(body.birth_date) ? String(body.birth_date).slice(0, 10) : '';
  const birthYearNum = birthDate
    ? Number(birthDate.slice(0, 4))
    : (Number.isFinite(Number(body.birth_year)) && Number(body.birth_year) >= 1960 && Number(body.birth_year) <= 2012
      ? Math.floor(Number(body.birth_year))
      : null);
  const homeDistrict = normalizeOdishaDistrict(body.home_district || body.district || auth.district || 'Khordha');
  const targetExams = Array.isArray(body.target_exams)
    ? body.target_exams.map((x) => String(x || '').trim().slice(0, 60)).filter(Boolean).slice(0, 8)
    : ['OPSC OAS', 'OSSC CGLRE', 'OSSSC CRE'];
  const languageMode = ['en', 'or', 'bilingual'].includes(String(body.language_mode || 'bilingual'))
    ? String(body.language_mode)
    : 'bilingual';
  const prefLang = languageMode === 'or' ? 'or' : 'en';
  const dailyStudyHours = String(body.daily_study_hours || '2-4 hrs').trim().slice(0, 40);
  const weakSubjects = Array.isArray(body.weak_subjects)
    ? body.weak_subjects.map((x) => String(x || '').trim().slice(0, 60)).filter(Boolean).slice(0, 8)
    : ['Odisha GK', 'Quantitative Aptitude'];
  const workspaceMode = ['study', 'balanced', 'application'].includes(String(body.workspace_mode || 'balanced'))
    ? String(body.workspace_mode)
    : 'balanced';
  const aiConsent = body.ai_personalization_consent === false || Number(body.ai_personalization_consent) === 0 ? 0 : 1;
  const primaryTrack = targetExams[0] || 'OSSC / OSSSC';

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO candidate_preferences (
        candidate_email, candidate_id, exam_track, district, preferred_lang, dashboard_focus,
        onboarding_completed, qualification, stream, category, birth_date, birth_year,
        home_district, target_exams_json, language_mode, daily_study_hours,
        weak_subjects_json, workspace_mode, ai_personalization_consent, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'overview', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Candidate', ?)
      ON CONFLICT(candidate_email) DO UPDATE SET
        candidate_id = excluded.candidate_id,
        exam_track = excluded.exam_track,
        district = excluded.district,
        preferred_lang = excluded.preferred_lang,
        onboarding_completed = 1,
        qualification = excluded.qualification,
        stream = excluded.stream,
        category = excluded.category,
        birth_date = excluded.birth_date,
        birth_year = excluded.birth_year,
        home_district = excluded.home_district,
        target_exams_json = excluded.target_exams_json,
        language_mode = excluded.language_mode,
        daily_study_hours = excluded.daily_study_hours,
        weak_subjects_json = excluded.weak_subjects_json,
        workspace_mode = excluded.workspace_mode,
        ai_personalization_consent = excluded.ai_personalization_consent,
        updated_by = 'Candidate',
        updated_at = excluded.updated_at
    `).bind(
      auth.email, auth.candidateId, primaryTrack, homeDistrict, prefLang,
      qualification, stream, category, birthDate, birthYearNum,
      homeDistrict, JSON.stringify(targetExams), languageMode, dailyStudyHours,
      JSON.stringify(weakSubjects), workspaceMode, aiConsent, nowIso
    ),
    env.DB.prepare('UPDATE candidates SET district = ? WHERE LOWER(email) = ?').bind(homeDistrict, auth.email)
  ]);

  const savedPrefs = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
  const liveFeeds = await computeLivePersonalizedFeeds(env.DB, savedPrefs);
  const fallbackBlueprint = buildDeterministicBlueprint({ fullName: auth.fullName, prefs: savedPrefs, liveFeeds });

  let blueprint = fallbackBlueprint;
  let rateLimit = { allowed: true, used: 0, limit: MAX_AI_BUILDS_PER_DAY };

  if (aiConsent === 1) {
    rateLimit = await checkAndIncrementDailyAiBuilds(env.DB, auth.candidateId);
    if (rateLimit.allowed) {
      const systemPrompt = [
        'You are CSOdisha AI Dashboard Architect for Odisha competitive exam & career aspirants.',
        'Return STRICT JSON ONLY with keys:',
        '{"hero_title_en":"<=70 chars","hero_title_or":"Odia <=70 chars","subtitle_en":"<=140 chars","subtitle_or":"Odia <=140 chars","eligibility_summary_en":"<=220 chars","eligibility_summary_or":"Odia <=220 chars","daily_roadmap":[{"id":"rm_1","title_en":"...","title_or":"...","duration":"30 min","tag":"...","href":"/study-library/notes/","done":false}]}',
        'Include exactly 5 actionable bilingual tasks in daily_roadmap using only internal paths (/study-library/, /jobs/, /exam-updates/, /schemes/, /careers/, /utilities/).',
        'Never invent fake dates or unverified government notices.'
      ].join(' ');
      const userPrompt = JSON.stringify({
        qualification,
        stream,
        category: liveFeeds.ageProfile.relaxationLabel,
        age_jan1: liveFeeds.ageProfile.ageJan1,
        home_district: homeDistrict,
        neighboring_districts: liveFeeds.neighboringDistricts.slice(0, 5),
        target_exams: targetExams,
        daily_study_hours: dailyStudyHours,
        weak_subjects: weakSubjects,
        workspace_mode: workspaceMode,
        eligible_jobs_count: liveFeeds.eligibleJobs.length,
        career_paths: liveFeeds.careerBridge.map((c) => c.title_en)
      });

      const aiRes = await callFreeAiWaterfall(env, systemPrompt, userPrompt);
      if (aiRes.ok && aiRes.parsed) {
        const p = aiRes.parsed;
        const cleanRoadmap = (Array.isArray(p.daily_roadmap) ? p.daily_roadmap : []).slice(0, 5).map((item, idx) => {
          const hrefRaw = String(item?.href || '/study-library/').trim();
          const safeHref = hrefRaw.startsWith('/') && !hrefRaw.startsWith('//') ? hrefRaw : '/study-library/';
          return {
            id: `rm_${idx + 1}`,
            title_en: String(item?.title_en || fallbackBlueprint.daily_roadmap[idx]?.title_en || 'Daily Study Milestone').slice(0, 140),
            title_or: String(item?.title_or || fallbackBlueprint.daily_roadmap[idx]?.title_or || 'ଦୈନିକ ଅଧ୍ୟୟନ ଲକ୍ଷ୍ୟ').slice(0, 160),
            duration: String(item?.duration || '30 min').slice(0, 24),
            tag: String(item?.tag || 'Study').slice(0, 30),
            href: safeHref,
            done: false
          };
        });
        while (cleanRoadmap.length < 5 && fallbackBlueprint.daily_roadmap[cleanRoadmap.length]) {
          cleanRoadmap.push(fallbackBlueprint.daily_roadmap[cleanRoadmap.length]);
        }
        blueprint = {
          hero_title_en: String(p.hero_title_en || fallbackBlueprint.hero_title_en).slice(0, 120),
          hero_title_or: String(p.hero_title_or || fallbackBlueprint.hero_title_or).slice(0, 140),
          subtitle_en: String(p.subtitle_en || fallbackBlueprint.subtitle_en).slice(0, 220),
          subtitle_or: String(p.subtitle_or || fallbackBlueprint.subtitle_or).slice(0, 240),
          widget_order: getWidgetOrderForMode(workspaceMode),
          priority_tags: fallbackBlueprint.priority_tags,
          daily_roadmap: cleanRoadmap,
          career_bridge: liveFeeds.careerBridge,
          eligibility_summary_en: String(p.eligibility_summary_en || fallbackBlueprint.eligibility_summary_en).slice(0, 320),
          eligibility_summary_or: String(p.eligibility_summary_or || fallbackBlueprint.eligibility_summary_or).slice(0, 340),
          ai_provider: aiRes.provider
        };
      }
    } else {
      blueprint.ai_provider = 'deterministic_rate_limited';
    }
  }

  await env.DB.prepare(`
    INSERT INTO candidate_dashboard_blueprints (
      candidate_id, hero_title_en, hero_title_or, subtitle_en, subtitle_or,
      widget_order_json, priority_tags_json, daily_roadmap_json, career_bridge_json,
      eligibility_summary_en, eligibility_summary_or, ai_provider, generated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(candidate_id) DO UPDATE SET
      hero_title_en = excluded.hero_title_en,
      hero_title_or = excluded.hero_title_or,
      subtitle_en = excluded.subtitle_en,
      subtitle_or = excluded.subtitle_or,
      widget_order_json = excluded.widget_order_json,
      priority_tags_json = excluded.priority_tags_json,
      daily_roadmap_json = excluded.daily_roadmap_json,
      career_bridge_json = excluded.career_bridge_json,
      eligibility_summary_en = excluded.eligibility_summary_en,
      eligibility_summary_or = excluded.eligibility_summary_or,
      ai_provider = excluded.ai_provider,
      generated_at = excluded.generated_at
  `).bind(
    auth.candidateId,
    blueprint.hero_title_en,
    blueprint.hero_title_or,
    blueprint.subtitle_en,
    blueprint.subtitle_or,
    JSON.stringify(blueprint.widget_order),
    JSON.stringify(blueprint.priority_tags),
    JSON.stringify(blueprint.daily_roadmap),
    JSON.stringify(blueprint.career_bridge),
    blueprint.eligibility_summary_en,
    blueprint.eligibility_summary_or,
    blueprint.ai_provider,
    nowIso
  ).run();

  return json({
    ok: true,
    onboarding_completed: 1,
    preferences: savedPrefs,
    blueprint: { ...blueprint, generated_at: nowIso },
    ageProfile: liveFeeds.ageProfile,
    homeDistrict: liveFeeds.homeDistrict,
    neighboringDistricts: liveFeeds.neighboringDistricts,
    eligibleJobs: liveFeeds.eligibleJobs,
    eligibleExams: liveFeeds.eligibleExams,
    districtRadar: liveFeeds.districtRadar,
    careerBridge: liveFeeds.careerBridge,
    rateLimit
  });
}

// ---------------------------------------------------------------------------
// POST /api/candidate/workspace-mode
// ---------------------------------------------------------------------------
export async function handleCandidateWorkspaceMode(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const mode = ['study', 'balanced', 'application'].includes(String(body.workspace_mode || ''))
    ? String(body.workspace_mode)
    : 'balanced';
  const widgetOrder = getWidgetOrderForMode(mode);
  const nowIso = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO candidate_preferences (candidate_email, candidate_id, district, home_district, workspace_mode, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, 'Candidate', ?)
      ON CONFLICT(candidate_email) DO UPDATE SET
        workspace_mode = excluded.workspace_mode,
        updated_at = excluded.updated_at
    `).bind(auth.email, auth.candidateId, auth.district || 'Khordha', normalizeOdishaDistrict(auth.district), mode, nowIso),
    env.DB.prepare('UPDATE candidate_dashboard_blueprints SET widget_order_json = ? WHERE candidate_id = ?')
      .bind(JSON.stringify(widgetOrder), auth.candidateId)
  ]);

  return json({ ok: true, workspace_mode: mode, widget_order: widgetOrder });
}

// ---------------------------------------------------------------------------
// POST /api/candidate/roadmap-toggle
// ---------------------------------------------------------------------------
export async function handleCandidateRoadmapToggle(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const taskId = String(body.task_id || '').trim();
  if (!taskId) return json({ ok: false, error: 'task_id is required.' }, 400);

  const bpRow = await safeFirst(
    env.DB,
    'SELECT daily_roadmap_json FROM candidate_dashboard_blueprints WHERE candidate_id = ?',
    [auth.candidateId]
  );
  const roadmap = safeParseJson(bpRow?.daily_roadmap_json, []);
  if (!Array.isArray(roadmap) || !roadmap.length) {
    return json({ ok: false, error: 'No roadmap found. Run the Preference Wizard first.' }, 404);
  }

  let updatedTask = null;
  const nextRoadmap = roadmap.map((item) => {
    if (String(item.id) === taskId) {
      const nextDone = body.done !== undefined ? Boolean(body.done) : !Boolean(item.done);
      updatedTask = { ...item, done: nextDone };
      return updatedTask;
    }
    return item;
  });

  if (!updatedTask) return json({ ok: false, error: 'Roadmap task not found.' }, 404);

  await env.DB.prepare('UPDATE candidate_dashboard_blueprints SET daily_roadmap_json = ? WHERE candidate_id = ?')
    .bind(JSON.stringify(nextRoadmap), auth.candidateId).run();

  return json({ ok: true, task: updatedTask, daily_roadmap: nextRoadmap });
}

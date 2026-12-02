/**
 * Candidate Post-Auth Preference Wizard, AI Dashboard Architect & Twin-Engine APIs (v562)
 * Routes (authenticated candidate session required — HTTP 401 JSON unauthenticated):
 *   POST /api/candidate/onboarding-design   (4-Step Wizard submit -> Age/District/Career + Hash-Cached $0 AI Blueprint)
 *   POST /api/candidate/workspace-mode      (1-click Study | Balanced | Application | Career Discovery + Lang/Strict toggle)
 *   POST /api/candidate/roadmap-toggle      (Persist daily roadmap task completion in D1)
 *   POST /api/candidate/presets             (Save / Switch / Delete up to 3 Persona Presets)
 *   POST /api/candidate/doc-toggle          (Persist Odisha Document Readiness Checklist items + offline batch sync)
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

export const MAX_AI_BUILDS_PER_DAY = 10;
export const MAX_PRESETS_PER_CANDIDATE = 3;
export const SGI_BADGE = 'AI-Assisted Study Guidance · Verify with Official .gov.in Notice';

export const INDIA_STATES_UTS = [
  'Odisha',
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

export const DEFAULT_DOC_CHECKLIST = [
  { doc_key: 'otr_profile', label_en: 'OPSC / OSSC / OSSSC OTR Profile Verified', label_or: 'OPSC / OSSC / OSSSC OTR ପ୍ରୋଫାଇଲ୍ ଯାଞ୍ଚ' },
  { doc_key: 'photo_sig', label_en: 'Passport Photo & Signature Scan (20–50 KB JPG)', label_or: 'ପାସପୋର୍ଟ ଫଟୋ ଓ ଦସ୍ତଖତ ସ୍କାନ୍ (20–50 KB)' },
  { doc_key: 'aadhaar_mobile', label_en: 'Aadhaar Linked with Active Mobile & Email', label_or: 'ଆଧାର ସହିତ ମୋବାଇଲ୍ ନମ୍ବର ଓ ଇମେଲ୍ ଲିଙ୍କ୍' },
  { doc_key: 'edu_certificates', label_en: '10th / +2 / Graduation Marksheets & Certificates', label_or: '୧୦ମ / +୨ / ସ୍ନାତକ ମାର୍କସିଟ୍ ଓ ସାର୍ଟିଫିକେଟ୍' },
  { doc_key: 'resident_cert', label_en: 'Odisha Resident / Domicile Certificate (e-District)', label_or: 'ଓଡ଼ିଶା ସ୍ଥାୟୀ ବାସିନ୍ଦା ପ୍ରମାଣପତ୍ର (e-District)' },
  { doc_key: 'caste_category_cert', label_en: 'Valid Category Certificate (SEBC / OBC / SC / ST / EWS / PwBD)', label_or: 'ବୈଧ ଜାତି / SEBC / EWS / PwBD ପ୍ରମାଣପତ୍ର' },
  { doc_key: 'odia_pass_proof', label_en: 'Odia Language Pass Proof (Class 7 / 10 Standard)', label_or: 'ଓଡ଼ିଆ ଭାଷା ଉତ୍ତୀର୍ଣ୍ଣ ପ୍ରମାଣପତ୍ର (୭ମ / ୧୦ମ)' },
  { doc_key: 'bank_dbt_npci', label_en: 'NPCI / Aadhaar-Seeded Bank Account (Scholarships & DBT)', label_or: 'NPCI / ଆଧାର ଲିଙ୍କ୍ ବ୍ୟାଙ୍କ ଆକାଉଣ୍ଟ (ଛାତ୍ରବୃତ୍ତି)' }
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE_JSON });
}

export function safeParseJson(raw, fallback) {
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

export async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input || ''));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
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

export function normalizeStateUt(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'Odisha';
  const low = s.toLowerCase();
  const hit = INDIA_STATES_UTS.find((st) => st.toLowerCase() === low);
  return hit || 'Odisha';
}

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

export function normalizeDistrictForState(raw, stateUt) {
  const st = normalizeStateUt(stateUt);
  if (st === 'Odisha') return normalizeOdishaDistrict(raw);
  const clean = String(raw || '').replace(/[<>]/g, '').trim().slice(0, 80);
  return clean || st;
}

export function getNeighboringDistricts(district, stateUt = 'Odisha') {
  if (normalizeStateUt(stateUt) !== 'Odisha') return [];
  const canon = normalizeOdishaDistrict(district);
  return ODISHA_DISTRICT_ADJACENCY[canon] || [];
}

// ---------------------------------------------------------------------------
// Idempotent D1 Schema Extension (Zero Data Loss — v561 + v562)
// ---------------------------------------------------------------------------
let _v562SchemaReady = null;

export async function ensureOnboardingArchitectSchema(db) {
  if (!db) return;
  if (!_v562SchemaReady) {
    _v562SchemaReady = (async () => {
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
        ['updated_at', "TEXT DEFAULT ''"],
        // v562 columns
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
        ['preference_hash', "TEXT DEFAULT ''"],
        // v564 columns
        ['odia_proof', 'INTEGER DEFAULT 1'],
        ['main_domain', "TEXT DEFAULT ''"],
        ['sub_domain', "TEXT DEFAULT ''"],
        ['exact_track', "TEXT DEFAULT ''"],
        ['custom_track_slug', "TEXT DEFAULT ''"]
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
          track_assignments_json TEXT DEFAULT '[]',
          ai_provider TEXT DEFAULT 'deterministic',
          generated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_blueprint_usage (
          candidate_id TEXT NOT NULL,
          day_ist TEXT NOT NULL,
          build_count INTEGER DEFAULT 0,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (candidate_id, day_ist)
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_preference_presets (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          preset_name TEXT NOT NULL,
          preferences_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_cand_presets_cid ON candidate_preference_presets(candidate_id, updated_at DESC)`),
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
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_cand_quiz_cid ON candidate_quiz_attempts(candidate_id, created_at DESC)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS candidate_ai_notice_cache (
          cache_key TEXT PRIMARY KEY,
          item_type TEXT NOT NULL,
          item_id TEXT DEFAULT '',
          qualification TEXT DEFAULT '',
          language_mode TEXT DEFAULT 'bilingual',
          decoded_json TEXT NOT NULL,
          ai_provider TEXT DEFAULT 'deterministic',
          created_at TEXT NOT NULL
        )`)
      ]);

      // v563: Idempotent PRAGMA table_info + ALTER TABLE on candidate_dashboard_blueprints for track_assignments_json
      const bpInfo = await db.prepare('PRAGMA table_info(candidate_dashboard_blueprints)').all().catch(() => ({ results: [] }));
      const bpCols = new Set((bpInfo?.results || []).map((r) => String(r.name || '').trim()));
      if (!bpCols.has('track_assignments_json')) {
        await db.prepare("ALTER TABLE candidate_dashboard_blueprints ADD COLUMN track_assignments_json TEXT DEFAULT '[]'").run().catch(() => {});
      }
    })().catch((err) => {
      _v562SchemaReady = null;
      throw err;
    });
  }
  await _v562SchemaReady;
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
// Feature A: Exact Odisha & Central Age, Category Relaxation & Fee-Waiver Hints
// ---------------------------------------------------------------------------
export const CATEGORY_RELAXATION_MAP = {
  UR: { years: 0, label: 'UR (Standard)', rule: 'Base upper age limit applies (no relaxation).', feeWaiverHint: 'Standard exam fee applies (OSSC/OSSSC mostly ₹0 exam fee for Odisha residents).' },
  SEBC: { years: 5, label: 'SEBC (+5 yrs)', rule: 'Odisha statutory +5 years upper age relaxation for SEBC.', feeWaiverHint: 'Verify Odisha SEBC category certificate & fee rules on official .gov.in notice.' },
  OBC: { years: 3, label: 'OBC (+3 yrs Central)', rule: 'Central OBC-NCL +3 years upper age relaxation (+5 yrs in Odisha SEBC drives).', feeWaiverHint: 'Check Central OBC-NCL certificate validity for SSC/RRB/UPSC drives.' },
  SC: { years: 5, label: 'SC (+5 yrs)', rule: 'Statutory +5 years upper age relaxation for SC.', feeWaiverHint: 'Fee exemption typically available across OPSC, SSC, RRB & UPSC drives.' },
  ST: { years: 5, label: 'ST (+5 yrs)', rule: 'Statutory +5 years upper age relaxation for ST.', feeWaiverHint: 'Fee exemption typically available across OPSC, SSC, RRB & UPSC drives.' },
  EWS: { years: 0, label: 'EWS (10% Quota)', rule: '10% Economically Weaker Section quota (standard upper age limit).', feeWaiverHint: 'Keep current FY Income & Asset Certificate ready for Central/State EWS drives.' },
  PwBD: { years: 10, label: 'PwBD (+10 yrs)', rule: 'Statutory +10 years upper age relaxation for PwBD (up to +15 yrs for SC/ST/SEBC PwBD).', feeWaiverHint: 'Exam fee exemption & scribe facility available on verified UDID/disability certificate.' },
  PwD: { years: 10, label: 'PwBD (+10 yrs)', rule: 'Statutory +10 years upper age relaxation for PwBD (up to +15 yrs for SC/ST/SEBC PwBD).', feeWaiverHint: 'Exam fee exemption & scribe facility available on verified UDID/disability certificate.' },
  Women: { years: 5, label: 'Women (+5 yrs)', rule: 'Odisha statutory +5 years upper age relaxation & 33% reservation for Women.', feeWaiverHint: 'Fee exemption often applies in SSC, UPSC & select Odisha state drives.' },
  'Ex-Serviceman': { years: 5, label: 'Ex-Serviceman (Service + 3 yrs)', rule: 'Ex-Serviceman relaxation: military service rendered + 3 years (baseline +5 yrs estimate).', feeWaiverHint: 'Fee exemption typically applies with valid Discharge Book / NOC.' }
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

export function normalizeAgeYears(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 14 || n > 65) return null;
  return Math.floor(n);
}

export function computeOdishaAgeProfile(prefs) {
  const catRaw = String((prefs && prefs.category) || 'UR').trim();
  const category = CATEGORY_RELAXATION_MAP[catRaw] ? catRaw : 'UR';
  const relax = CATEGORY_RELAXATION_MAP[category];
  const now = new Date();
  const curYear = now.getUTCFullYear();

  const numericAge = normalizeAgeYears(prefs && prefs.age_years);
  if (numericAge !== null) {
    return {
      configured: true,
      dobPrecision: 'numeric_age',
      ageYears: numericAge,
      isMinor: numericAge < 18,
      birth_date: '',
      birth_year: curYear - numericAge,
      category,
      relaxationYears: relax.years,
      relaxationLabel: relax.label,
      relaxationRule: relax.rule,
      feeWaiverHint: relax.feeWaiverHint,
      ageJan1: { years: numericAge, months: 0, exact: numericAge },
      ageAug1: { years: numericAge, months: 0, exact: numericAge },
      ageToday: { years: numericAge, months: 0, exact: numericAge },
      jan1Cutoff: `${curYear}-01-01`,
      aug1Cutoff: `${curYear}-08-01`
    };
  }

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
      ageYears: null,
      isMinor: false,
      category,
      relaxationYears: relax.years,
      relaxationLabel: relax.label,
      relaxationRule: relax.rule,
      feeWaiverHint: relax.feeWaiverHint,
      ageJan1: null,
      ageAug1: null,
      ageToday: null,
      jan1Cutoff: `${curYear}-01-01`,
      aug1Cutoff: `${curYear}-08-01`
    };
  }

  const jan1Ref = new Date(Date.UTC(curYear, 0, 1));
  const aug1Ref = new Date(Date.UTC(curYear, 7, 1));
  const ageToday = calcExactAgeYears(dobDate, now);
  return {
    configured: true,
    dobPrecision,
    ageYears: ageToday.years,
    isMinor: ageToday.years < 18,
    birth_date: dobDate.toISOString().slice(0, 10),
    birth_year: dobDate.getUTCFullYear(),
    category,
    relaxationYears: relax.years,
    relaxationLabel: relax.label,
    relaxationRule: relax.rule,
    feeWaiverHint: relax.feeWaiverHint,
    ageJan1: calcExactAgeYears(dobDate, jan1Ref),
    ageAug1: calcExactAgeYears(dobDate, aug1Ref),
    ageToday,
    jan1Cutoff: `${curYear}-01-01`,
    aug1Cutoff: `${curYear}-08-01`
  };
}

export function evaluateDriveEligibility(drive, ageProfile) {
  const minAge = Number(drive.min_age) > 0 ? Number(drive.min_age) : 21;
  const baseMax = Number(drive.max_age) > 0 ? Number(drive.max_age) : 38;
  const effectiveMax = baseMax + Number(ageProfile?.relaxationYears || 0);

  if (!ageProfile || !ageProfile.configured) {
    return {
      tag: 'Set Age to Verify',
      tone: 'info',
      minAge,
      baseMax,
      effectiveMax,
      ageAtCutoff: null,
      cutoffUsed: drive.age_cutoff_date || ageProfile?.jan1Cutoff || ''
    };
  }

  let exactAge = ageProfile.ageYears;
  let cutoffUsed = drive.age_cutoff_date || ageProfile.jan1Cutoff || '';
  if (ageProfile.dobPrecision !== 'numeric_age' && ageProfile.birth_date) {
    const dobDate = parseIsoDateSafe(ageProfile.birth_date);
    const cutoffDate = parseIsoDateSafe(drive.age_cutoff_date) ||
      parseIsoDateSafe(drive.last_date) ||
      parseIsoDateSafe(ageProfile.jan1Cutoff) ||
      new Date();
    const ageObj = dobDate ? calcExactAgeYears(dobDate, cutoffDate) : ageProfile.ageJan1;
    exactAge = ageObj ? ageObj.exact : ageProfile.ageYears;
    cutoffUsed = cutoffDate.toISOString().slice(0, 10);
  }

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

export function getTodayIstIso() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function daysUntilIst(dateStr, todayIst = getTodayIstIso()) {
  const iso = String(dateStr || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const target = parseIsoDateSafe(iso);
  const today = parseIsoDateSafe(todayIst);
  if (!target || !today) return null;
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function extractVerifiedGovDomain(urlStr) {
  const s = String(urlStr || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`);
    const host = String(u.hostname || '').replace(/^www\./i, '').toLowerCase();
    if (/\.(gov\.in|nic\.in|ac\.in|edu\.in|org\.in)$/.test(host)) return host;
  } catch {}
  return '';
}

export function titleCaseWord(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function dedupeTrackLabel(input) {
  const items = Array.isArray(input) ? input : [input];
  const rawSegments = [];
  for (const item of items) {
    const str = String(item || '').trim();
    if (!str) continue;
    str.split(/\s*[·|]\s*/).forEach((seg) => {
      const clean = seg.trim();
      if (clean) rawSegments.push(clean);
    });
  }
  if (!rawSegments.length) return '';
  // Split slash tokens across all segments and deduplicate case-insensitively while preserving order
  const seenTokens = new Set();
  const uniqueTokens = [];
  for (const seg of rawSegments) {
    const parts = seg.split(/\s*\/\s*/).map((p) => p.trim()).filter(Boolean);
    for (const p of parts) {
      const key = p.toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (!key || seenTokens.has(key)) continue;
      seenTokens.add(key);
      uniqueTokens.push(p);
    }
  }
  return uniqueTokens.slice(0, 4).join(' / ');
}

export function cleanEligibilityBannerText(raw, activeCount = null) {
  let s = String(raw || '').trim();
  if (!s) return '';
  // Fix double parentheses like "Age: 27 yrs (SEBC (+5 yrs relaxation active))."
  s = s.replace(/Age:\s*(\d+)\s*yrs\s*\(([^()]+?)\s*\(([^()]+?)\)\)/gi, 'Age: $1 yrs · $2 ($3)');
  s = s.replace(/\(\s*\(/g, '(').replace(/\)\s*\)/g, ')');
  // v568: Remove repeated "SEBC relaxation active" phrase and normalize copy
  s = s.replace(/Odisha State SEBC relaxation active;\s*/gi, '');
  s = s.replace(/(\+\d+\s*yrs)\s+relaxation active/gi, '$1 age relaxation');
  s = s.replace(/SEBC\s+relaxation\s+active\.?\s*/gi, '');
  s = s.replace(/\s{2,}/g, ' ').trim();
  // v568: Sync live active-only matched drive count & singular/plural grammar
  if (typeof activeCount === 'number' && Number.isFinite(activeCount) && activeCount >= 0) {
    const driveWord = activeCount === 1 ? 'drive' : 'drives';
    const liveClause = `${activeCount} active matched ${driveWord}.`;
    if (/\d+\s+active\s+(openings\s+matched|matched\s+drives?)\.?/i.test(s)) {
      s = s.replace(/\d+\s+active\s+(openings\s+matched|matched\s+drives?)\.?/gi, liveClause);
    } else {
      s = `${s.replace(/\.$/, '')}. ${liveClause}`;
    }
  } else {
    s = s.replace(/\b1\s+active\s+matched\s+drives\b/gi, '1 active matched drive');
    s = s.replace(/\b1\s+active\s+openings\s+matched\b/gi, '1 active matched drive');
  }
  return s.replace(/\s{2,}/g, ' ').trim();
}

export function sanitizeBlueprintForDisplay(bp, prefs, liveFeeds = null) {
  if (!bp || typeof bp !== 'object') return bp;
  const langMode = String((prefs && prefs.language_mode) || 'bilingual').trim();
  const exams = safeParseJson(prefs?.target_exams_json, []);
  const cleanTrack = dedupeTrackLabel([prefs?.exact_track, ...(Array.isArray(exams) ? exams : []), prefs?.exam_track].filter(Boolean)) || 'Selected Track';
  const activeCount = (liveFeeds && Array.isArray(liveFeeds.eligibleJobs)) ? liveFeeds.eligibleJobs.length : null;
  const fixRepeatedTracks = (str) => {
    const s = String(str || '');
    if (!s) return s;
    let out = s.replace(/Level:\s*([a-z]+)/g, (_, w) => `Level: ${titleCaseWord(w)}`);
    out = out.replace(/\((morning|afternoon|night)\)/gi, (_, w) => `(${titleCaseWord(w)})`);
    if (typeof activeCount === 'number') {
      out = out.replace(/\b\d+\s+matched\s+drives?\.?/gi, `${activeCount} active matched ${activeCount === 1 ? 'drive' : 'drives'}.`);
    }
    // Collapse duplicated "X · X / Y" patterns in titles/tasks
    const dashParts = out.split(' — ');
    if (dashParts.length === 2 && /Command Workspace|ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ/.test(dashParts[0])) {
      const suffix = dashParts[0].includes('Command Workspace') ? 'Command Workspace' : 'ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ';
      const prefixRaw = dashParts[0].replace(/\s*(Command Workspace|ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ)\s*$/, '').trim();
      const deduped = dedupeTrackLabel(prefixRaw) || cleanTrack;
      out = `${deduped} ${suffix} — ${dashParts[1]}`;
    }
    return out;
  };
  const roadmap = Array.isArray(bp.daily_roadmap) ? bp.daily_roadmap.map((task) => {
    let tEn = String(task.title_en || '');
    let tOr = String(task.title_or || '');
    // Deduplicate parenthesized track list inside roadmap task e.g. "(OTET / OSSTET / OAVS · OTET / OSSTET / OAVS / LTR)"
    tEn = tEn.replace(/\(([^()]*[·/][^()]*)\)/g, (m, inner) => {
      if (/\d+\s*min/i.test(inner)) return m;
      const d = dedupeTrackLabel(inner);
      return d ? `(${d})` : m;
    });
    tOr = tOr.replace(/\(([^()]*[·/][^()]*)\)/g, (m, inner) => {
      const d = dedupeTrackLabel(inner);
      return d ? `(${d})` : m;
    });
    tEn = tEn.replace(/\((morning|afternoon|night)\)/gi, (_, w) => `(${titleCaseWord(w)})`);
    // Respect language_mode: never show "Read Bilingual Current Affairs" when English Only is active
    if (langMode === 'en') {
      tEn = tEn.replace(/\bBilingual\s+/gi, 'Daily ');
    } else if (langMode === 'hi') {
      tEn = tEn.replace(/\bRead Bilingual Current Affairs\b/i, 'Read Hindi Current Affairs');
    } else if (langMode === 'or') {
      tEn = tEn.replace(/\bRead Bilingual Current Affairs\b/i, 'Read Odia Current Affairs');
    }
    return Object.assign({}, task, { title_en: tEn, title_or: tOr });
  }) : [];

  return Object.assign({}, bp, {
    hero_title_en: fixRepeatedTracks(bp.hero_title_en),
    hero_title_or: fixRepeatedTracks(bp.hero_title_or),
    subtitle_en: fixRepeatedTracks(bp.subtitle_en),
    eligibility_summary_en: cleanEligibilityBannerText(bp.eligibility_summary_en, activeCount),
    daily_roadmap: roadmap
  });
}

export function computeDriveFeeWaiverHint(organisation, title, category) {
  const hay = `${organisation || ''} ${title || ''}`.toLowerCase();
  const cat = String(category || 'UR').trim();
  const isZeroFeeCat = ['SC', 'ST', 'PwBD', 'PwD'].includes(cat);
  const isWomen = cat === 'Women';

  if (/ossc|osssc/.test(hay)) {
    if (isZeroFeeCat) return 'OSSC/OSSSC: Zero exam fee for SC/ST/PwBD; verify final fee in official notice.';
    return 'OSSC/OSSSC: Odisha Govt generally exempts exam fee for all state commission posts; verify in official notice.';
  }
  if (/opsc/.test(hay)) {
    if (isZeroFeeCat) return 'OPSC: Zero exam fee for SC/ST/PwBD candidates; verify in official notice.';
    return 'OPSC: Odisha state recruitment fee generally waived/exempted; verify final fee in official notice.';
  }
  if (/oavs|otet|osstet|ltr|ssb/.test(hay)) {
    if (isZeroFeeCat) return 'Odisha Teaching Drive: Reduced/exempted fee for SC/ST/PwBD; verify in official .gov.in notice.';
    return 'Odisha Teaching Drive: Verify category-specific fee slab on official .gov.in/.nic.in notice.';
  }
  if (/upsc|\bssc\b|rrb|rail/.test(hay)) {
    if (isZeroFeeCat || isWomen) return `Central Drive (${cat}): Statutory exam fee exemption/refund usually applies for SC/ST/PwBD/Women; verify official notice.`;
    return 'Central Drive: Standard UR/OBC/EWS exam fee applies; verify exact fee in official notification.';
  }
  if (/bank|ibps|sbi|rbi/.test(hay)) {
    if (isZeroFeeCat) return 'Banking Drive: Reduced intimation-only fee for SC/ST/PwBD; verify official notification.';
    return 'Banking Drive: Standard application fee applies; check official portal notice.';
  }
  if (isZeroFeeCat) return `Statutory Fee Hint (${cat}): Fee exemption or concession typically applies for SC/ST/PwBD; verify in official notice.`;
  if (isWomen) return 'Statutory Fee Hint (Women): Check fee waiver & 33% reservation clauses in official notice.';
  return '';
}

function isClosingWithin72Hours(dateStr, todayIst = getTodayIstIso()) {
  const days = daysUntilIst(dateStr, todayIst);
  return days !== null && days >= 0 && days <= 3;
}

// ---------------------------------------------------------------------------
// Document Checklist & Readiness Score Helpers
// ---------------------------------------------------------------------------
export async function getCandidateDocChecklist(db, candidateId) {
  const savedRows = candidateId
    ? await safeAll(db, 'SELECT doc_key, label_en, label_or, checked, updated_at FROM candidate_doc_checklist WHERE candidate_id = ?', [candidateId])
    : [];
  const savedMap = new Map(savedRows.map((r) => [String(r.doc_key), r]));
  return DEFAULT_DOC_CHECKLIST.map((item) => {
    const hit = savedMap.get(item.doc_key);
    return {
      doc_key: item.doc_key,
      label_en: (hit && hit.label_en) || item.label_en,
      label_or: (hit && hit.label_or) || item.label_or,
      checked: hit ? Number(hit.checked) === 1 : false,
      updated_at: (hit && hit.updated_at) || ''
    };
  });
}

export function computeReadinessScore({ prefs, docChecklist, roadmap, quizAttempts }) {
  let score = 0;
  // 20 pts: preference wizard completed & profile configured
  if (Number(prefs?.onboarding_completed || 0) === 1) score += 15;
  if (normalizeAgeYears(prefs?.age_years) !== null || prefs?.birth_date || prefs?.birth_year) score += 5;

  // 35 pts: document readiness checklist
  const docs = Array.isArray(docChecklist) ? docChecklist : [];
  if (docs.length) {
    const checked = docs.filter((d) => Boolean(d.checked)).length;
    score += Math.round((checked / docs.length) * 35);
  }

  // 25 pts: daily roadmap progress
  const rm = Array.isArray(roadmap) ? roadmap : [];
  if (rm.length) {
    const done = rm.filter((t) => Boolean(t.done)).length;
    score += Math.round((done / rm.length) * 25);
  }

  // 20 pts: calibration & micro-quiz engagement
  const qList = Array.isArray(quizAttempts) ? quizAttempts : [];
  if (qList.length) {
    const latest = qList[0];
    const ratio = Number(latest.total) > 0 ? Math.min(1, Number(latest.score || 0) / Number(latest.total)) : 0.5;
    score += Math.round(10 + ratio * 10);
  } else if (prefs?.calibration_level) {
    score += prefs.calibration_level === 'revision' ? 14 : (prefs.calibration_level === 'practice' ? 10 : 6);
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

export async function computePreferenceHash(prefs) {
  const canon = {
    age_years: normalizeAgeYears(prefs?.age_years),
    state_ut: normalizeStateUt(prefs?.state_ut),
    home_district: String(prefs?.home_district || prefs?.district || 'Khordha').trim(),
    qualification: String(prefs?.qualification || '').trim(),
    stream: String(prefs?.stream || '').trim(),
    category: String(prefs?.category || 'UR').trim(),
    current_stage: String(prefs?.current_stage || '').trim(),
    target_exams: safeParseJson(prefs?.target_exams_json ?? prefs?.target_exams, []),
    weak_subjects: safeParseJson(prefs?.weak_subjects_json ?? prefs?.weak_subjects, []),
    language_mode: String(prefs?.language_mode || 'bilingual').trim(),
    learning_style: String(prefs?.learning_style || 'balanced').trim(),
    daily_study_hours: String(prefs?.daily_study_hours || '2-4 hrs').trim(),
    study_slot: String(prefs?.study_slot || 'morning').trim(),
    calibration_level: String(prefs?.calibration_level || 'practice').trim(),
    ai_personalization_consent: Number(prefs?.ai_personalization_consent ?? 1) === 1 ? 1 : 0
  };
  return sha256Hex(JSON.stringify(canon));
}

// ---------------------------------------------------------------------------
// Feature C (v568): Strict Positive Domain Allowlist for 'What Unlocks Next'
// ---------------------------------------------------------------------------
export function filterCareerPathwaysByDomain({ prefs, qualPathsRaw = [], careersRaw = [], homeDistrict = 'Khordha' }) {
  const targetExams = safeParseJson(prefs?.target_exams_json, []);
  const targetExamsLow = (Array.isArray(targetExams) ? targetExams : []).map((x) => String(x || '').toLowerCase());
  const qualLow = String(prefs?.qualification || '').toLowerCase();
  const streamLow = String(prefs?.stream || '').toLowerCase();
  const stageLow = String(prefs?.current_stage || '').toLowerCase();
  const domainHay = `${prefs?.main_domain || ''} ${prefs?.sub_domain || ''} ${prefs?.exact_track || ''} ${prefs?.exam_track || ''} ${targetExamsLow.join(' ')} ${streamLow} ${qualLow}`.toLowerCase();

  const isTeachingDomain = /teach|otet|osstet|oavs|ltr|b\.?ed|itep|ctet|pedagog|education|lecturer|kvs|nvs/.test(domainHay);
  const isTechnicalDomain = !isTeachingDomain && /engineer|b\.?tech|b\.?e\b|diploma|iti\b|polytechnic|gate|optcl|ohpc|\bje\b|junior engineer|technical|coding|software/.test(domainHay);
  const isEntranceDomain = !isTeachingDomain && !isTechnicalDomain && /neet|jee|cuet|clat|cat|cpet|ojee|mbbs|medical|nursing|pharma|law|mba|entrance|pg admission/.test(domainHay);
  const isMedicalEntrance = isEntranceDomain && /neet|mbbs|medical|nursing|pharma|health|ayush/.test(domainHay);
  const isCompetitiveDomain = !isTeachingDomain && !isTechnicalDomain && !isEntranceDomain && /opsc|oas|ossc|osssc|upsc|\bssc\b|rrb|rail|bank|ibps|sbi|rbi|civil|police|defence|\bri\b|\bari\b|amin|cgl|forest/.test(domainHay);

  const TEACHING_BLOCK_RE = /pg-medical|medical|mbbs|neet|nursing|pharma|veterinary|agriculture|\bagri\b|diploma-btech|in-service|in_service|optcl|ohpc|\bgate\b|polytechnic|\biti\b|junior engineer|b\.?tech/i;
  const TEACHING_ALLOW_RE = /teach|oavs|otet|osstet|ltr|ssb|lecturer|b\.?ed|m\.?ed|ugc\s*net|ctet|kvs|nvs|emrs|professor|education|itep|diet|pedagog|school/i;

  const COMPETITIVE_BLOCK_RE = /pg-medical|veterinary|agriculture|diploma-btech|mbbs|neet|nursing|in-service|in_service/i;
  const COMPETITIVE_ALLOW_RE = /opsc|oas|ossc|osssc|upsc|\bssc\b|rrb|rail|bank|ibps|sbi|rbi|civil|admin|secretariat|police|defence|revenue|cgl|district cadre|govt|public service/i;

  const TECHNICAL_BLOCK_RE = /pg-medical|veterinary|agriculture|mbbs|neet|nursing|in-service|in_service/i;
  const TECHNICAL_ALLOW_RE = /engineer|b\.?tech|diploma|\biti\b|polytechnic|\bgate\b|optcl|ohpc|\bje\b|junior engineer|technical|software|coding|psu|apprentice|skill|digital/i;

  const ENTRANCE_MEDICAL_ALLOW_RE = /medical|neet|mbbs|bds|ayush|nursing|pharma|paramedical|aiims|health/i;
  const ENTRANCE_GENERAL_BLOCK_RE = /pg-medical|veterinary|in-service|in_service/i;
  const ENTRANCE_GENERAL_ALLOW_RE = /cuet|cpet|clat|cat|mba|law|llb|pg|master|university|fellowship|research|higher education|ojee|jee|entrance/i;

  const scoreCareer = (hay) => {
    const h = String(hay || '').toLowerCase();
    let sc = 0;

    if (isTeachingDomain) {
      if (TEACHING_BLOCK_RE.test(h)) return -999;
      if (!TEACHING_ALLOW_RE.test(h)) return -999;
      sc += 14;
    } else if (isTechnicalDomain) {
      if (TECHNICAL_BLOCK_RE.test(h)) return -999;
      if (!TECHNICAL_ALLOW_RE.test(h)) return -999;
      sc += 14;
    } else if (isEntranceDomain) {
      if (isMedicalEntrance) {
        if (!ENTRANCE_MEDICAL_ALLOW_RE.test(h)) return -999;
        sc += 14;
      } else {
        if (ENTRANCE_GENERAL_BLOCK_RE.test(h)) return -999;
        if (!ENTRANCE_GENERAL_ALLOW_RE.test(h)) return -999;
        sc += 12;
      }
    } else if (isCompetitiveDomain) {
      if (COMPETITIVE_BLOCK_RE.test(h)) return -999;
      if (!COMPETITIVE_ALLOW_RE.test(h)) return -999;
      sc += 12;
    } else {
      if (/pg-medical|veterinary|in-service|in_service|diploma-btech/i.test(h)) return -999;
    }

    if (qualLow) {
      if (qualLow.includes('10') && /10th|matric|class 10/.test(h)) sc += 4;
      else if ((qualLow.includes('12') || qualLow.includes('+2')) && /12th|\+2|higher secondary|intermediate/.test(h)) sc += 4;
      else if (qualLow.includes('grad') && /graduat|degree|\+3|b\.?a|b\.?sc|b\.?com/.test(h)) sc += 3;
      else if ((qualLow.includes('post') || qualLow.includes('pg') || qualLow.includes('phd')) && /post|pg|master|phd|m\.?a|m\.?sc|mba/.test(h)) sc += 4;
      else if ((qualLow.includes('b.ed') || qualLow.includes('itep')) && TEACHING_ALLOW_RE.test(h)) sc += 6;
      else if ((qualLow.includes('iti') || qualLow.includes('diploma')) && TECHNICAL_ALLOW_RE.test(h)) sc += 6;
    }
    if (stageLow) {
      if (stageLow.includes('school') && /10th|\+2|school|itep|scholarship/.test(h)) sc += 2;
      if (stageLow.includes('working') && /switch|skill|civil|pg|mba|part-time/.test(h)) sc += 2;
      if (stageLow.includes('switch') && /tech|coding|skill|digital|career/.test(h)) sc += 2;
    }
    if (streamLow && !/general|multi/.test(streamLow) && h.includes(streamLow.split('/')[0].trim())) sc += 3;
    if (targetExamsLow.some((ex) => ex && h.includes(ex.split(' ')[0]))) sc += 5;
    return sc;
  };

  const matchedPaths = [];
  for (const p of (Array.isArray(qualPathsRaw) ? qualPathsRaw : [])) {
    const hay = `${p.qual_level || ''} ${p.stream_key || ''} ${p.stream_label_en || ''} ${p.pathway_bucket || ''} ${p.title_en || ''} ${p.summary_en || ''}`;
    const sc = scoreCareer(hay);
    if (sc < 0) continue;
    matchedPaths.push({
      id: p.id,
      title_en: p.title_en,
      title_or: p.title_or || '',
      bucket: p.pathway_bucket || p.stream_label_en || 'Odisha Career Track',
      summary_en: p.summary_en || '',
      summary_or: p.summary_or || '',
      next_steps_en: p.next_steps_en || '',
      href: '/careers/by-qualification/',
      _score: sc
    });
  }
  for (const c of (Array.isArray(careersRaw) ? careersRaw : [])) {
    const hay = `${c.slug || ''} ${c.title_en || ''} ${c.track_slug || ''} ${c.career_stage || ''} ${c.eligibility_summary || ''} ${c.key_exams || ''}`;
    const sc = scoreCareer(hay);
    if (sc < 0) continue;
    matchedPaths.push({
      id: c.id,
      title_en: c.title_en,
      title_or: c.title_or || '',
      bucket: c.career_stage || c.track_slug || 'Career Roadmap',
      summary_en: c.summary_en || c.eligibility_summary || '',
      summary_or: c.summary_or || '',
      next_steps_en: c.key_exams ? `Key Exams: ${c.key_exams}` : '',
      href: c.slug ? `/careers/?slug=${encodeURIComponent(c.slug)}` : '/careers/',
      _score: sc + 1
    });
  }

  let curatedDomainUnlocks = [];
  if (isTeachingDomain) {
    curatedDomainUnlocks = [
      {
        id: 'cb_teach_oavs_pgt',
        title_en: 'OAVS PGT / TGT & Odisha LTR High School Teacher Cadre',
        title_or: 'OAVS PGT / TGT ଏବଂ ଓଡ଼ିଶା LTR ହାଇସ୍କୁଲ୍ ଶିକ୍ଷକ କ୍ୟାଡର୍',
        bucket: 'Teaching · Public Schools',
        summary_en: 'Progress from OTET/OSSTET eligibility to permanent Odisha Adarsha Vidyalaya (OAVS) & Government High School LTR posts.',
        summary_or: 'OTET/OSSTET ଯୋଗ୍ୟତାରୁ OAVS ଏବଂ ସରକାରୀ ହାଇସ୍କୁଲ୍ LTR ସ୍ଥାୟୀ ଶିକ୍ଷକ ପଦବୀ ପଥ।',
        next_steps_en: 'Keep OSSTET/OTET pass certificate, B.Ed marksheets & Odia language proof ready.',
        href: '/careers/',
        _score: 18
      },
      {
        id: 'cb_teach_ssb_lecturer',
        title_en: 'SSB Odisha Lecturer & OPSC Assistant Professor / UGC NET',
        title_or: 'SSB ଓଡ଼ିଶା ଅଧ୍ୟାପକ ଏବଂ OPSC ଆସିଷ୍ଟାଣ୍ଟ ପ୍ରଫେସର / UGC NET',
        bucket: 'Higher Education',
        summary_en: 'Pair your Postgraduate degree with SSB Aided College Lecturer & OPSC Assistant Professor / UGC NET qualifications.',
        summary_or: 'ସ୍ନାତକୋତ୍ତର ଡିଗ୍ରୀ ସହିତ SSB ଓଡ଼ିଶା ଅଧ୍ୟାପକ ଏବଂ OPSC ଆସିଷ୍ଟାଣ୍ଟ ପ୍ରଫେସର / UGC NET ପଥ।',
        next_steps_en: 'Target CPET Odisha PG admissions and NTA UGC NET cycles on official .nic.in portals.',
        href: '/careers/by-qualification/',
        _score: 17
      },
      {
        id: 'cb_teach_med_bed',
        title_en: 'M.Ed / State B.Ed Pathways & Central KVS / NVS / EMRS Progression',
        title_or: 'M.Ed / ରାଜ୍ୟ B.Ed ଏବଂ କେନ୍ଦ୍ରୀୟ KVS / NVS / EMRS ପଥ',
        bucket: 'Academic & National Track',
        summary_en: 'Advance into DIET Lecturer roles via M.Ed / State B.Ed Pathways or pair CTET with KVS, NVS & EMRS teaching drives.',
        summary_or: 'M.Ed / ରାଜ୍ୟ B.Ed ପଥ କିମ୍ବା CTET ସହିତ KVS, NVS ଏବଂ EMRS ଶିକ୍ଷକ ପଦବୀ।',
        next_steps_en: 'Verify SAMS Odisha B.Ed/M.Ed dates and CBSE CTET notification windows.',
        href: '/careers/',
        _score: 16
      }
    ];
  } else if (isTechnicalDomain) {
    curatedDomainUnlocks = [
      {
        id: 'cb_tech_psu_je',
        title_en: 'OPTCL / OHPC / OSSC Junior Engineer & State PSU Cadre',
        title_or: 'OPTCL / OHPC / OSSC ଜୁନିଅର ଇଞ୍ଜିନିୟର ଏବଂ PSU କ୍ୟାଡର୍',
        bucket: 'Engineering & PSU',
        summary_en: 'Target Odisha power utilities (OPTCL/OHPC), OSSC JE (Civil/Mech/Elec) and Central SSC JE technical recruitments.',
        summary_or: 'OPTCL, OHPC, OSSC JE ଏବଂ SSC JE ବୈଷୟିକ ନିଯୁକ୍ତି ପଥ।',
        next_steps_en: 'Complete branch-core PYQ drills and keep Diploma/B.Tech & OTR profile ready.',
        href: '/careers/',
        _score: 17
      },
      {
        id: 'cb_tech_gate_mtech',
        title_en: 'GATE / M.Tech & National Technical Services Progression',
        title_or: 'GATE / M.Tech ଏବଂ ଜାତୀୟ ବୈଷୟିକ ସେବା ପଥ',
        bucket: 'Higher Technical Track',
        summary_en: 'Unlock NIT/IIT M.Tech fellowships and Maharatna PSU recruitments through structured GATE subject mastery.',
        summary_or: 'GATE ମାଧ୍ୟମରେ M.Tech ଏବଂ PSU ବୈଷୟିକ ନିଯୁକ୍ତି ପଥ।',
        next_steps_en: 'Verify GATE paper syllabus & PSU cutoff trends on official portals.',
        href: '/careers/by-qualification/',
        _score: 15
      }
    ];
  } else if (isCompetitiveDomain) {
    curatedDomainUnlocks = [
      {
        id: 'cb_comp_opsc_ossc',
        title_en: 'OPSC OAS Civil Services & OSSC CGLRE State Cadres',
        title_or: 'OPSC OAS ସିଭିଲ୍ ସର୍ଭିସ୍ ଏବଂ OSSC CGLRE ରାଜ୍ୟ କ୍ୟାଡର୍',
        bucket: 'State Civil & Admin',
        summary_en: 'Build from OSSC/OSSSC foundation into Group-A/B Odisha Civil Services (OAS/OFS/OPS) & Secretariat roles.',
        summary_or: 'OPSC OAS ଏବଂ OSSC CGLRE ମାଧ୍ୟମରେ ରାଜ୍ୟ ପ୍ରଶାସନିକ କ୍ୟାରିୟର ପଥ।',
        next_steps_en: 'Keep OPSC/OSSC OTR verified and pair daily Odisha GK with Prelims/Mains PYQs.',
        href: '/careers/',
        _score: 16
      },
      {
        id: 'cb_comp_central_ssc',
        title_en: 'Central SSC CGL / RRB & Public Sector Banking Progression',
        title_or: 'କେନ୍ଦ୍ରୀୟ SSC CGL / RRB ଏବଂ ବ୍ୟାଙ୍କିଂ କ୍ୟାରିୟର ପଥ',
        bucket: 'Central Govt Track',
        summary_en: 'Leverage overlapping Quantitative Aptitude, Reasoning & English drills across SSC, Railways (RRB) & IBPS/SBI.',
        summary_or: 'SSC, ରେଳବାଇ ଏବଂ IBPS/SBI ପରୀକ୍ଷା ପାଇଁ ସମନ୍ୱିତ ପ୍ରସ୍ତୁତି ପଥ।',
        next_steps_en: 'Verify Central OBC-NCL / EWS / SC / ST certificate formats before applying.',
        href: '/careers/by-qualification/',
        _score: 15
      }
    ];
  }

  const combinedPaths = curatedDomainUnlocks.concat(matchedPaths);
  combinedPaths.sort((a, b) => b._score - a._score);
  const seenBridgeTitles = new Set();
  const careerBridge = [];
  for (const item of combinedPaths) {
    const tk = String(item.title_en || '').toLowerCase();
    if (!tk || seenBridgeTitles.has(tk)) continue;
    seenBridgeTitles.add(tk);
    const { _score, ...rest } = item;
    careerBridge.push(rest);
    if (careerBridge.length >= 3) break;
  }

  if (!careerBridge.length) {
    return [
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
        bucket: `${homeDistrict} Focus`,
        summary_en: 'High-vacancy district-level administrative, revenue, forest & school teaching careers across Odisha.',
        summary_or: 'ଓଡ଼ିଶାର ଜିଲ୍ଲା ସ୍ତରୀୟ ରାଜସ୍ୱ, ବନ ବିଭାଗ ଏବଂ ଶିକ୍ଷକ ନିଯୁକ୍ତି ସୁଯୋଗ।',
        next_steps_en: 'Practice Odia Grammar, Computer Awareness & previous-year OSSSC CRE papers.',
        href: '/careers/by-qualification/'
      },
      {
        id: 'cb_skill_msme',
        title_en: 'Odisha Skill, Digital Craft & State Scholarship Bridge',
        title_or: 'ଓଡ଼ିଶା ଦକ୍ଷତା ବିକାଶ ଏବଂ ରାଜ୍ୟ ଛାତ୍ରବୃତ୍ତି ପଥ',
        bucket: prefs?.current_stage || prefs?.stream || 'Multi-Stream',
        summary_en: 'Pair competitive preparation with Odisha State Scholarships, APAAR/ABC credits & employability skills.',
        summary_or: 'ପ୍ରତିଯୋଗିତାମୂଳକ ପ୍ରସ୍ତୁତି ସହିତ ଓଡ଼ିଶା ଛାତ୍ରବୃତ୍ତି ଏବଂ ଦକ୍ଷତା ବିକାଶ ଯୋଜନା।',
        next_steps_en: 'Check eligibility on /schemes/scholarship-finder/ and explore role roadmaps on /careers/.',
        href: '/careers/'
      }
    ];
  }
  return careerBridge;
}

// ---------------------------------------------------------------------------
// Features A + B + C Live D1 Matchers (Strict Tier 1 + Zero-Empty Tier 2)
// ---------------------------------------------------------------------------
export async function computeLivePersonalizedFeeds(db, prefs, candidateId = '') {
  const ageProfile = computeOdishaAgeProfile(prefs);
  const stateUt = normalizeStateUt(prefs?.state_ut || 'Odisha');
  const isOdisha = stateUt === 'Odisha';
  const homeDistrict = normalizeDistrictForState(prefs?.home_district || prefs?.district || (isOdisha ? 'Khordha' : stateUt), stateUt);
  const neighbors = getNeighboringDistricts(homeDistrict, stateUt);
  const neighborSet = new Set(neighbors.map((d) => d.toLowerCase()));
  const homeLow = homeDistrict.toLowerCase();
  const stateLow = stateUt.toLowerCase();
  const targetExams = safeParseJson(prefs?.target_exams_json, []);
  const targetExamsLow = (Array.isArray(targetExams) ? targetExams : []).map((x) => String(x || '').toLowerCase());
  const qualLow = String(prefs?.qualification || '').toLowerCase();
  const streamLow = String(prefs?.stream || '').toLowerCase();
  const stageLow = String(prefs?.current_stage || '').toLowerCase();

  const [jobsRaw, examsRaw, schemesRaw, qualPathsRaw, careersRaw, docChecklist, presetsRows, quizAttempts] = await Promise.all([
    safeAll(db, `
      SELECT id, slug, title_en, title_or, organisation_en, qualification_level, qualification_summary,
             min_age, max_age, age_cutoff_date, location_district, last_date, exam_date,
             official_apply_url, apply_url, official_website_url, lifecycle_stage
      FROM job_articles
      WHERE COALESCE(is_published, 0) = 1 AND deleted_at IS NULL
      ORDER BY updated_at DESC LIMIT 45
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
    `),
    getCandidateDocChecklist(db, candidateId),
    candidateId
      ? safeAll(db, 'SELECT id, preset_name, preferences_json, updated_at FROM candidate_preference_presets WHERE candidate_id = ? ORDER BY updated_at DESC LIMIT 3', [candidateId])
      : Promise.resolve([]),
    candidateId
      ? safeAll(db, 'SELECT id, subject, score, total, created_at FROM candidate_quiz_attempts WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 10', [candidateId])
      : Promise.resolve([])
  ]);

  const todayIst = getTodayIstIso();
  let closingSoon72hCount = 0;

  const allEvaluatedJobs = jobsRaw.map((j) => {
    const rawLast = String(j.last_date || j.exam_date || '').trim();
    const isoLast = /^\d{4}-\d{2}-\d{2}/.test(rawLast) ? rawLast.slice(0, 10) : '';
    const daysLeft = daysUntilIst(isoLast, todayIst);
    const isClosed = daysLeft !== null && daysLeft < 0;
    const closing72h = !isClosed && daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;
    if (closing72h) closingSoon72hCount += 1;

    const baseElig = evaluateDriveEligibility(j, ageProfile);
    const elig = isClosed
      ? Object.assign({}, baseElig, { tag: 'Closed', tone: 'muted' })
      : baseElig;

    const loc = String(j.location_district || '').toLowerCase();
    let distTag = '';
    let localRadarType = '';
    if (isOdisha) {
      if (loc.includes(homeLow)) {
        distTag = 'Home District';
        localRadarType = 'home';
      } else {
        for (const nd of neighbors) {
          if (loc.includes(nd.toLowerCase())) {
            distTag = `Neighboring District · Local Radar (${nd})`;
            localRadarType = 'neighbor';
            break;
          }
        }
      }
    } else if (loc.includes(stateLow) || loc.includes('all india') || loc.includes('central')) {
      distTag = loc.includes(stateLow) ? `${stateUt} Match` : 'All-India / Central';
    }

    const hay = `${j.title_en || ''} ${j.organisation_en || ''} ${j.qualification_level || ''} ${j.qualification_summary || ''}`.toLowerCase();
    let score = 0;
    const isAgeStrictOk = !isClosed && (elig.tag === 'Eligible' || elig.tag === 'Eligible (+Relaxation)' || elig.tag === 'Approaching Cutoff' || elig.tag === 'Set Age to Verify');
    const ageOkFlag = !isClosed && (elig.tag === 'Eligible' || elig.tag === 'Eligible (+Relaxation)');
    if (ageOkFlag) score += 4;
    if (!isClosed && elig.tag === 'Approaching Cutoff') score += 3;
    if (distTag === 'Home District' || distTag === `${stateUt} Match`) score += 4;
    else if (distTag) score += 2;
    const trackHit = targetExamsLow.some((ex) => ex && hay.includes(ex.split(' ')[0]));
    if (trackHit) score += 3;
    const qualHit = Boolean(qualLow) && (
      (qualLow.includes('10') && /10th|matric/.test(hay)) ||
      (qualLow.includes('+2') && /\+2|12th|intermediate|higher secondary/.test(hay)) ||
      ((qualLow.includes('iti') || qualLow.includes('diploma')) && /iti|diploma|polytechnic/.test(hay)) ||
      (qualLow.includes('grad') && /graduat|degree|\+3|b\.?a|b\.?sc|b\.?com|b\.?tech/.test(hay)) ||
      (qualLow.includes('b.ed') && /b\.?ed|itep|teacher|otet|osstet|ltr/.test(hay)) ||
      (qualLow.includes('pg') && /pg|post|master|phd|m\.?sc|m\.?a/.test(hay)) ||
      hay.includes(qualLow.slice(0, 4))
    );
    if (qualHit) score += 3;
    if (closing72h) score += 2;

    // v567: Deterministic 'Why Matched' micro-tags & statutory fee-waiver hint
    const whyMatched = [];
    if (ageOkFlag) whyMatched.push('Age OK');
    if (qualHit) whyMatched.push('Qualification OK');
    if (trackHit) whyMatched.push('Track Match');
    const feeWaiverHint = !isClosed ? computeDriveFeeWaiverHint(j.organisation_en, j.title_en, ageProfile.category) : '';

    const matchTier = (isAgeStrictOk && (score >= 5 || trackHit || qualHit || distTag === 'Home District')) ? 'strict' : 'near';
    const applyUrl = j.official_apply_url || j.apply_url || j.official_website_url || '';
    const verifiedDomain = extractVerifiedGovDomain(applyUrl || j.official_website_url || '');

    return {
      id: j.id,
      slug: j.slug,
      title_en: j.title_en,
      title_or: j.title_or || '',
      organisation: j.organisation_en || 'Odisha Govt',
      last_date: isoLast || rawLast,
      daysLeft,
      isClosed,
      closingSoon72h: closing72h,
      verifiedDomain,
      location_district: j.location_district || 'All Odisha',
      href: j.slug ? `/jobs/?slug=${encodeURIComponent(j.slug)}` : '/jobs/',
      apply_url: applyUrl,
      eligibility: elig,
      districtTag: distTag,
      localRadarType,
      whyMatched,
      feeWaiverHint,
      matchTier,
      _score: score
    };
  });

  // v565 Strict Active-Date Filtering: Never include expired (last_date < todayIst) drives in active matched lists
  const activeScoredJobs = allEvaluatedJobs.filter((j) => !j.isClosed).sort((a, b) => b._score - a._score);
  const recentlyClosedJobs = allEvaluatedJobs
    .filter((j) => j.isClosed)
    .sort((a, b) => String(b.last_date || '').localeCompare(String(a.last_date || '')))
    .slice(0, 8)
    .map(({ _score, ...rest }) => rest);

  const strictJobs = activeScoredJobs.filter((j) => j.matchTier === 'strict').slice(0, 8).map(({ _score, ...rest }) => rest);
  const nearMatchJobs = activeScoredJobs.filter((j) => j.matchTier !== 'strict').slice(0, 8).map(({ _score, ...rest }) => rest);
  const eligibleJobs = strictJobs.length ? strictJobs : activeScoredJobs.slice(0, 6).map(({ _score, ...rest }) => rest);

  const eligibleExams = examsRaw
    .filter((ex) => {
      const dLeft = daysUntilIst(ex.exam_event_date, todayIst);
      return dLeft === null || dLeft >= 0;
    })
    .slice(0, 6)
    .map((ex) => {
      const dLeft = daysUntilIst(ex.exam_event_date, todayIst);
      const closing72h = dLeft !== null && dLeft >= 0 && dLeft <= 3;
      if (closing72h) closingSoon72hCount += 1;
      return {
        id: ex.id,
        slug: ex.slug,
        title_en: ex.title_en,
        title_or: ex.title_or || '',
        conducting_body: ex.conducting_body || 'Odisha Commission',
        exam_event_date: ex.exam_event_date || '',
        daysLeft: dLeft,
        closingSoon72h: closing72h,
        verifiedDomain: extractVerifiedGovDomain(ex.official_url || ''),
        stage: ex.stage_status_en || ex.category || 'Active',
        href: ex.slug ? `/exam-updates/?slug=${encodeURIComponent(ex.slug)}` : '/exam-updates/',
        official_url: ex.official_url || '',
        eligibilityTag: ageProfile.configured
          ? (ageProfile.relaxationYears > 0 ? 'Eligible (+Relaxation)' : 'Eligible')
          : 'Check Cutoff'
      };
    });

  // Feature B: Home District & Neighboring District Opportunity Radar (Active drives only)
  const districtRadar = [];
  for (const j of activeScoredJobs) {
    if (j.districtTag) {
      districtRadar.push({
        id: j.id,
        kind: 'Job',
        title_en: j.title_en,
        title_or: j.title_or,
        meta: `${j.organisation} · ${j.location_district}`,
        badge: j.districtTag,
        eligibilityTag: j.eligibility.tag,
        href: j.href
      });
    }
    if (districtRadar.length >= 4) break;
  }
  for (const s of schemesRaw) {
    const dCodes = String(s.district_codes || '').toLowerCase();
    let badge = '';
    if (isOdisha) {
      if (dCodes.includes(homeLow)) badge = 'Home District';
      else if (dCodes && [...neighborSet].some((n) => dCodes.includes(n))) badge = 'Neighboring District';
      else if (!dCodes || dCodes.includes('all') || dCodes.includes('odisha') || dCodes === '[]') badge = `Home District (${homeDistrict} Eligible)`;
    } else if (!dCodes || dCodes.includes('all') || dCodes.includes('central') || dCodes.includes(stateLow)) {
      badge = `${stateUt} / National Eligible`;
    }
    if (badge) {
      districtRadar.push({
        id: s.id,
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

  // Feature C: 'What Unlocks Next' AI Career Pathway Bridge (v568 Strict Positive Domain Allowlist)
  const careerBridge = filterCareerPathwaysByDomain({ prefs, qualPathsRaw, careersRaw, homeDistrict });

  const presets = presetsRows.map((p) => ({
    id: p.id,
    preset_name: p.preset_name,
    preferences: safeParseJson(p.preferences_json, {}),
    updated_at: p.updated_at
  }));

  const eligibilityWindow = {
    ageYears: ageProfile.ageYears,
    isMinor: Boolean(ageProfile.isMinor),
    category: ageProfile.category,
    relaxationYears: ageProfile.relaxationYears,
    relaxationLabel: ageProfile.relaxationLabel,
    feeWaiverHint: ageProfile.feeWaiverHint || '',
    closingSoon72hCount,
    strictMatchedCount: strictJobs.length,
    nearMatchCount: nearMatchJobs.length,
    recentlyClosedCount: recentlyClosedJobs.length,
    todayIst,
    stateUt,
    homeDistrict
  };

  return {
    todayIst,
    ageProfile,
    stateUt,
    homeDistrict,
    neighboringDistricts: neighbors,
    eligibleJobs,
    matchedJobs: eligibleJobs,
    nearMatchJobs,
    recentlyClosedJobs,
    eligibleExams,
    districtRadar: districtRadar.slice(0, 8),
    careerBridge,
    docChecklist,
    presets,
    recentQuizAttempts: quizAttempts,
    closingSoon72hCount,
    eligibilityWindow
  };
}

// ---------------------------------------------------------------------------
// Feature D: $0 Free-Tier AI Blueprint Generator (Strict Waterfall + DPDP / Minor Fallback)
// ---------------------------------------------------------------------------
const WORKSPACE_WIDGET_ORDERS = {
  study: ['roadmap', 'eligibility_window', 'resume', 'doc_checklist', 'direct_materials', 'career_bridge', 'eligible_jobs', 'district_radar', 'notices'],
  balanced: ['eligibility_window', 'roadmap', 'eligible_jobs', 'doc_checklist', 'direct_materials', 'resume', 'district_radar', 'career_bridge', 'notices'],
  application: ['eligibility_window', 'eligible_jobs', 'doc_checklist', 'district_radar', 'notices', 'roadmap', 'career_bridge', 'resume', 'direct_materials'],
  career_discovery: ['eligibility_window', 'career_bridge', 'roadmap', 'eligible_jobs', 'district_radar', 'resume', 'doc_checklist', 'direct_materials', 'notices']
};

export function getWidgetOrderForMode(mode) {
  return WORKSPACE_WIDGET_ORDERS[mode] || WORKSPACE_WIDGET_ORDERS.balanced;
}

function addDaysUtcIso(offsetDays) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function buildDeterministicTrackAssignments({ prefs, liveFeeds }) {
  const exams = safeParseJson(prefs?.target_exams_json, []);
  const examsArr = Array.isArray(exams) && exams.length ? exams : [prefs?.exam_track || 'OPSC / State Exams'];
  const weakList = safeParseJson(prefs?.weak_subjects_json, []);
  const weakArr = Array.isArray(weakList) && weakList.length ? weakList : ['Odisha GK & Current Affairs', 'Quantitative Aptitude'];
  const joined = `${examsArr.join(' ')} ${weakArr.join(' ')} ${prefs?.qualification || ''}`.toLowerCase();
  const primaryTrack = String(examsArr[0] || 'Selected Track').trim();
  const primaryWeak = String(weakArr[0] || 'Core Subject').trim();
  const secondWeak = String(weakArr[1] || weakArr[0] || 'Revision Practice').trim();
  const dist = (liveFeeds && liveFeeds.homeDistrict) || prefs?.home_district || 'Odisha';

  // Strictly match student's selected track — NEVER emit hardcoded OSSC CGL items for non-OSSC tracks
  if (/otet|osstet|oavs|ltr|b\.?ed|itep|teach|pedagog/.test(joined)) {
    return [
      {
        id: 'ta_1',
        title: `Revise Child Development & Pedagogy (CDP) + NEP 2020 Notes (${primaryTrack})`,
        title_or: `ଶିଶୁ ବିକାଶ ଓ ଶିକ୍ଷାଶାସ୍ତ୍ର (CDP) ଏବଂ NEP 2020 ନୋଟ୍ସ ପୁନରାବୃତ୍ତି (${primaryTrack})`,
        title_hi: `बाल विकास एवं शिक्षाशास्त्र (CDP) और NEP 2020 नोट्स दोहराएँ (${primaryTrack})`,
        due: addDaysUtcIso(1),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_2',
        title: `Attempt 30 ${primaryTrack} Paper-I/II Previous Year Questions (${primaryWeak})`,
        title_or: `${primaryTrack} ର ୩୦ଟି ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ ଅଭ୍ୟାସ କରନ୍ତୁ (${primaryWeak})`,
        title_hi: `${primaryTrack} के 30 पिछले वर्षों के प्रश्न हल करें (${primaryWeak})`,
        due: addDaysUtcIso(2),
        dotType: 'test',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_3',
        title: `Practice Odia & English Comprehension Pedagogy Drill (${secondWeak})`,
        title_or: `ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ଭାଷା ଶିକ୍ଷାଶାସ୍ତ୍ର ଅଭ୍ୟାସ (${secondWeak})`,
        title_hi: `भाषा शिक्षण एवं व्याकरण अभ्यास सेट पूरा करें (${secondWeak})`,
        due: addDaysUtcIso(4),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_4',
        title: `Verify B.Ed / D.El.Ed & OTET/OSSTET Certificates for ${dist} Teaching Drives`,
        title_or: `${dist} ଶିକ୍ଷକ ନିଯୁକ୍ତି ପାଇଁ B.Ed / OTET ପ୍ରମାଣପତ୍ର ଯାଞ୍ଚ କରନ୍ତୁ`,
        title_hi: `${dist} शिक्षक भर्ती हेतु B.Ed / TET प्रमाणपत्र सत्यापित करें`,
        due: addDaysUtcIso(6),
        dotType: 'deadline',
        track: primaryTrack,
        done: false
      }
    ];
  }

  if (/opsc|oas|upsc|civil/.test(joined)) {
    return [
      {
        id: 'ta_1',
        title: `Complete Odisha Geography & Polity Prelims Revision Sheet (${primaryTrack})`,
        title_or: `ଓଡ଼ିଶା ଭୂଗୋଳ ଓ ରାଜନୀତି ପ୍ରିଲିମ୍ସ ପୁନରାବୃତ୍ତି (${primaryTrack})`,
        title_hi: `भूगोल एवं राजव्यवस्था प्रीलिम्स रिवीजन शीट पूरी करें (${primaryTrack})`,
        due: addDaysUtcIso(1),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_2',
        title: `Solve 25 GS & CSAT PYQs focusing on ${primaryWeak}`,
        title_or: `${primaryWeak} ଉପରେ ୨୫ଟି GS ଓ CSAT ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ ସମାଧାନ କରନ୍ତୁ`,
        title_hi: `${primaryWeak} पर आधारित 25 GS व CSAT PYQs हल करें`,
        due: addDaysUtcIso(2),
        dotType: 'test',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_3',
        title: `Draft 2 Structured Mains Answers on ${secondWeak}`,
        title_or: `${secondWeak} ଉପରେ ୨ଟି ମେନ୍ସ ଉତ୍ତର ଲେଖା ଅଭ୍ୟାସ କରନ୍ତୁ`,
        title_hi: `${secondWeak} पर 2 मुख्य परीक्षा उत्तर लेखन अभ्यास करें`,
        due: addDaysUtcIso(4),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_4',
        title: `Audit Monthly Current Affairs & Official OPSC/UPSC Calendar Deadlines`,
        title_or: `ମାସିକ ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ଓ OPSC/UPSC କ୍ୟାଲେଣ୍ଡର ଯାଞ୍ଚ କରନ୍ତୁ`,
        title_hi: `मासिक करंट अफेयर्स व आधिकारिक परीक्षा कैलेंडर जाँचें`,
        due: addDaysUtcIso(6),
        dotType: 'deadline',
        track: primaryTrack,
        done: false
      }
    ];
  }

  if (/ssc|rrb|railway|bank|ibps|sbi/.test(joined) && !/ossc|osssc/.test(joined)) {
    return [
      {
        id: 'ta_1',
        title: `Timed 25-Question Speed Drill on ${primaryWeak} (${primaryTrack})`,
        title_or: `${primaryTrack} ପାଇଁ ${primaryWeak} ର ୨୫-ପ୍ରଶ୍ନ ସ୍ପିଡ୍ ଡ୍ରିଲ୍`,
        title_hi: `${primaryTrack} के लिए ${primaryWeak} का 25-प्रश्न स्पीड ड्रिल`,
        due: addDaysUtcIso(1),
        dotType: 'test',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_2',
        title: `Revise Formula Sheet & Error Log for ${secondWeak}`,
        title_or: `${secondWeak} ର ସୂତ୍ର ଓ ଭୁଲ୍ ସଂଶୋଧନ ନୋଟ୍ସ ପୁନରାବୃତ୍ତି`,
        title_hi: `${secondWeak} के सूत्र और त्रुटि लॉग का रिवीजन करें`,
        due: addDaysUtcIso(3),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_3',
        title: `Attempt 1 Sectional CBT Mock (${primaryTrack}) with -0.25 Marking`,
        title_or: `${primaryTrack} ର ଗୋଟିଏ ସେକ୍ସନାଲ୍ CBT ମକ୍ ଟେଷ୍ଟ ଦିଅନ୍ତୁ`,
        title_hi: `${primaryTrack} का 1 सेक्शनल CBT मॉक टेस्ट दें`,
        due: addDaysUtcIso(5),
        dotType: 'test',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_4',
        title: `Check SSC / RRB / Banking OTR & Central OBC/EWS Certificate Validity`,
        title_or: `SSC / RRB / ବ୍ୟାଙ୍କିଂ OTR ଏବଂ ସାର୍ଟିଫିକେଟ୍ ବୈଧତା ଯାଞ୍ଚ କରନ୍ତୁ`,
        title_hi: `SSC / RRB / बैंकिंग OTR व श्रेणी प्रमाणपत्र वैधता जाँचें`,
        due: addDaysUtcIso(7),
        dotType: 'deadline',
        track: primaryTrack,
        done: false
      }
    ];
  }

  if (/iti|diploma|tech|cod|prog|dbms|web|trade|apprentice/.test(joined)) {
    return [
      {
        id: 'ta_1',
        title: `Practice Core Technical Concepts & Lab Notes: ${primaryWeak}`,
        title_or: `ଟେକ୍ନିକାଲ୍ ବିଷୟ ଓ ପ୍ରାକ୍ଟିକାଲ୍ ନୋଟ୍ସ ଅଭ୍ୟାସ: ${primaryWeak}`,
        title_hi: `तकनीकी विषय और प्रैक्टिकल नोट्स अभ्यास: ${primaryWeak}`,
        due: addDaysUtcIso(1),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_2',
        title: `Solve 25 Trade / Technical Aptitude MCQs (${primaryTrack})`,
        title_or: `${primaryTrack} ର ୨୫ଟି ଟେକ୍ନିକାଲ୍ MCQ ସମାଧାନ କରନ୍ତୁ`,
        title_hi: `${primaryTrack} के 25 तकनीकी MCQ हल करें`,
        due: addDaysUtcIso(3),
        dotType: 'test',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_3',
        title: `Build / Revise Mini Practice Set on ${secondWeak}`,
        title_or: `${secondWeak} ଉପରେ ମିନି ଅଭ୍ୟାସ ସେଟ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ`,
        title_hi: `${secondWeak} पर मिनी प्रैक्टिस सेट पूरा करें`,
        due: addDaysUtcIso(5),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_4',
        title: `Verify NAPS / Apprenticeship & ${dist} Technical Walk-In Deadlines`,
        title_or: `NAPS ଆପ୍ରେଣ୍ଟିସ୍‌ଶିପ୍ ଏବଂ ${dist} ଟେକ୍ନିକାଲ୍ ନିଯୁକ୍ତି ଶେଷ ତାରିଖ ଯାଞ୍ଚ`,
        title_hi: `NAPS अप्रेंटिसशिप व ${dist} तकनीकी भर्ती तिथियाँ जाँचें`,
        due: addDaysUtcIso(7),
        dotType: 'deadline',
        track: primaryTrack,
        done: false
      }
    ];
  }

  if (/college|scholar|school|10th|\+2/.test(joined) && !/ossc|osssc/.test(joined)) {
    return [
      {
        id: 'ta_1',
        title: `Complete Chapter Concept Notes on ${primaryWeak} (${prefs?.qualification || 'Academic Track'})`,
        title_or: `${primaryWeak} ଅଧ୍ୟାୟ ନୋଟ୍ସ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ`,
        title_hi: `${primaryWeak} अध्याय के मुख्य नोट्स पूरे करें`,
        due: addDaysUtcIso(1),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_2',
        title: `Attempt 15 Self-Check Foundation MCQs on ${secondWeak}`,
        title_or: `${secondWeak} ଉପରେ ୧୫ଟି ମୌଳିକ MCQ ଅଭ୍ୟାସ କରନ୍ତୁ`,
        title_hi: `${secondWeak} पर 15 फाउंडेशन MCQ हल करें`,
        due: addDaysUtcIso(3),
        dotType: 'test',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_3',
        title: `Check Odisha State Scholarship & NPCI Bank Seeding Status`,
        title_or: `ଓଡ଼ିଶା ରାଜ୍ୟ ଛାତ୍ରବୃତ୍ତି ଏବଂ NPCI ବ୍ୟାଙ୍କ ସିଡିଂ ସ୍ଥିତି ଯାଞ୍ଚ କରନ୍ତୁ`,
        title_hi: `राज्य छात्रवृत्ति व NPCI बैंक सीडिंग स्थिति जाँचें`,
        due: addDaysUtcIso(5),
        dotType: 'deadline',
        track: primaryTrack,
        done: false
      },
      {
        id: 'ta_4',
        title: `Explore 'What Unlocks Next' Career Pathways for ${prefs?.qualification || 'Your Stage'}`,
        title_or: `ପରବର୍ତ୍ତୀ କ୍ୟାରିୟର ପଥ ଏବଂ ସୁଯୋଗ ଅନୁସନ୍ଧାନ କରନ୍ତୁ`,
        title_hi: `अगले करियर पथ और अवसरों की समीक्षा करें`,
        due: addDaysUtcIso(7),
        dotType: 'assignment',
        track: primaryTrack,
        done: false
      }
    ];
  }

  // OSSC / OSSSC / Odisha Police / General State track
  return [
    {
      id: 'ta_1',
      title: `Complete ${primaryWeak} Revision Sheet (${primaryTrack})`,
      title_or: `${primaryTrack} ପାଇଁ ${primaryWeak} ପୁନରାବୃତ୍ତି ସିଟ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ`,
      title_hi: `${primaryTrack} हेतु ${primaryWeak} रिवीजन शीट पूरी करें`,
      due: addDaysUtcIso(1),
      dotType: 'assignment',
      track: primaryTrack,
      done: false
    },
    {
      id: 'ta_2',
      title: `Solve 25 ${primaryTrack} Previous Year Questions (${secondWeak})`,
      title_or: `${primaryTrack} ର ୨୫ଟି ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ ସମାଧାନ କରନ୍ତୁ (${secondWeak})`,
      title_hi: `${primaryTrack} के 25 पिछले वर्षों के प्रश्न हल करें (${secondWeak})`,
      due: addDaysUtcIso(2),
      dotType: 'test',
      track: primaryTrack,
      done: false
    },
    {
      id: 'ta_3',
      title: `Review Odia Grammar, Computer Awareness & ${dist} Local Openings`,
      title_or: `ଓଡ଼ିଆ ବ୍ୟାକରଣ, କମ୍ପ୍ୟୁଟର ଏବଂ ${dist} ସ୍ଥାନୀୟ ନିଯୁକ୍ତି ଯାଞ୍ଚ କରନ୍ତୁ`,
      title_hi: `व्याकरण, कंप्यूटर जागरूकता व ${dist} स्थानीय रिक्तियाँ जाँचें`,
      due: addDaysUtcIso(4),
      dotType: 'assignment',
      track: primaryTrack,
      done: false
    },
    {
      id: 'ta_4',
      title: `Verify OTR Documents & Upcoming ${primaryTrack} Application Deadlines`,
      title_or: `OTR ଡକ୍ୟୁମେଣ୍ଟ୍ ଏବଂ ଆଗାମୀ ${primaryTrack} ଶେଷ ତାରିଖ ଯାଞ୍ଚ କରନ୍ତୁ`,
      title_hi: `OTR दस्तावेज़ व आगामी ${primaryTrack} अंतिम तिथियाँ जाँचें`,
      due: addDaysUtcIso(6),
      dotType: 'deadline',
      track: primaryTrack,
      done: false
    }
  ];
}

export function buildDeterministicBlueprint({ prefs, liveFeeds }) {
  const mode = WORKSPACE_WIDGET_ORDERS[prefs?.workspace_mode] ? prefs.workspace_mode : 'balanced';
  const exams = safeParseJson(prefs?.target_exams_json, []);
  const rawExamInputs = [prefs?.exact_track, ...(Array.isArray(exams) ? exams : []), prefs?.exam_track].filter(Boolean);
  const examLabel = dedupeTrackLabel(rawExamInputs) || 'OPSC / OSSC / OSSSC';
  const weakList = safeParseJson(prefs?.weak_subjects_json, []);
  const primaryWeak = (Array.isArray(weakList) && weakList[0]) || 'Odisha GK & Quantitative Aptitude';
  const dist = liveFeeds.homeDistrict || 'Khordha';
  const stateUt = liveFeeds.stateUt || 'Odisha';
  const cat = liveFeeds.ageProfile.category || 'UR';
  const calRaw = prefs?.calibration_level || 'practice';
  const calLabel = titleCaseWord(calRaw);
  const slotRaw = prefs?.study_slot || 'morning';
  const slotLabel = titleCaseWord(slotRaw);
  const langMode = String(prefs?.language_mode || 'bilingual').trim();
  const isMinor = Boolean(liveFeeds.ageProfile.isMinor);
  const relaxTxt = liveFeeds.ageProfile.relaxationYears > 0
    ? `${cat} (+${liveFeeds.ageProfile.relaxationYears} yrs age relaxation)`
    : `${cat} standard age limit`;
  const ageSnippet = liveFeeds.ageProfile.configured && liveFeeds.ageProfile.ageYears
    ? `Age: ${liveFeeds.ageProfile.ageYears} yrs · ${relaxTxt}.`
    : `Category: ${relaxTxt}. Set numeric age (14–65) in preferences for instant cutoff verification.`;
  const activeMatchedCount = Array.isArray(liveFeeds.eligibleJobs) ? liveFeeds.eligibleJobs.length : 0;
  const activeDriveWord = activeMatchedCount === 1 ? 'drive' : 'drives';

  const caTitleEn = langMode === 'en'
    ? 'Read Daily Current Affairs & State Scholarship Digest'
    : (langMode === 'hi'
      ? 'Read Hindi Current Affairs & Scholarship Digest'
      : (langMode === 'or'
        ? 'Read Odia Current Affairs & State Scholarship Digest'
        : (langMode === 'bilingual_hi'
          ? 'Read Bilingual (EN+हिन्दी) Current Affairs & Scholarship Digest'
          : 'Read Bilingual (EN+ଓଡ଼ିଆ) Current Affairs & State Scholarship Digest')));

  const providerTag = isMinor
    ? 'deterministic_minor_guard'
    : (Number(prefs?.ai_personalization_consent) === 0 ? 'deterministic_dpdp_off' : 'deterministic');

  return {
    hero_title_en: `${examLabel} Command Workspace — ${dist}${stateUt !== 'Odisha' ? ', ' + stateUt : ''}`,
    hero_title_or: `${examLabel} ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ — ${dist}`,
    subtitle_en: `${prefs?.qualification || 'Aspirant'}${prefs?.current_stage ? ' · ' + prefs.current_stage : ''} · ${prefs?.daily_study_hours || '2-4 hrs'} (${slotLabel}) · Level: ${calLabel} · ${activeMatchedCount} active matched ${activeDriveWord}.`,
    subtitle_or: `${prefs?.qualification || 'ପରୀକ୍ଷାର୍ଥୀ'} · ଦୈନିକ ${prefs?.daily_study_hours || '2-4 hrs'} · ${activeMatchedCount} ସକ୍ରିୟ ନିଯୁକ୍ତି ଏବଂ ${dist} ସୁଯୋଗ।`,
    widget_order: getWidgetOrderForMode(mode),
    priority_tags: [examLabel, stateUt === 'Odisha' ? `${dist} + ${liveFeeds.neighboringDistricts.length} Borders` : `${dist}, ${stateUt}`, liveFeeds.ageProfile.relaxationLabel, `Level: ${calLabel}`],
    eligibility_summary_en: cleanEligibilityBannerText(`${ageSnippet} ${liveFeeds.ageProfile.feeWaiverHint || ''} ${activeMatchedCount} active matched ${activeDriveWord}.`, activeMatchedCount),
    eligibility_summary_or: `${cat} ବର୍ଗ ପାଇଁ ବୟସ ସୀମା ଯାଞ୍ଚ ସମ୍ପୂର୍ଣ୍ଣ ହୋଇଛି (${dist}, ${stateUt})।`,
    daily_roadmap: [
      {
        id: 'rm_1',
        title_en: `${calRaw === 'foundation' ? 'Concept Foundation' : (calRaw === 'revision' ? 'Rapid Revision' : 'Deep Drill')} (${slotLabel}): ${primaryWeak}`,
        title_or: `ଦୁର୍ବଳ ବିଷୟ ଅଭ୍ୟାସ (${slotLabel}): ${primaryWeak}`,
        duration: '45 min',
        tag: calRaw === 'foundation' ? 'Foundation' : 'Focus Drill',
        href: '/study-library/notes/',
        done: false
      },
      {
        id: 'rm_2',
        title_en: `Attempt 5-MCQ Adaptive Drill & 20 PYQs (${examLabel})`,
        title_or: `୫-MCQ ଅଭ୍ୟାସ ଓ ୨୦ଟି ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ (${examLabel})`,
        duration: '30 min',
        tag: 'PYQ Sprint',
        href: '/study-library/pyqs/',
        done: false
      },
      {
        id: 'rm_3',
        title_en: `Review ${dist} Local Radar & 72h Closing Deadlines`,
        title_or: `${dist} ନୂତନ ନିଯୁକ୍ତି ଓ ଶେଷ ତାରିଖ ଯାଞ୍ଚ କରନ୍ତୁ`,
        duration: '15 min',
        tag: 'District Radar',
        href: '/jobs/',
        done: false
      },
      {
        id: 'rm_4',
        title_en: caTitleEn,
        title_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ଏବଂ ଛାତ୍ରବୃତ୍ତି ସାରାଂଶ ପଢ଼ନ୍ତୁ',
        duration: '20 min',
        tag: 'Current Affairs',
        href: '/study-library/current-affairs/',
        done: false
      },
      {
        id: 'rm_5',
        title_en: 'Verify OTR Document Checklist & Next Career Unlock Milestone',
        title_or: 'OTR ଡକ୍ୟୁମେଣ୍ଟ୍ ତାଲିକା ଏବଂ ପରବର୍ତ୍ତୀ କ୍ୟାରିୟର ପଥ ଯାଞ୍ଚ କରନ୍ତୁ',
        duration: '15 min',
        tag: 'Career Bridge',
        href: '/careers/',
        done: false
      }
    ],
    career_bridge: liveFeeds.careerBridge,
    track_assignments: buildDeterministicTrackAssignments({ prefs, liveFeeds }),
    ai_provider: providerTag
  };
}

export function extractJsonObject(text) {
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

export async function callFreeAiJsonWaterfall(env, systemPrompt, userPrompt, validator) {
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
            generationConfig: { temperature: 0.3, maxOutputTokens: 1000, responseMimeType: 'application/json' }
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
            max_tokens: 1000,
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
            max_tokens: 1000,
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
            max_tokens: 1000,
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
          max_tokens: 900
        });
        rawText = (res && (res.response || res?.choices?.[0]?.message?.content)) || '';
      }

      const parsed = extractJsonObject(rawText);
      const isValid = typeof validator === 'function' ? validator(parsed) : Boolean(parsed);
      if (parsed && isValid) {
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

function hydrateBlueprintRow(bpRow, mode = 'balanced') {
  if (!bpRow) return null;
  return {
    candidate_id: bpRow.candidate_id,
    hero_title_en: bpRow.hero_title_en || '',
    hero_title_or: bpRow.hero_title_or || '',
    subtitle_en: bpRow.subtitle_en || '',
    subtitle_or: bpRow.subtitle_or || '',
    widget_order: safeParseJson(bpRow.widget_order_json, getWidgetOrderForMode(mode)),
    priority_tags: safeParseJson(bpRow.priority_tags_json, []),
    daily_roadmap: safeParseJson(bpRow.daily_roadmap_json, []),
    career_bridge: safeParseJson(bpRow.career_bridge_json, []),
    eligibility_summary_en: bpRow.eligibility_summary_en || '',
    eligibility_summary_or: bpRow.eligibility_summary_or || '',
    track_assignments: safeParseJson(bpRow.track_assignments_json, []),
    ai_provider: bpRow.ai_provider || 'deterministic',
    generated_at: bpRow.generated_at || ''
  };
}

function normalizeLanguageMode(raw) {
  const v = String(raw || 'bilingual').trim();
  return ['en', 'or', 'bilingual', 'bilingual_hi', 'hi'].includes(v) ? v : 'bilingual';
}

function normalizeWorkspaceMode(raw) {
  const v = String(raw || 'balanced').trim();
  return ['study', 'balanced', 'application', 'career_discovery'].includes(v) ? v : 'balanced';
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
        candidate_email, candidate_id, exam_track, district, home_district, state_ut,
        preferred_lang, dashboard_focus, onboarding_completed, workspace_mode,
        ai_personalization_consent, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'Odisha', ?, 'overview', 1, 'balanced', 1, 'Candidate', ?)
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

  const prevRow = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
  const prevBpRow = await safeFirst(env.DB, 'SELECT * FROM candidate_dashboard_blueprints WHERE candidate_id = ?', [auth.candidateId]);

  const ageYears = normalizeAgeYears(body.age_years);
  const isMinor = ageYears !== null && ageYears < 18;
  const stateUt = normalizeStateUt(body.state_ut || prevRow?.state_ut || 'Odisha');
  const homeDistrict = normalizeDistrictForState(body.home_district || body.district || prevRow?.home_district || auth.district || 'Khordha', stateUt);
  const qualification = String(body.qualification || prevRow?.qualification || 'Graduation').trim().slice(0, 80);
  const stream = String(body.stream || prevRow?.stream || 'General / Multi-Stream').trim().slice(0, 80);
  const currentStage = String(body.current_stage || prevRow?.current_stage || 'Full-Time Aspirant').trim().slice(0, 60);
  const category = CATEGORY_RELAXATION_MAP[String(body.category || prevRow?.category || 'UR').trim()]
    ? String(body.category || prevRow?.category || 'UR').trim()
    : 'UR';

  // DPDP Rules 2025: Numeric age only in v562 wizard (no DOB required); clear birth_date if age_years supplied
  const birthDate = ageYears !== null ? '' : (parseIsoDateSafe(body.birth_date) ? String(body.birth_date).slice(0, 10) : (prevRow?.birth_date || ''));
  const birthYearNum = ageYears !== null
    ? (new Date().getUTCFullYear() - ageYears)
    : (birthDate ? Number(birthDate.slice(0, 4)) : (prevRow?.birth_year || null));

  const targetExams = Array.isArray(body.target_exams)
    ? body.target_exams.map((x) => String(x || '').trim().slice(0, 60)).filter(Boolean).slice(0, 10)
    : safeParseJson(prevRow?.target_exams_json, ['OPSC OAS', 'OSSC CGLRE', 'OSSSC CRE']);
  const languageMode = normalizeLanguageMode(body.language_mode || prevRow?.language_mode || 'bilingual');
  const prefLang = languageMode === 'or' ? 'or' : (languageMode === 'hi' ? 'hi' : 'en');
  const learningStyle = ['concept', 'mcq', 'beginner', 'revision', 'balanced'].includes(String(body.learning_style || prevRow?.learning_style || 'balanced'))
    ? String(body.learning_style || prevRow?.learning_style || 'balanced')
    : 'balanced';
  const dailyStudyHours = String(body.daily_study_hours || prevRow?.daily_study_hours || '2-4 hrs').trim().slice(0, 40);
  const studySlot = ['morning', 'afternoon', 'night'].includes(String(body.study_slot || prevRow?.study_slot || 'morning'))
    ? String(body.study_slot || prevRow?.study_slot || 'morning')
    : 'morning';
  const calibrationLevel = ['foundation', 'practice', 'revision'].includes(String(body.calibration_level || prevRow?.calibration_level || 'practice'))
    ? String(body.calibration_level || prevRow?.calibration_level || 'practice')
    : 'practice';
  const weakSubjects = Array.isArray(body.weak_subjects)
    ? body.weak_subjects.map((x) => String(x || '').trim().slice(0, 60)).filter(Boolean).slice(0, 16)
    : safeParseJson(prevRow?.weak_subjects_json, ['Odisha GK & History', 'Quantitative Aptitude']);
  const workspaceMode = isMinor
    ? 'study'
    : normalizeWorkspaceMode(body.workspace_mode || prevRow?.workspace_mode || 'balanced');
  const strictMatchOnly = body.strict_match_only === false || Number(body.strict_match_only) === 0 ? 0 : 1;
  const closingAlertsEnabled = body.closing_alerts_enabled === false || Number(body.closing_alerts_enabled) === 0 ? 0 : 1;
  const weeklyDigestEnabled = body.weekly_digest_enabled === true || Number(body.weekly_digest_enabled) === 1 ? 1 : 0;
  // DPDP Minor Guard: If age_years < 18, automatically enforce deterministic study mode without AI profiling
  const aiConsent = isMinor ? 0 : (body.ai_personalization_consent === false || Number(body.ai_personalization_consent) === 0 ? 0 : 1);
  const primaryTrack = String(body.exact_track || targetExams[0] || 'OSSC / OSSSC').trim().slice(0, 80);
  const activePresetId = String(body.active_preset_id !== undefined ? body.active_preset_id : (prevRow?.active_preset_id || '')).trim().slice(0, 80);
  const odiaProof = body.odia_proof === false || Number(body.odia_proof) === 0 ? 0 : 1;
  const mainDomain = String(body.main_domain || prevRow?.main_domain || '').trim().slice(0, 80);
  const subDomain = String(body.sub_domain || prevRow?.sub_domain || '').trim().slice(0, 80);
  const exactTrack = String(body.exact_track || prevRow?.exact_track || primaryTrack).trim().slice(0, 100);
  const customTrackSlug = String(body.custom_track_slug !== undefined ? body.custom_track_slug : (prevRow?.custom_track_slug || '')).trim().slice(0, 80);

  const nextHash = await computePreferenceHash({
    age_years: ageYears,
    state_ut: stateUt,
    home_district: homeDistrict,
    qualification,
    stream,
    category,
    current_stage: currentStage,
    target_exams: targetExams,
    weak_subjects: weakSubjects,
    language_mode: languageMode,
    learning_style: learningStyle,
    daily_study_hours: dailyStudyHours,
    study_slot: studySlot,
    calibration_level: calibrationLevel,
    ai_personalization_consent: aiConsent
  });

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO candidate_preferences (
        candidate_email, candidate_id, exam_track, district, preferred_lang, dashboard_focus,
        onboarding_completed, qualification, stream, category, birth_date, birth_year,
        home_district, target_exams_json, language_mode, daily_study_hours,
        weak_subjects_json, workspace_mode, ai_personalization_consent,
        age_years, state_ut, current_stage, learning_style, study_slot,
        calibration_level, strict_match_only, closing_alerts_enabled, weekly_digest_enabled,
        active_preset_id, preference_hash, odia_proof, main_domain, sub_domain, exact_track, custom_track_slug, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'overview', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Candidate', ?)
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
        age_years = excluded.age_years,
        state_ut = excluded.state_ut,
        current_stage = excluded.current_stage,
        learning_style = excluded.learning_style,
        study_slot = excluded.study_slot,
        calibration_level = excluded.calibration_level,
        strict_match_only = excluded.strict_match_only,
        closing_alerts_enabled = excluded.closing_alerts_enabled,
        weekly_digest_enabled = excluded.weekly_digest_enabled,
        active_preset_id = excluded.active_preset_id,
        preference_hash = excluded.preference_hash,
        odia_proof = excluded.odia_proof,
        main_domain = excluded.main_domain,
        sub_domain = excluded.sub_domain,
        exact_track = excluded.exact_track,
        custom_track_slug = excluded.custom_track_slug,
        updated_by = 'Candidate',
        updated_at = excluded.updated_at
    `).bind(
      auth.email, auth.candidateId, primaryTrack, homeDistrict, prefLang,
      qualification, stream, category, birthDate, birthYearNum,
      homeDistrict, JSON.stringify(targetExams), languageMode, dailyStudyHours,
      JSON.stringify(weakSubjects), workspaceMode, aiConsent,
      ageYears, stateUt, currentStage, learningStyle, studySlot,
      calibrationLevel, strictMatchOnly, closingAlertsEnabled, weeklyDigestEnabled,
      activePresetId, nextHash, odiaProof, mainDomain, subDomain, exactTrack, customTrackSlug, nowIso
    ),
    env.DB.prepare('UPDATE candidates SET district = ? WHERE LOWER(email) = ?').bind(homeDistrict, auth.email)
  ]);

  const savedPrefs = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
  const liveFeeds = await computeLivePersonalizedFeeds(env.DB, savedPrefs, auth.candidateId);
  const fallbackBlueprint = buildDeterministicBlueprint({ prefs: savedPrefs, liveFeeds });

  const hashUnchanged = Boolean(prevRow?.preference_hash && prevRow.preference_hash === nextHash && prevBpRow && !body.force_regenerate);
  let blueprint = fallbackBlueprint;
  let aiCacheHit = false;
  let rateLimit = { allowed: true, used: 0, limit: MAX_AI_BUILDS_PER_DAY };

  if (hashUnchanged) {
    aiCacheHit = true;
    const cachedBp = hydrateBlueprintRow(prevBpRow, workspaceMode);
    const resolvedAssignments = Array.isArray(cachedBp.track_assignments) && cachedBp.track_assignments.length
      ? cachedBp.track_assignments
      : fallbackBlueprint.track_assignments;
    blueprint = {
      ...cachedBp,
      widget_order: getWidgetOrderForMode(workspaceMode),
      career_bridge: liveFeeds.careerBridge,
      track_assignments: resolvedAssignments
    };
    await env.DB.prepare('UPDATE candidate_dashboard_blueprints SET widget_order_json = ?, career_bridge_json = ?, track_assignments_json = ? WHERE candidate_id = ?')
      .bind(JSON.stringify(blueprint.widget_order), JSON.stringify(liveFeeds.careerBridge), JSON.stringify(resolvedAssignments), auth.candidateId).run().catch(() => {});
  } else {
    if (aiConsent === 1 && !isMinor) {
      rateLimit = await checkAndIncrementDailyAiBuilds(env.DB, auth.candidateId);
      if (rateLimit.allowed) {
        const systemPrompt = [
          'You are CSOdisha AI Dashboard Architect for Odisha & Indian competitive exam aspirants.',
          'Return STRICT JSON ONLY with keys:',
          '{"hero_title_en":"<=70 chars","hero_title_or":"Odia <=70 chars","subtitle_en":"<=140 chars","subtitle_or":"Odia <=140 chars","eligibility_summary_en":"<=220 chars","eligibility_summary_or":"Odia <=220 chars","daily_roadmap":[{"id":"rm_1","title_en":"...","title_or":"...","duration":"30 min","tag":"...","href":"/study-library/notes/","done":false}],"track_assignments":[{"id":"ta_1","title":"...","title_or":"Odia <=120 chars","title_hi":"Hindi <=120 chars","due_days":1,"dotType":"assignment"}]}',
          'Include exactly 5 actionable bilingual tasks in daily_roadmap and 4 concrete track_assignments strictly matched to target_exams and weak_subjects (NEVER mention OSSC CGL if user did not choose OSSC). Use only internal paths (/study-library/, /jobs/, /exam-updates/, /schemes/, /careers/, /utilities/).',
          'Never invent fake dates or unverified government notices.'
        ].join(' ');
        const userPrompt = JSON.stringify({
          age_years: ageYears,
          state_ut: stateUt,
          home_district: homeDistrict,
          neighboring_districts: liveFeeds.neighboringDistricts.slice(0, 5),
          qualification,
          stream,
          current_stage: currentStage,
          category: liveFeeds.ageProfile.relaxationLabel,
          target_exams: targetExams,
          weak_subjects: weakSubjects,
          language_mode: languageMode,
          learning_style: learningStyle,
          daily_study_hours: dailyStudyHours,
          study_slot: studySlot,
          calibration_level: calibrationLevel,
          workspace_mode: workspaceMode,
          eligible_jobs_count: liveFeeds.eligibleJobs.length,
          career_paths: liveFeeds.careerBridge.map((c) => c.title_en)
        });

        const aiRes = await callFreeAiJsonWaterfall(
          env,
          systemPrompt,
          userPrompt,
          (p) => Boolean(p && p.hero_title_en && Array.isArray(p.daily_roadmap) && p.daily_roadmap.length >= 3)
        );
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
          const rawAiAssigns = Array.isArray(p.track_assignments) ? p.track_assignments : [];
          const cleanTrackAssignments = rawAiAssigns.slice(0, 4).map((item, idx) => {
            const fb = fallbackBlueprint.track_assignments[idx] || fallbackBlueprint.track_assignments[0];
            const dueDays = Math.max(1, Math.min(14, Math.floor(Number(item?.due_days || (idx + 1) * 2))));
            const dotType = ['assignment', 'test', 'deadline'].includes(String(item?.dotType || '')) ? String(item.dotType) : (fb?.dotType || 'assignment');
            return {
              id: `ta_${idx + 1}`,
              title: String(item?.title || fb?.title || 'Track Study Assignment').slice(0, 140),
              title_or: String(item?.title_or || fb?.title_or || '').slice(0, 160),
              title_hi: String(item?.title_hi || fb?.title_hi || '').slice(0, 160),
              due: addDaysUtcIso(dueDays),
              dotType,
              track: primaryTrack,
              done: false
            };
          });
          while (cleanTrackAssignments.length < 4 && fallbackBlueprint.track_assignments[cleanTrackAssignments.length]) {
            cleanTrackAssignments.push(fallbackBlueprint.track_assignments[cleanTrackAssignments.length]);
          }
          blueprint = sanitizeBlueprintForDisplay({
            hero_title_en: String(p.hero_title_en || fallbackBlueprint.hero_title_en).slice(0, 120),
            hero_title_or: String(p.hero_title_or || fallbackBlueprint.hero_title_or).slice(0, 140),
            subtitle_en: String(p.subtitle_en || fallbackBlueprint.subtitle_en).slice(0, 220),
            subtitle_or: String(p.subtitle_or || fallbackBlueprint.subtitle_or).slice(0, 240),
            widget_order: getWidgetOrderForMode(workspaceMode),
            priority_tags: fallbackBlueprint.priority_tags,
            daily_roadmap: cleanRoadmap,
            career_bridge: liveFeeds.careerBridge,
            track_assignments: cleanTrackAssignments,
            eligibility_summary_en: String(p.eligibility_summary_en || fallbackBlueprint.eligibility_summary_en).slice(0, 320),
            eligibility_summary_or: String(p.eligibility_summary_or || fallbackBlueprint.eligibility_summary_or).slice(0, 340),
            ai_provider: aiRes.provider
          }, savedPrefs, liveFeeds);
        }
      } else {
        blueprint.ai_provider = 'deterministic_rate_limited';
      }
    }

    blueprint = sanitizeBlueprintForDisplay(blueprint, savedPrefs, liveFeeds);

    await env.DB.prepare(`
      INSERT INTO candidate_dashboard_blueprints (
        candidate_id, hero_title_en, hero_title_or, subtitle_en, subtitle_or,
        widget_order_json, priority_tags_json, daily_roadmap_json, career_bridge_json,
        eligibility_summary_en, eligibility_summary_or, track_assignments_json, ai_provider, generated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        track_assignments_json = excluded.track_assignments_json,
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
      JSON.stringify(blueprint.track_assignments || fallbackBlueprint.track_assignments),
      blueprint.ai_provider,
      nowIso
    ).run();
  }

  blueprint = sanitizeBlueprintForDisplay(blueprint, savedPrefs, liveFeeds);

  const readinessScore = computeReadinessScore({
    prefs: savedPrefs,
    docChecklist: liveFeeds.docChecklist,
    roadmap: blueprint.daily_roadmap,
    quizAttempts: liveFeeds.recentQuizAttempts
  });

  return json({
    ok: true,
    todayIst: liveFeeds.todayIst,
    onboarding_completed: 1,
    ai_cache_hit: aiCacheHit,
    minor_safe_mode: isMinor,
    sgi_badge: SGI_BADGE,
    preferences: savedPrefs,
    blueprint: { ...blueprint, generated_at: blueprint.generated_at || nowIso },
    ageProfile: liveFeeds.ageProfile,
    stateUt: liveFeeds.stateUt,
    homeDistrict: liveFeeds.homeDistrict,
    neighboringDistricts: liveFeeds.neighboringDistricts,
    eligibleJobs: liveFeeds.eligibleJobs,
    matchedJobs: liveFeeds.eligibleJobs,
    nearMatchJobs: liveFeeds.nearMatchJobs,
    recentlyClosedJobs: liveFeeds.recentlyClosedJobs,
    eligibleExams: liveFeeds.eligibleExams,
    districtRadar: liveFeeds.districtRadar,
    careerBridge: liveFeeds.careerBridge,
    docChecklist: liveFeeds.docChecklist,
    presets: liveFeeds.presets,
    recentQuizAttempts: liveFeeds.recentQuizAttempts,
    closingSoon72hCount: liveFeeds.closingSoon72hCount,
    eligibilityWindow: liveFeeds.eligibilityWindow,
    trackAssignments: blueprint.track_assignments || fallbackBlueprint.track_assignments,
    readinessScore,
    rateLimit
  });
}

// ---------------------------------------------------------------------------
// POST /api/candidate/workspace-mode (Instant Zero-AI Mode / Lang / Strict Toggle)
// ---------------------------------------------------------------------------
export async function handleCandidateWorkspaceMode(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const prevRow = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
  const isMinor = normalizeAgeYears(prevRow?.age_years) !== null && Number(prevRow.age_years) < 18;
  const mode = isMinor
    ? 'study'
    : (body.workspace_mode ? normalizeWorkspaceMode(body.workspace_mode) : normalizeWorkspaceMode(prevRow?.workspace_mode || 'balanced'));
  const langMode = body.language_mode ? normalizeLanguageMode(body.language_mode) : normalizeLanguageMode(prevRow?.language_mode || 'bilingual');
  const prefLang = langMode === 'or' ? 'or' : (langMode === 'hi' ? 'hi' : 'en');
  const strictOnly = body.strict_match_only !== undefined
    ? (body.strict_match_only ? 1 : 0)
    : Number(prevRow?.strict_match_only ?? 1);
  const widgetOrder = getWidgetOrderForMode(mode);
  const nowIso = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO candidate_preferences (
        candidate_email, candidate_id, district, home_district, workspace_mode,
        language_mode, preferred_lang, strict_match_only, updated_by, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Candidate', ?)
      ON CONFLICT(candidate_email) DO UPDATE SET
        workspace_mode = excluded.workspace_mode,
        language_mode = excluded.language_mode,
        preferred_lang = excluded.preferred_lang,
        strict_match_only = excluded.strict_match_only,
        updated_at = excluded.updated_at
    `).bind(auth.email, auth.candidateId, prevRow?.district || auth.district || 'Khordha', prevRow?.home_district || normalizeOdishaDistrict(auth.district), mode, langMode, prefLang, strictOnly, nowIso),
    env.DB.prepare('UPDATE candidate_dashboard_blueprints SET widget_order_json = ? WHERE candidate_id = ?')
      .bind(JSON.stringify(widgetOrder), auth.candidateId)
  ]);

  return json({
    ok: true,
    workspace_mode: mode,
    language_mode: langMode,
    strict_match_only: strictOnly,
    widget_order: widgetOrder
  });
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

  const [prefs, docChecklist, quizAttempts] = await Promise.all([
    safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]),
    getCandidateDocChecklist(env.DB, auth.candidateId),
    safeAll(env.DB, 'SELECT id, subject, score, total, created_at FROM candidate_quiz_attempts WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 10', [auth.candidateId])
  ]);
  const readinessScore = computeReadinessScore({ prefs, docChecklist, roadmap: nextRoadmap, quizAttempts });

  return json({ ok: true, task: updatedTask, daily_roadmap: nextRoadmap, readinessScore });
}

// ---------------------------------------------------------------------------
// POST /api/candidate/presets (Save / Switch / Delete up to 3 Persona Presets)
// ---------------------------------------------------------------------------
export async function handleCandidatePresets(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || 'list').trim().toLowerCase();
  const nowIso = new Date().toISOString();

  const listPresets = async () => {
    const rows = await safeAll(
      env.DB,
      'SELECT id, preset_name, preferences_json, updated_at FROM candidate_preference_presets WHERE candidate_id = ? ORDER BY updated_at DESC LIMIT 3',
      [auth.candidateId]
    );
    return rows.map((p) => ({
      id: p.id,
      preset_name: p.preset_name,
      preferences: safeParseJson(p.preferences_json, {}),
      updated_at: p.updated_at
    }));
  };

  if (action === 'list') {
    const presets = await listPresets();
    return json({ ok: true, presets, maxPresets: MAX_PRESETS_PER_CANDIDATE });
  }

  if (action === 'save') {
    const presetName = String(body.preset_name || '').replace(/[<>]/g, '').trim().slice(0, 48);
    if (!presetName) return json({ ok: false, error: 'Preset name is required (max 48 chars).' }, 400);

    const existing = await listPresets();
    const editId = String(body.preset_id || '').trim();
    const editingRow = editId ? existing.find((p) => p.id === editId) : existing.find((p) => p.preset_name.toLowerCase() === presetName.toLowerCase());
    if (!editingRow && existing.length >= MAX_PRESETS_PER_CANDIDATE) {
      return json({ ok: false, error: `Maximum ${MAX_PRESETS_PER_CANDIDATE} saved presets allowed. Delete or overwrite an existing preset.` }, 400);
    }

    const curPrefs = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
    const snap = body.preferences && typeof body.preferences === 'object' ? body.preferences : {
      age_years: curPrefs?.age_years ?? null,
      state_ut: curPrefs?.state_ut || 'Odisha',
      home_district: curPrefs?.home_district || curPrefs?.district || 'Khordha',
      qualification: curPrefs?.qualification || 'Graduation',
      stream: curPrefs?.stream || 'General / Multi-Stream',
      category: curPrefs?.category || 'UR',
      current_stage: curPrefs?.current_stage || 'Full-Time Aspirant',
      target_exams: safeParseJson(curPrefs?.target_exams_json, []),
      weak_subjects: safeParseJson(curPrefs?.weak_subjects_json, []),
      language_mode: curPrefs?.language_mode || 'bilingual',
      learning_style: curPrefs?.learning_style || 'balanced',
      daily_study_hours: curPrefs?.daily_study_hours || '2-4 hrs',
      study_slot: curPrefs?.study_slot || 'morning',
      calibration_level: curPrefs?.calibration_level || 'practice',
      workspace_mode: curPrefs?.workspace_mode || 'balanced',
      strict_match_only: Number(curPrefs?.strict_match_only ?? 1) === 1
    };

    const id = editingRow ? editingRow.id : `prs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    await env.DB.batch([
      env.DB.prepare(`
        INSERT INTO candidate_preference_presets (id, candidate_id, preset_name, preferences_json, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          preset_name = excluded.preset_name,
          preferences_json = excluded.preferences_json,
          updated_at = excluded.updated_at
      `).bind(id, auth.candidateId, presetName, JSON.stringify(snap), nowIso),
      env.DB.prepare('UPDATE candidate_preferences SET active_preset_id = ?, updated_at = ? WHERE LOWER(candidate_email) = ?')
        .bind(id, nowIso, auth.email)
    ]);

    const presets = await listPresets();
    return json({ ok: true, id, active_preset_id: id, presets });
  }

  if (action === 'switch') {
    const presetId = String(body.preset_id || '').trim();
    if (!presetId) return json({ ok: false, error: 'preset_id is required.' }, 400);
    const presetRow = await safeFirst(
      env.DB,
      'SELECT * FROM candidate_preference_presets WHERE id = ? AND candidate_id = ?',
      [presetId, auth.candidateId]
    );
    if (!presetRow) return json({ ok: false, error: 'Preset not found.' }, 404);

    const p = safeParseJson(presetRow.preferences_json, {});
    const ageYears = normalizeAgeYears(p.age_years);
    const isMinor = ageYears !== null && ageYears < 18;
    const stateUt = normalizeStateUt(p.state_ut || 'Odisha');
    const homeDistrict = normalizeDistrictForState(p.home_district || 'Khordha', stateUt);
    const targetExams = Array.isArray(p.target_exams) ? p.target_exams.slice(0, 10) : ['OPSC OAS', 'OSSC CGLRE'];
    const weakSubjects = Array.isArray(p.weak_subjects) ? p.weak_subjects.slice(0, 16) : ['Odisha GK & History'];
    const langMode = normalizeLanguageMode(p.language_mode || 'bilingual');
    const prefLang = langMode === 'or' ? 'or' : (langMode === 'hi' ? 'hi' : 'en');
    const workspaceMode = isMinor ? 'study' : normalizeWorkspaceMode(p.workspace_mode || 'balanced');
    const strictOnly = p.strict_match_only === false || Number(p.strict_match_only) === 0 ? 0 : 1;
    const category = CATEGORY_RELAXATION_MAP[String(p.category || 'UR')] ? String(p.category) : 'UR';
    const nextHash = await computePreferenceHash({ ...p, age_years: ageYears, state_ut: stateUt, home_district: homeDistrict, category, language_mode: langMode });

    await env.DB.batch([
      env.DB.prepare(`
        UPDATE candidate_preferences SET
          exam_track = ?,
          district = ?,
          home_district = ?,
          state_ut = ?,
          age_years = ?,
          qualification = ?,
          stream = ?,
          category = ?,
          current_stage = ?,
          target_exams_json = ?,
          weak_subjects_json = ?,
          language_mode = ?,
          preferred_lang = ?,
          learning_style = ?,
          daily_study_hours = ?,
          study_slot = ?,
          calibration_level = ?,
          workspace_mode = ?,
          strict_match_only = ?,
          active_preset_id = ?,
          preference_hash = ?,
          ai_personalization_consent = CASE WHEN ? = 1 THEN 0 ELSE ai_personalization_consent END,
          updated_at = ?
        WHERE LOWER(candidate_email) = ?
      `).bind(
        targetExams[0] || 'OSSC / OSSSC',
        homeDistrict,
        homeDistrict,
        stateUt,
        ageYears,
        String(p.qualification || 'Graduation').slice(0, 80),
        String(p.stream || 'General / Multi-Stream').slice(0, 80),
        category,
        String(p.current_stage || 'Full-Time Aspirant').slice(0, 60),
        JSON.stringify(targetExams),
        JSON.stringify(weakSubjects),
        langMode,
        prefLang,
        String(p.learning_style || 'balanced').slice(0, 30),
        String(p.daily_study_hours || '2-4 hrs').slice(0, 40),
        String(p.study_slot || 'morning').slice(0, 20),
        String(p.calibration_level || 'practice').slice(0, 20),
        workspaceMode,
        strictOnly,
        presetId,
        nextHash,
        isMinor ? 1 : 0,
        nowIso,
        auth.email
      ),
      env.DB.prepare('UPDATE candidates SET district = ? WHERE LOWER(email) = ?').bind(homeDistrict, auth.email)
    ]);

    const savedPrefs = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
    const liveFeeds = await computeLivePersonalizedFeeds(env.DB, savedPrefs, auth.candidateId);
    // Preset switch stays instant (zero AI wait): rebuild deterministic blueprint immediately & persist
    const blueprint = buildDeterministicBlueprint({ prefs: savedPrefs, liveFeeds });
    await env.DB.prepare(`
      INSERT INTO candidate_dashboard_blueprints (
        candidate_id, hero_title_en, hero_title_or, subtitle_en, subtitle_or,
        widget_order_json, priority_tags_json, daily_roadmap_json, career_bridge_json,
        eligibility_summary_en, eligibility_summary_or, track_assignments_json, ai_provider, generated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        track_assignments_json = excluded.track_assignments_json,
        ai_provider = excluded.ai_provider,
        generated_at = excluded.generated_at
    `).bind(
      auth.candidateId,
      blueprint.hero_title_en, blueprint.hero_title_or,
      blueprint.subtitle_en, blueprint.subtitle_or,
      JSON.stringify(blueprint.widget_order), JSON.stringify(blueprint.priority_tags),
      JSON.stringify(blueprint.daily_roadmap), JSON.stringify(blueprint.career_bridge),
      blueprint.eligibility_summary_en, blueprint.eligibility_summary_or,
      JSON.stringify(blueprint.track_assignments || []),
      'preset_instant_switch', nowIso
    ).run().catch(() => {});

    const readinessScore = computeReadinessScore({
      prefs: savedPrefs,
      docChecklist: liveFeeds.docChecklist,
      roadmap: blueprint.daily_roadmap,
      quizAttempts: liveFeeds.recentQuizAttempts
    });

    return json({
      ok: true,
      switched: true,
      active_preset_id: presetId,
      preset_name: presetRow.preset_name,
      preferences: savedPrefs,
      blueprint: { ...blueprint, ai_provider: 'preset_instant_switch', generated_at: nowIso },
      trackAssignments: blueprint.track_assignments || [],
      ageProfile: liveFeeds.ageProfile,
      stateUt: liveFeeds.stateUt,
      homeDistrict: liveFeeds.homeDistrict,
      neighboringDistricts: liveFeeds.neighboringDistricts,
      eligibleJobs: liveFeeds.eligibleJobs,
      nearMatchJobs: liveFeeds.nearMatchJobs,
      eligibleExams: liveFeeds.eligibleExams,
      districtRadar: liveFeeds.districtRadar,
      careerBridge: liveFeeds.careerBridge,
      docChecklist: liveFeeds.docChecklist,
      presets: liveFeeds.presets,
      recentQuizAttempts: liveFeeds.recentQuizAttempts,
      closingSoon72hCount: liveFeeds.closingSoon72hCount,
      eligibilityWindow: liveFeeds.eligibilityWindow,
      readinessScore
    });
  }

  if (action === 'delete') {
    const presetId = String(body.preset_id || '').trim();
    if (!presetId) return json({ ok: false, error: 'preset_id is required.' }, 400);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM candidate_preference_presets WHERE id = ? AND candidate_id = ?').bind(presetId, auth.candidateId),
      env.DB.prepare("UPDATE candidate_preferences SET active_preset_id = '' WHERE LOWER(candidate_email) = ? AND active_preset_id = ?").bind(auth.email, presetId)
    ]);
    const presets = await listPresets();
    return json({ ok: true, deleted: true, presets });
  }

  return json({ ok: false, error: `Unknown preset action: ${action}` }, 400);
}

// ---------------------------------------------------------------------------
// POST /api/candidate/doc-toggle (Document Readiness Checklist + Offline Batch Sync)
// ---------------------------------------------------------------------------
export async function handleCandidateDocToggle(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const nowIso = new Date().toISOString();

  const items = Array.isArray(body.items) && body.items.length
    ? body.items.slice(0, 20)
    : (body.doc_key ? [{ doc_key: body.doc_key, checked: body.checked, label_en: body.label_en, label_or: body.label_or }] : []);

  if (!items.length) return json({ ok: false, error: 'doc_key is required.' }, 400);

  const stmts = [];
  for (const it of items) {
    const key = String(it.doc_key || '').trim().slice(0, 64);
    if (!key) continue;
    const def = DEFAULT_DOC_CHECKLIST.find((d) => d.doc_key === key);
    const labelEn = String(it.label_en || def?.label_en || key).slice(0, 140);
    const labelOr = String(it.label_or || def?.label_or || '').slice(0, 160);
    const checked = it.checked ? 1 : 0;
    stmts.push(
      env.DB.prepare(`
        INSERT INTO candidate_doc_checklist (candidate_id, doc_key, label_en, label_or, checked, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(candidate_id, doc_key) DO UPDATE SET
          checked = excluded.checked,
          updated_at = excluded.updated_at
      `).bind(auth.candidateId, key, labelEn, labelOr, checked, nowIso)
    );
  }
  if (stmts.length) await env.DB.batch(stmts);

  const [docChecklist, prefs, bpRow, quizAttempts] = await Promise.all([
    getCandidateDocChecklist(env.DB, auth.candidateId),
    safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]),
    safeFirst(env.DB, 'SELECT daily_roadmap_json FROM candidate_dashboard_blueprints WHERE candidate_id = ?', [auth.candidateId]),
    safeAll(env.DB, 'SELECT id, subject, score, total, created_at FROM candidate_quiz_attempts WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 10', [auth.candidateId])
  ]);
  const readinessScore = computeReadinessScore({
    prefs,
    docChecklist,
    roadmap: safeParseJson(bpRow?.daily_roadmap_json, []),
    quizAttempts
  });

  return json({ ok: true, docChecklist, readinessScore });
}

// ---------------------------------------------------------------------------
// POST /api/candidate/assignment-toggle (v563 Track-Matched Assignments Persistence)
// ---------------------------------------------------------------------------
export async function handleCandidateAssignmentToggle(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const assignmentId = String(body.assignment_id || body.id || '').trim();
  const batchItems = Array.isArray(body.items) ? body.items : null;
  if (!assignmentId && (!batchItems || !batchItems.length)) {
    return json({ ok: false, error: 'assignment_id is required.' }, 400);
  }

  const [bpRow, prefs, docChecklist, quizAttempts] = await Promise.all([
    safeFirst(env.DB, 'SELECT * FROM candidate_dashboard_blueprints WHERE candidate_id = ?', [auth.candidateId]),
    safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]),
    getCandidateDocChecklist(env.DB, auth.candidateId),
    safeAll(env.DB, 'SELECT id, subject, score, total, created_at FROM candidate_quiz_attempts WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 10', [auth.candidateId])
  ]);

  let current = safeParseJson(bpRow?.track_assignments_json, []);
  if (!Array.isArray(current) || !current.length) {
    current = buildDeterministicTrackAssignments({ prefs: prefs || { district: auth.district || 'Khordha' }, liveFeeds: { homeDistrict: prefs?.home_district || auth.district || 'Khordha' } });
  }

  let updatedAssignment = null;
  const updatesMap = new Map();
  if (batchItems && batchItems.length) {
    batchItems.forEach((it) => {
      const k = String(it?.assignment_id || it?.id || '').trim();
      if (k) updatesMap.set(k, Boolean(it.done));
    });
  } else {
    updatesMap.set(assignmentId, body.done !== undefined ? Boolean(body.done) : null);
  }

  const nextAssignments = current.map((item) => {
    const k = String(item.id);
    if (updatesMap.has(k)) {
      const requested = updatesMap.get(k);
      const nextDone = requested === null ? !Boolean(item.done) : Boolean(requested);
      const nextItem = { ...item, done: nextDone };
      if (k === assignmentId) updatedAssignment = nextItem;
      return nextItem;
    }
    return item;
  });

  const nowIso = new Date().toISOString();
  if (bpRow) {
    await env.DB.prepare('UPDATE candidate_dashboard_blueprints SET track_assignments_json = ? WHERE candidate_id = ?')
      .bind(JSON.stringify(nextAssignments), auth.candidateId).run();
  } else {
    await env.DB.prepare(`
      INSERT INTO candidate_dashboard_blueprints (
        candidate_id, track_assignments_json, ai_provider, generated_at
      ) VALUES (?, ?, 'deterministic', ?)
    `).bind(auth.candidateId, JSON.stringify(nextAssignments), nowIso).run().catch(() => {});
  }

  const readinessScore = computeReadinessScore({
    prefs,
    docChecklist,
    roadmap: safeParseJson(bpRow?.daily_roadmap_json, []),
    quizAttempts
  });

  return json({
    ok: true,
    assignment: updatedAssignment,
    trackAssignments: nextAssignments,
    track_assignments: nextAssignments,
    readinessScore
  });
}

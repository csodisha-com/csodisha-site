/**
 * Admin Studio & Public Sync — Student LMS Studio API (v528)
 * Routes:
 *   GET/POST /api/admin/lms-studio   (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/lms-live    (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive companion tables — preserves 100% of Bucket A `candidates` (8+ students)
 * and existing `lms_courses`, `lms_notices`, `lms_assignments`, `lms_resources` rows.
 */
import { requireAdmin } from './ai-providers.js';
import { ensureLmsSchema } from './lms.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const PUBLIC_SWR_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

function json(data, status = 200, headers = NO_STORE_HEADERS) {
  return new Response(JSON.stringify(data), { status, headers });
}

const STARTER_COURSES = [
  {
    id: 'crs_opsc_oas_2026',
    title: 'OPSC OAS Prelims & Mains Foundation',
    title_or: 'OPSC OAS ପ୍ରିଲିମ୍ସ ଓ ମେନ୍ସ ଫାଉଣ୍ଡେସନ୍',
    summary_en: 'Complete Odisha Civil Services Prelims GS-I/CSAT and Mains Odisha Geography, History, Polity & Ethics roadmap.',
    summary_or: 'ଓଡ଼ିଶା ପ୍ରଶାସନିକ ସେବା ପ୍ରିଲିମ୍ସ ଓ ମେନ୍ସ ପାଇଁ ସମ୍ପୂର୍ଣ୍ଣ ଓଡ଼ିଶା ଭୂଗୋଳ, ଇତିହାସ ଓ ରାଜନୀତି ପାଠ୍ୟକ୍ରମ।',
    exam_track: 'OPSC OAS',
    module_label: 'Odisha Geography: River Systems & Soil',
    total_lessons: 24,
    url: '/study-library/',
    sort_order: 10,
    modules: [
      { title_en: 'Module 1: Odisha River Systems, Dams & Physiography', title_or: 'ଅଧ୍ୟାୟ ୧: ଓଡ଼ିଶାର ନଦୀ, ବନ୍ଧ ଓ ଭୂଗୋଳ', url: '/study-library/gk/' },
      { title_en: 'Module 2: Modern Odisha History & Freedom Struggle', title_or: 'ଅଧ୍ୟାୟ ୨: ଆଧୁନିକ ଓଡ଼ିଶା ଇତିହାସ ଓ ସ୍ୱାଧୀନତା ସଂଗ୍ରାମ', url: '/study-library/notes/' },
      { title_en: 'Module 3: Odisha Economy, Budget 2026–27 & Welfare Schemes', title_or: 'ଅଧ୍ୟାୟ ୩: ଓଡ଼ିଶା ଅର୍ଥନୀତି ଓ ବଜେଟ୍ ୨୦୨୬-୨୭', url: '/schemes/' }
    ]
  },
  {
    id: 'crs_ossc_cglre_2026',
    title: 'OSSC CGL & Departmental Cadres Complete Track',
    title_or: 'OSSC CGL ଓ ବିଭାଗୀୟ କ୍ୟାଡର୍ ସମ୍ପୂର୍ଣ୍ଣ ଟ୍ରାକ୍',
    summary_en: 'Speed Arithmetic, Data Interpretation, Logical Reasoning & Computer Awareness tailored for OSSC CGLRE & Departmental multi-shift CBT.',
    summary_or: 'OSSC CGLRE ଓ ବିଭାଗୀୟ CBT ପରୀକ୍ଷା ପାଇଁ ଗଣିତ, ଡାଟା ଇଣ୍ଟରପ୍ରିଟେସନ୍, ଯୁକ୍ତି ଓ କମ୍ପ୍ୟୁଟର୍ ଅଭ୍ୟାସ।',
    exam_track: 'OSSC CGLRE',
    module_label: 'Data Interpretation Practice Set 04',
    total_lessons: 20,
    url: '/study-library/',
    sort_order: 20,
    modules: [
      { title_en: 'Module 1: Percentage, Ratio & Profit-Loss Shortcuts', title_or: 'ଅଧ୍ୟାୟ ୧: ଶତକଡ଼ା, ଅନୁପାତ ଓ ଲାଭ-କ୍ଷତି', url: '/study-library/notes/' },
      { title_en: 'Module 2: Tabular & Bar-Graph Data Interpretation Sets', title_or: 'ଅଧ୍ୟାୟ ୨: ଡାଟା ଇଣ୍ଟରପ୍ରିଟେସନ୍ ଅଭ୍ୟାସ ସେଟ୍', url: '/study-library/pyqs/' }
    ]
  },
  {
    id: 'crs_osssc_cre_2026',
    title: 'OSSSC RI / ARI / Amin / Forest Guard Batch',
    title_or: 'OSSSC RI / ARI / ଅମିନ / ଫରେଷ୍ଟ ଗାର୍ଡ ବ୍ୟାଚ୍',
    summary_en: 'District-cadre OSSSC CRE syllabus coverage across Odia Grammar, English, Mathematics, Computer & Odisha GK.',
    summary_or: 'OSSSC ସମ୍ମିଳିତ ପରୀକ୍ଷା ପାଇଁ ଓଡ଼ିଆ ବ୍ୟାକରଣ, ଗଣିତ, କମ୍ପ୍ୟୁଟର୍ ଓ ଓଡ଼ିଶା ସାଧାରଣ ଜ୍ଞାନ।',
    exam_track: 'OSSSC Combined',
    module_label: 'Odia Grammar: Sandhi & Samasa',
    total_lessons: 18,
    url: '/study-library/',
    sort_order: 30,
    modules: [
      { title_en: 'Module 1: Odia Grammar — Sandhi, Samasa & Karaka', title_or: 'ଅଧ୍ୟାୟ ୧: ଓଡ଼ିଆ ବ୍ୟାକରଣ — ସନ୍ଧି, ସମାସ ଓ କାରକ', url: '/study-library/notes/' },
      { title_en: 'Module 2: 30-District Odisha GK & Static Capsules', title_or: 'ଅଧ୍ୟାୟ ୨: ୩୦ ଜିଲ୍ଲା ଓଡ଼ିଶା GK କ୍ୟାପସୁଲ୍', url: '/study-library/gk/' }
    ]
  },
  {
    id: 'crs_oavs_osstet_2026',
    title: 'OTET / OSSTET / CTET & ITEP Pedagogy Foundation',
    title_or: 'OTET / OSSTET / CTET ଓ ITEP ଶିକ୍ଷା ବିଜ୍ଞାନ ଫାଉଣ୍ଡେସନ୍',
    summary_en: 'Child Development, School Pedagogy, NEP 2020 and Odia/English language drills for Odisha teaching & ITEP aspirants.',
    summary_or: 'ଓଡ଼ିଶା ଶିକ୍ଷକ ନିଯୁକ୍ତି ଓ ITEP ପାଇଁ ଶିଶୁ ବିକାଶ, ଶିକ୍ଷାଦାନ ବିଜ୍ଞାନ ଓ ଓଡ଼ିଆ ବ୍ୟାକରଣ।',
    exam_track: 'OAVS / Teaching',
    module_label: 'NEP 2020 & Assessment Pedagogy',
    total_lessons: 16,
    url: '/study-library/school/',
    sort_order: 40,
    modules: [
      { title_en: 'Module 1: Child Development & Inclusive Classroom Pedagogy', title_or: 'ଅଧ୍ୟାୟ ୧: ଶିଶୁ ବିକାଶ ଓ ଶିକ୍ଷାଦାନ ପଦ୍ଧତି', url: '/study-library/school/' },
      { title_en: 'Module 2: OTET & OSSTET Previous Year Paper Solutions', title_or: 'ଅଧ୍ୟାୟ ୨: OTET ଓ OSSTET ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନପତ୍ର ସମାଧାନ', url: '/study-library/pyqs/' }
    ]
  }
];

const STARTER_NOTICES = [
  {
    id: 'ntc_opsc_prelims_2026',
    title: 'OPSC Civil Services Prelims Exam Schedule Update',
    title_or: 'OPSC ସିଭିଲ୍ ସର୍ଭିସେସ୍ ପ୍ରିଲିମ୍ସ ପରୀକ୍ଷା ସୂଚୀ ଅପଡେଟ୍',
    body: 'Verify your district exam centre allocation and reporting window directly on opsc.gov.in before downloading the final admission certificate.',
    category: 'Exam',
    exam_track: 'OPSC OAS',
    district: 'All Odisha',
    publish_date: '2026-12-01',
    link_url: '/exam-updates/'
  },
  {
    id: 'ntc_scholarship_2026',
    title: 'Odisha Post-Matric & State Scholarship Portal Verification',
    title_or: 'ଓଡ଼ିଶା ପୋଷ୍ଟ-ମ୍ୟାଟ୍ରିକ୍ ଓ ରାଜ୍ୟ ଛାତ୍ରବୃତ୍ତି ପୋର୍ଟାଲ୍ ଯାଞ୍ଚ',
    body: 'Ensure Aadhaar-NPCI DBT seeding is active with your bank branch before the institution-level verification cutoff on scholarship.odisha.gov.in.',
    category: 'Scheme',
    exam_track: 'OPSC · OSSC · OSSSC',
    district: 'All Odisha',
    publish_date: '2026-12-04',
    link_url: '/schemes/'
  },
  {
    id: 'ntc_osssc_admit_2026',
    title: 'OSSSC Combined Recruitment Admit Card Notice',
    title_or: 'OSSSC ସମ୍ମିଳିତ ନିଯୁକ୍ତି ଆଡମିଟ୍ କାର୍ଡ ବିଜ୍ଞପ୍ତି',
    body: 'Download your OSSSC CRE admission letter from osssc.gov.in using your Registration ID and keep two passport photos ready.',
    category: 'Job',
    exam_track: 'OSSSC Combined',
    district: 'All Odisha',
    publish_date: '2026-12-07',
    link_url: '/jobs/'
  }
];

const STARTER_ASSIGNMENTS = [
  {
    id: 'asg_odisha_rivers_2026',
    title: 'Complete Odisha Rivers & Dams Revision Sheet',
    title_or: 'ଓଡ଼ିଶାର ନଦୀ ଓ ବନ୍ଧ ପୁନରାବୃତ୍ତି ଶିଟ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ',
    due_date: '2026-12-01',
    event_type: 'assignment',
    exam_track: 'OPSC OAS',
    link_url: '/study-library/gk/'
  },
  {
    id: 'asg_ossc_quant_pyq_2026',
    title: 'Solve 25 OSSC CGL Quantitative PYQs',
    title_or: '୨୫ଟି OSSC CGL ଗଣିତ PYQ ସମାଧାନ କରନ୍ତୁ',
    due_date: '2026-12-02',
    event_type: 'assignment',
    exam_track: 'OSSC CGLRE',
    link_url: '/study-library/pyqs/'
  },
  {
    id: 'asg_odia_grammar_2026',
    title: 'Review Odia Grammar Mock Mistakes',
    title_or: 'ଓଡ଼ିଆ ବ୍ୟାକରଣ ମକ୍ ଟେଷ୍ଟ ତ୍ରୁଟି ସମୀକ୍ଷା କରନ୍ତୁ',
    due_date: '2026-12-05',
    event_type: 'deadline',
    exam_track: 'OSSSC Combined',
    link_url: '/study-library/notes/'
  }
];

const STARTER_RESOURCES = [
  {
    id: 'res_odisha_geo_pdf_2026',
    title: 'Odisha Geography & River Systems Capsule PDF',
    title_or: 'ଓଡ଼ିଶା ଭୂଗୋଳ ଓ ନଦୀ ପ୍ରଣାଳୀ କ୍ୟାପସୁଲ୍ PDF',
    resource_type: 'ebook',
    subject: 'Odisha GK',
    exam_track: 'OPSC OAS',
    duration_marks: 'PDF · 2.4 MB',
    url: '/study-library/gk/',
    pdf_size_label: '2.4 MB',
    questions: []
  },
  {
    id: 'res_ossc_cgl_mock1_2026',
    title: 'OSSC CGL Prelims Full Mock Test #1',
    title_or: 'OSSC CGL ପ୍ରିଲିମ୍ସ ସମ୍ପୂର୍ଣ୍ଣ ମକ୍ ଟେଷ୍ଟ #୧',
    resource_type: 'test',
    subject: 'Quantitative & Reasoning',
    exam_track: 'OSSC CGLRE',
    duration_marks: '60 min · -0.25 neg',
    url: '/study-library/pyqs/',
    duration_minutes: 60,
    negative_marking: 0.25,
    pass_percent: 45,
    questions: [
      {
        q_en: 'Which river is known as the longest river flowing through Odisha?',
        q_or: 'ଓଡ଼ିଶା ଦେଇ ପ୍ରବାହିତ ହେଉଥିବା ଦୀର୍ଘତମ ନଦୀ କିଏ?',
        opts: ['Mahanadi', 'Brahmani', 'Baitarani', 'Subarnarekha'],
        ans: 0,
        exp: 'The Mahanadi flows about 494 km inside Odisha and feeds Hirakud Dam.'
      },
      {
        q_en: 'If a train covers 180 km in 3 hours, what is its speed in m/s?',
        q_or: 'ଯଦି ଏକ ଟ୍ରେନ୍ ୩ ଘଣ୍ଟାରେ ୧୮୦ କିମି ଯାଏ, ତେବେ ଏହାର ବେଗ m/s ରେ କେତେ?',
        opts: ['15 m/s', '16.67 m/s', '18 m/s', '20 m/s'],
        ans: 1,
        exp: '60 km/h × (5/18) = 16.67 m/s.'
      }
    ]
  },
  {
    id: 'res_odia_grammar_test_2026',
    title: 'Odia Grammar & Comprehension Sectional Test',
    title_or: 'ଓଡ଼ିଆ ବ୍ୟାକରଣ ଓ ବୋଧଗମ୍ୟତା ବିଭାଗୀୟ ଟେଷ୍ଟ',
    resource_type: 'test',
    subject: 'Odia Grammar',
    exam_track: 'OSSSC Combined',
    duration_marks: '30 min · -0.25 neg',
    url: '/study-library/notes/',
    duration_minutes: 30,
    negative_marking: 0.25,
    pass_percent: 40,
    questions: [
      {
        q_en: 'Identify the correct Sandhi of "ବିଦ୍ୟା + ଆଳୟ":',
        q_or: '"ବିଦ୍ୟା + ଆଳୟ" ର ସଠିକ୍ ସନ୍ଧି କ’ଣ ହେବ?',
        opts: ['ବିଦ୍ୟାଳୟ', 'ବିଦ୍ୟଳୟ', 'ବିଦ୍ୟାଆଳୟ', 'ବିଦ୍ୟୟ'],
        ans: 0,
        exp: 'ଆ + ଆ = ଆ (ସ୍ୱର ସନ୍ଧି) -> ବିଦ୍ୟାଳୟ।'
      }
    ]
  }
];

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

function safeUrl(raw, fallback = '/study-library/') {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  if (/^(javascript|data|vbscript)\s*:/i.test(s)) return fallback;
  if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 500);
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString().slice(0, 500);
  } catch {}
  return fallback;
}

function computeEnOrParity(titleOr, extraOr) {
  const hasOr = /[\u0B00-\u0B7F]/.test(`${titleOr || ''} ${extraOr || ''}`);
  return hasOr ? 'bilingual' : 'en_only';
}

function isValidHeadline(raw) {
  const s = String(raw || '').trim();
  if (s.length < 3) return false;
  if (/^(\d{4}-\d{2}-\d{2}|-+|n\/a|null|undefined)$/i.test(s)) return false;
  return true;
}

async function probeHttpStatus(rawUrl, origin) {
  const s = String(rawUrl || '').trim();
  if (!s) return { url: '', ok: false, status: 0, latencyMs: 0 };
  const target = s.startsWith('/') ? `${origin}${s}` : s;
  if (!/^https?:\/\//i.test(target)) return { url: s, ok: false, status: 0, latencyMs: 0 };
  const t0 = Date.now();
  const runProbe = async (method) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    try {
      const resp = await fetch(target, { method, redirect: 'follow', signal: ctrl.signal });
      clearTimeout(timer);
      return resp.status;
    } catch {
      clearTimeout(timer);
      return 0;
    }
  };
  let status = await runProbe('HEAD');
  if (status === 0 || status === 405 || status === 403 || status === 501) {
    const getSt = await runProbe('GET');
    if (getSt > 0) status = getSt;
  }
  const latencyMs = Math.max(1, Date.now() - t0);
  return { url: target, ok: status >= 200 && status < 400, status, latencyMs };
}

let studioReady = null;
export async function ensureLmsStudioSchema(env) {
  const db = env && env.DB ? env.DB : env;
  if (!db) return;
  await ensureLmsSchema({ DB: db });
  if (!studioReady) {
    studioReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS lms_studio_meta (
          item_kind TEXT NOT NULL,
          item_key TEXT NOT NULL,
          exam_track TEXT DEFAULT 'OPSC · OSSC · OSSSC',
          category_tag TEXT DEFAULT 'Exam',
          calendar_dot_type TEXT DEFAULT 'assignment',
          syllabus_modules_json TEXT DEFAULT '[]',
          negative_marking REAL DEFAULT 0.25,
          duration_minutes INTEGER DEFAULT 30,
          pass_percent INTEGER DEFAULT 40,
          questions_json TEXT DEFAULT '[]',
          pdf_url TEXT DEFAULT '',
          pdf_size_label TEXT DEFAULT '',
          target_district TEXT DEFAULT 'All Odisha',
          summary_en TEXT DEFAULT '',
          summary_or TEXT DEFAULT '',
          expiry_date TEXT DEFAULT '',
          is_pinned INTEGER DEFAULT 0,
          deleted_at TEXT DEFAULT '',
          updated_at TEXT,
          PRIMARY KEY (item_kind, item_key)
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS lms_revisions (
          id TEXT PRIMARY KEY,
          entity_kind TEXT NOT NULL,
          entity_key TEXT NOT NULL,
          label TEXT NOT NULL,
          snapshot_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS lms_student_meta (
          student_id TEXT PRIMARY KEY,
          exam_track TEXT DEFAULT '',
          cohort_status TEXT DEFAULT 'active',
          mentor_remark TEXT DEFAULT '',
          updated_at TEXT NOT NULL
        )`)
      ]);

      try { await db.prepare("ALTER TABLE lms_studio_meta ADD COLUMN summary_en TEXT DEFAULT ''").run(); } catch {}
      try { await db.prepare("ALTER TABLE lms_studio_meta ADD COLUMN summary_or TEXT DEFAULT ''").run(); } catch {}
      try { await db.prepare("ALTER TABLE lms_studio_meta ADD COLUMN expiry_date TEXT DEFAULT ''").run(); } catch {}

      // Idempotently seed starter 1:1 Student Dashboard records ONLY when tables are empty
      const nowIso = new Date().toISOString();
      const [cCnt, nCnt, aCnt, rCnt] = await Promise.all([
        safeFirst(db, 'SELECT COUNT(*) AS n FROM lms_courses'),
        safeFirst(db, 'SELECT COUNT(*) AS n FROM lms_notices'),
        safeFirst(db, 'SELECT COUNT(*) AS n FROM lms_assignments'),
        safeFirst(db, 'SELECT COUNT(*) AS n FROM lms_resources')
      ]);

      const stmts = [];
      if (Number(cCnt?.n || 0) === 0) {
        for (const c of STARTER_COURSES) {
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_courses (id, title, title_or, exam_track, module_label, total_lessons, url, status, sort_order, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
          `).bind(c.id, c.title, c.title_or, c.exam_track, c.module_label, c.total_lessons, c.url, c.sort_order, nowIso));
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_studio_meta (item_kind, item_key, exam_track, syllabus_modules_json, summary_en, summary_or, is_pinned, deleted_at, updated_at)
            VALUES ('course', ?, ?, ?, ?, ?, 0, '', ?)
          `).bind(c.id, c.exam_track, JSON.stringify(c.modules), c.summary_en, c.summary_or, nowIso));
        }
      }
      if (Number(nCnt?.n || 0) === 0) {
        for (const n of STARTER_NOTICES) {
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_notices (id, title, title_or, body, category, exam_track, district, publish_date, link_url, status, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
          `).bind(n.id, n.title, n.title_or, n.body, n.category, n.exam_track, n.district, n.publish_date, n.link_url, nowIso));
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_studio_meta (item_kind, item_key, exam_track, category_tag, target_district, is_pinned, deleted_at, updated_at)
            VALUES ('notice', ?, ?, ?, ?, 0, '', ?)
          `).bind(n.id, n.exam_track, n.category, n.district, nowIso));
        }
      }
      if (Number(aCnt?.n || 0) === 0) {
        for (const a of STARTER_ASSIGNMENTS) {
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_assignments (id, title, title_or, due_date, event_type, exam_track, link_url, status, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?)
          `).bind(a.id, a.title, a.title_or, a.due_date, a.event_type, a.exam_track, a.link_url, nowIso));
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_studio_meta (item_kind, item_key, exam_track, calendar_dot_type, is_pinned, deleted_at, updated_at)
            VALUES ('assignment', ?, ?, ?, 0, '', ?)
          `).bind(a.id, a.exam_track, a.event_type, nowIso));
        }
      }
      if (Number(rCnt?.n || 0) === 0) {
        for (const r of STARTER_RESOURCES) {
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_resources (id, title, title_or, resource_type, subject, exam_track, duration_marks, url, status, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
          `).bind(r.id, r.title, r.title_or, r.resource_type, r.subject, r.exam_track, r.duration_marks, r.url, nowIso));
          stmts.push(db.prepare(`
            INSERT OR IGNORE INTO lms_studio_meta (
              item_kind, item_key, exam_track, negative_marking, duration_minutes, pass_percent,
              questions_json, pdf_url, pdf_size_label, is_pinned, deleted_at, updated_at
            ) VALUES ('resource', ?, ?, ?, ?, ?, ?, ?, ?, 0, '', ?)
          `).bind(
            r.id, r.exam_track, Number(r.negative_marking ?? 0.25), Number(r.duration_minutes || 30),
            Number(r.pass_percent || 40), JSON.stringify(r.questions || []),
            r.resource_type !== 'test' ? r.url : '', r.pdf_size_label || '', nowIso
          ));
        }
      }
      if (stmts.length) await db.batch(stmts);
    })().catch((e) => { studioReady = null; throw e; });
  }
  return studioReady;
}

async function saveLmsRevision(db, entityKind, entityKey, label, snapshot) {
  if (!db || !entityKey) return;
  const id = `lrev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO lms_revisions (id, entity_kind, entity_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, String(entityKind), String(entityKey), String(label || 'Saved').slice(0, 140), JSON.stringify(snapshot || {}), nowIso)
    .run().catch(() => {});
  await db.prepare(`
    DELETE FROM lms_revisions
    WHERE entity_kind = ? AND entity_key = ? AND id NOT IN (
      SELECT id FROM lms_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(entityKind), String(entityKey), String(entityKind), String(entityKey)).run().catch(() => {});
}

export async function loadHydratedLms(db) {
  await ensureLmsStudioSchema(db);
  const [cRows, nRows, aRows, rRows, metaRows, candRows, stMetaRows, studyGuides, studyNotes, r2Media] = await Promise.all([
    safeAll(db, 'SELECT * FROM lms_courses ORDER BY sort_order ASC, updated_at DESC LIMIT 120'),
    safeAll(db, 'SELECT * FROM lms_notices ORDER BY publish_date DESC, updated_at DESC LIMIT 120'),
    safeAll(db, 'SELECT * FROM lms_assignments ORDER BY due_date ASC, updated_at DESC LIMIT 120'),
    safeAll(db, 'SELECT * FROM lms_resources ORDER BY updated_at DESC LIMIT 150'),
    safeAll(db, 'SELECT * FROM lms_studio_meta'),
    safeAll(db, 'SELECT * FROM candidates ORDER BY rowid DESC LIMIT 300'),
    safeAll(db, 'SELECT * FROM lms_student_meta'),
    safeAll(db, "SELECT id, slug, title_en, title_or, category, pdf_url, updated_at FROM informative_guides WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 50"),
    safeAll(db, "SELECT id, slug, title_en, title_or, category_slug, subcategory_slug, pdf_url, updated_at FROM study_notes WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 50"),
    safeAll(db, "SELECT id, title, file_url, mime_type, file_size, created_at FROM media_files WHERE deleted_at IS NULL AND (mime_type LIKE '%pdf%' OR file_url LIKE '%.pdf') ORDER BY created_at DESC LIMIT 30")
  ]);

  const combinedStudyCatalog = [
    ...studyGuides.map((g) => ({
      id: `guide:${g.id}`,
      raw_id: String(g.id),
      source: 'Study Guide',
      title_en: String(g.title_en || '').trim(),
      title_or: String(g.title_or || '').trim(),
      category: String(g.category || 'Study Notes'),
      url: g.pdf_url ? safeUrl(g.pdf_url, '/study-library/') : `/study-library/?slug=${encodeURIComponent(g.slug || g.id)}`,
      updated_at: String(g.updated_at || '')
    })),
    ...studyNotes.map((n) => ({
      id: `note:${n.id}`,
      raw_id: String(n.id),
      source: 'Study Note',
      title_en: String(n.title_en || '').trim(),
      title_or: String(n.title_or || '').trim(),
      category: String(n.category_slug || 'Study Library'),
      url: n.pdf_url ? safeUrl(n.pdf_url, '/study-library/') : `/study-library/${encodeURIComponent(n.category_slug || 'notes')}/${encodeURIComponent(n.slug || n.id)}/`,
      updated_at: String(n.updated_at || '')
    })),
    ...r2Media.map((m) => ({
      id: `r2:${m.id}`,
      raw_id: String(m.id),
      source: 'R2 PDF Pack',
      title_en: String(m.title || 'R2 Study PDF').trim(),
      title_or: '',
      category: 'R2 Ebook PDF',
      url: safeUrl(m.file_url, '/study-library/'),
      updated_at: String(m.created_at || '')
    }))
  ].filter((x) => isValidHeadline(x.title_en));

  const metaMap = new Map();
  for (const m of metaRows) metaMap.set(`${m.item_kind}:${m.item_key}`, m);
  const stMetaMap = new Map();
  for (const sm of stMetaRows) stMetaMap.set(String(sm.student_id), sm);

  const courses = [];
  const notices = [];
  const assignments = [];
  const resources = [];
  const trashedItems = [];

  for (const c of cRows) {
    const m = metaMap.get(`course:${c.id}`) || {};
    const deletedAt = String(m.deleted_at || '').trim();
    const item = {
      item_kind: 'course',
      id: String(c.id),
      title: String(c.title || '').trim(),
      title_or: String(c.title_or || '').trim(),
      summary_en: String(m.summary_en || ''),
      summary_or: String(m.summary_or || ''),
      exam_track: String(m.exam_track || c.exam_track || 'OPSC · OSSC · OSSSC'),
      module_label: String(c.module_label || ''),
      total_lessons: Number(c.total_lessons || 12),
      url: String(c.url || '/study-library/'),
      status: deletedAt ? 'trashed' : String(c.status || 'published'),
      sort_order: Number(c.sort_order || 0),
      is_pinned: Number(m.is_pinned || 0),
      syllabus_modules: parseJson(m.syllabus_modules_json, []),
      enOrParity: computeEnOrParity(c.title_or, m.summary_or),
      deleted_at: deletedAt,
      updated_at: String(m.updated_at || c.updated_at || '')
    };
    if (!item.title) continue;
    if (deletedAt) trashedItems.push(item);
    else courses.push(item);
  }

  for (const n of nRows) {
    const m = metaMap.get(`notice:${n.id}`) || {};
    const deletedAt = String(m.deleted_at || '').trim();
    const item = {
      item_kind: 'notice',
      id: String(n.id),
      title: String(n.title || '').trim(),
      title_or: String(n.title_or || '').trim(),
      body: String(n.body || ''),
      body_or: String(m.summary_or || ''),
      category: String(m.category_tag || n.category || 'Exam'),
      exam_track: String(m.exam_track || n.exam_track || 'OPSC · OSSC · OSSSC'),
      district: String(m.target_district || n.district || 'All Odisha'),
      publish_date: String(n.publish_date || '').slice(0, 10),
      expiry_date: String(m.expiry_date || ''),
      link_url: String(n.link_url || '/exam-updates/'),
      status: deletedAt ? 'trashed' : String(n.status || 'published'),
      is_pinned: Number(m.is_pinned || 0),
      enOrParity: computeEnOrParity(n.title_or, m.summary_or),
      deleted_at: deletedAt,
      updated_at: String(m.updated_at || n.updated_at || '')
    };
    if (!isValidHeadline(item.title)) continue;
    if (deletedAt) trashedItems.push(item);
    else notices.push(item);
  }

  for (const a of aRows) {
    const m = metaMap.get(`assignment:${a.id}`) || {};
    const deletedAt = String(m.deleted_at || '').trim();
    const item = {
      item_kind: 'assignment',
      id: String(a.id),
      title: String(a.title || '').trim(),
      title_or: String(a.title_or || '').trim(),
      instructions_en: String(m.summary_en || ''),
      instructions_or: String(m.summary_or || ''),
      due_date: String(a.due_date || '').slice(0, 10),
      event_type: String(m.calendar_dot_type || a.event_type || 'assignment'),
      calendar_dot_type: String(m.calendar_dot_type || a.event_type || 'assignment'),
      exam_track: String(m.exam_track || a.exam_track || 'OPSC · OSSC · OSSSC'),
      link_url: String(a.link_url || '/study-library/'),
      status: deletedAt ? 'trashed' : String(a.status || 'published'),
      is_pinned: Number(m.is_pinned || 0),
      enOrParity: computeEnOrParity(a.title_or, m.summary_or),
      deleted_at: deletedAt,
      updated_at: String(m.updated_at || a.updated_at || '')
    };
    if (!item.title) continue;
    if (deletedAt) trashedItems.push(item);
    else assignments.push(item);
  }

  for (const r of rRows) {
    const m = metaMap.get(`resource:${r.id}`) || {};
    const deletedAt = String(m.deleted_at || '').trim();
    const item = {
      item_kind: 'resource',
      id: String(r.id),
      title: String(r.title || '').trim(),
      title_or: String(r.title_or || '').trim(),
      resource_type: String(r.resource_type || 'ebook'),
      subject: String(r.subject || 'General Studies'),
      exam_track: String(m.exam_track || r.exam_track || 'OPSC · OSSC · OSSSC'),
      duration_marks: String(r.duration_marks || ''),
      url: String(m.pdf_url || r.url || '/study-library/'),
      pdf_url: String(m.pdf_url || (r.resource_type !== 'test' ? r.url : '') || ''),
      pdf_size_label: String(m.pdf_size_label || ''),
      duration_minutes: Number(m.duration_minutes || 30),
      negative_marking: Number(m.negative_marking ?? 0.25),
      pass_percent: Number(m.pass_percent || 40),
      questions: parseJson(m.questions_json, []),
      status: deletedAt ? 'trashed' : String(r.status || 'published'),
      is_pinned: Number(m.is_pinned || 0),
      enOrParity: computeEnOrParity(r.title_or, ''),
      deleted_at: deletedAt,
      updated_at: String(m.updated_at || r.updated_at || '')
    };
    if (!item.title) continue;
    if (deletedAt) trashedItems.push(item);
    else resources.push(item);
  }

  const students = candRows.map((st) => {
    const sm = stMetaMap.get(String(st.id)) || {};
    return {
      id: String(st.id),
      full_name: String(st.full_name || st.name || 'Odisha Aspirant'),
      email: String(st.email || ''),
      phone: String(st.phone || ''),
      district: String(st.district || 'Khordha'),
      exam_track: String(sm.exam_track || st.target_streams || 'OPSC · OSSC · OSSSC'),
      cohort_status: String(sm.cohort_status || 'active'),
      mentor_remark: String(sm.mentor_remark || ''),
      active_courses: courses.filter((c) => c.status === 'published').length,
      test_attempts: Number(st.tests_taken || 0),
      avg_score: Number(st.avg_score || 0),
      last_active: String(st.last_login_at || st.updated_at || st.created_at || '')
    };
  });

  const allContent = [].concat(courses, notices, assignments, resources);
  const missingOdia = allContent.filter((x) => x.enOrParity !== 'bilingual').length;

  return { courses, notices, assignments, resources, trashedItems, students, studyGuides: combinedStudyCatalog, missingOdia };
}

// ============================================================================
// PUBLIC ENDPOINT: GET /api/public/lms-live (+ ?preview=draft for admins)
// ============================================================================
export async function handlePublicLmsLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_SWR_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405, PUBLIC_SWR_HEADERS);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500, NO_STORE_HEADERS);

  const url = new URL(request.url);
  const wantDraft = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantDraft) {
    try {
      const actor = await requireAdmin(request, env);
      if (actor) isAdminPreview = true;
    } catch {
      isAdminPreview = false;
    }
  }

  const hydrated = await loadHydratedLms(env.DB);
  const isVis = (x) => isAdminPreview || x.status === 'published';

  const courses = hydrated.courses.filter(isVis);
  const notices = hydrated.notices.filter(isVis);
  const assignments = hydrated.assignments.filter(isVis);
  const resources = hydrated.resources.filter(isVis);

  return json({
    ok: true,
    previewMode: isAdminPreview ? 'draft' : 'live',
    courses,
    notices,
    assignments,
    resources,
    counts: {
      courses: courses.length,
      notices: notices.length,
      assignments: assignments.length,
      resources: resources.length
    },
    syncedAt: new Date().toISOString()
  }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

// ============================================================================
// ADMIN ENDPOINT: GET & POST /api/admin/lms-studio
// ============================================================================
export async function handleAdminLmsStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureLmsStudioSchema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const entityKind = String(url.searchParams.get('entityKind') || '').trim();
    const entityKey = String(url.searchParams.get('entityKey') || '').trim();
    const [hydrated, revisions] = await Promise.all([
      loadHydratedLms(env.DB),
      entityKind && entityKey
        ? safeAll(env.DB, 'SELECT id, entity_kind, entity_key, label, created_at FROM lms_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5', [entityKind, entityKey])
        : Promise.resolve([])
    ]);

    const publishedCourses = hydrated.courses.filter((c) => c.status === 'published').length;
    const activeNotices = hydrated.notices.filter((n) => n.status === 'published').length;
    const activeAssignments = hydrated.assignments.filter((a) => a.status === 'published').length;
    const activeResources = hydrated.resources.filter((r) => r.status === 'published').length;

    const kpis = {
      registeredStudents: hydrated.students.length,
      publishedCourses,
      activeNotices,
      assignmentsAndCalendar: activeAssignments,
      ebooksAndMockTests: activeResources,
      missingOdia: hydrated.missingOdia,
      totalPublishedLms: publishedCourses + activeNotices + activeAssignments + activeResources
    };

    const reportTelemetry = {
      totalStudents: hydrated.students.length,
      activeStudents: hydrated.students.filter((s) => s.cohort_status === 'active').length,
      totalMockTests: hydrated.resources.filter((r) => r.resource_type === 'test').length,
      totalEbooks: hydrated.resources.filter((r) => r.resource_type !== 'test').length
    };

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      reportTelemetry,
      courses: hydrated.courses,
      notices: hydrated.notices,
      assignments: hydrated.assignments,
      resources: hydrated.resources,
      students: hydrated.students,
      studyGuides: hydrated.studyGuides,
      trashedItems: hydrated.trashedItems,
      revisions
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    const purge = () => invalidateAllPublicCaches(request, [
      '/candidate-hub/', '/student-dashboard/', '/api/public/lms-live', '/api/candidate/lms-feed'
    ]).catch(() => {});

    // 1. SAVE COURSE
    if (action === 'save_course') {
      const c = body.course || body;
      const title = String(c.title || c.title_en || '').trim();
      if (title.length < 3) return json({ ok: false, error: 'Course title is required (min 3 characters).' }, 400);
      const id = String(c.id || `crs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const prev = await safeFirst(env.DB, 'SELECT * FROM lms_courses WHERE id = ?', [id]);
      const prevMeta = await safeFirst(env.DB, "SELECT * FROM lms_studio_meta WHERE item_kind = 'course' AND item_key = ?", [id]);
      if (prev) await saveLmsRevision(env.DB, 'course', id, 'Saved Course & Syllabus', { row: prev, meta: prevMeta });

      const status = c.status === 'draft' ? 'draft' : 'published';
      const modules = Array.isArray(c.syllabus_modules) ? c.syllabus_modules : parseJson(c.syllabus_modules_json, []);
      await env.DB.prepare(`
        INSERT INTO lms_courses (id, title, title_or, exam_track, module_label, total_lessons, url, status, sort_order, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title, title_or = excluded.title_or, exam_track = excluded.exam_track,
          module_label = excluded.module_label, total_lessons = excluded.total_lessons, url = excluded.url,
          status = excluded.status, sort_order = excluded.sort_order, updated_at = excluded.updated_at
      `).bind(
        id, title.slice(0, 180), String(c.title_or || '').slice(0, 180),
        String(c.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), String(c.module_label || c.current_module_label || '').slice(0, 160),
        Number(c.total_lessons || Math.max(1, modules.length * 4) || 12), safeUrl(c.url || c.course_url, '/study-library/'),
        status, Number(c.sort_order || 50), nowIso
      ).run();

      await env.DB.prepare(`
        INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, syllabus_modules_json, summary_en, summary_or, is_pinned, deleted_at, updated_at)
        VALUES ('course', ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_kind, item_key) DO UPDATE SET
          exam_track = excluded.exam_track, syllabus_modules_json = excluded.syllabus_modules_json,
          summary_en = excluded.summary_en, summary_or = excluded.summary_or, is_pinned = excluded.is_pinned,
          deleted_at = '', updated_at = excluded.updated_at
      `).bind(
        id, String(c.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), JSON.stringify(modules),
        String(c.summary_en || '').slice(0, 1000), String(c.summary_or || '').slice(0, 1000), c.is_pinned ? 1 : 0, nowIso
      ).run();

      await purge();
      return json({ ok: true, id });
    }

    // 2. IMPORT FROM STUDY LIBRARY (v553 — listOnly or multi-select import into Materials/Ebooks or Courses)
    if (action === 'import_from_study_library') {
      const hydrated = await loadHydratedLms(env.DB);
      const catalog = hydrated.studyGuides || [];
      if (body.listOnly === true) {
        return json({ ok: true, items: catalog });
      }
      const selectedIds = Array.isArray(body.guideIds) ? body.guideIds.map(String).filter(Boolean).slice(0, 30) : [];
      const targetKind = body.targetKind === 'course' ? 'course' : 'resource';
      const chosen = selectedIds.length
        ? catalog.filter((item) => selectedIds.includes(item.id) || selectedIds.includes(item.raw_id))
        : catalog.slice(0, 3);
      let imported = 0;
      for (const g of chosen) {
        if (targetKind === 'course') {
          const cid = `crs_sl_${String(g.raw_id || g.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)}`;
          await env.DB.prepare(`
            INSERT OR REPLACE INTO lms_courses (id, title, title_or, exam_track, module_label, total_lessons, url, status, sort_order, updated_at)
            VALUES (?, ?, ?, 'OPSC · OSSC · OSSSC', ?, 12, ?, 'published', 60, ?)
          `).bind(cid, g.title_en.slice(0, 180), (g.title_or || '').slice(0, 180), g.category.slice(0, 120), g.url, nowIso).run();
          await env.DB.prepare(`
            INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, syllabus_modules_json, summary_en, deleted_at, updated_at)
            VALUES ('course', ?, 'OPSC · OSSC · OSSSC', ?, ?, '', ?)
            ON CONFLICT(item_kind, item_key) DO UPDATE SET deleted_at = '', updated_at = excluded.updated_at
          `).bind(cid, JSON.stringify([{ title_en: g.title_en, title_or: g.title_or || '', url: g.url }]), `Imported from Study Library (${g.source}).`, nowIso).run();
        } else {
          const rid = `res_sl_${String(g.raw_id || g.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)}`;
          await env.DB.prepare(`
            INSERT OR REPLACE INTO lms_resources (id, title, title_or, resource_type, subject, exam_track, duration_marks, url, status, updated_at)
            VALUES (?, ?, ?, 'ebook', ?, 'OPSC · OSSC · OSSSC', 'Study Library Sync', ?, 'published', ?)
          `).bind(rid, g.title_en.slice(0, 180), (g.title_or || '').slice(0, 180), g.category.slice(0, 60), g.url, nowIso).run();
          await env.DB.prepare(`
            INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, pdf_url, pdf_size_label, deleted_at, updated_at)
            VALUES ('resource', ?, 'OPSC · OSSC · OSSSC', ?, ?, '', ?)
            ON CONFLICT(item_kind, item_key) DO UPDATE SET pdf_url = excluded.pdf_url, deleted_at = '', updated_at = excluded.updated_at
          `).bind(rid, g.url, g.source || 'Study Library PDF', nowIso).run();
        }
        imported++;
      }
      await purge();
      return json({ ok: true, imported, targetKind });
    }

    // 2b. SEED 4 CORE ODISHA COHORT COURSES (v553 — strictly only when active Published Courses == 0; preserves Trash Bin)
    if (action === 'seed_starter_courses') {
      const hydrated = await loadHydratedLms(env.DB);
      const publishedCount = hydrated.courses.filter((c) => c.status === 'published').length;
      if (publishedCount > 0) {
        return json({
          ok: false,
          error: `Active published courses already exist (${publishedCount}). Starter seeder only runs when Published Courses is 0.`
        }, 409);
      }
      let seeded = 0;
      for (const c of STARTER_COURSES) {
        await env.DB.prepare(`
          INSERT OR REPLACE INTO lms_courses (id, title, title_or, exam_track, module_label, total_lessons, url, status, sort_order, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
        `).bind(c.id, c.title, c.title_or, c.exam_track, c.module_label, c.total_lessons, c.url, c.sort_order, nowIso).run();
        await env.DB.prepare(`
          INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, syllabus_modules_json, summary_en, summary_or, is_pinned, deleted_at, updated_at)
          VALUES ('course', ?, ?, ?, ?, ?, 0, '', ?)
          ON CONFLICT(item_kind, item_key) DO UPDATE SET
            exam_track = excluded.exam_track, syllabus_modules_json = excluded.syllabus_modules_json,
            summary_en = excluded.summary_en, summary_or = excluded.summary_or, deleted_at = '', updated_at = excluded.updated_at
        `).bind(c.id, c.exam_track, JSON.stringify(c.modules), c.summary_en, c.summary_or, nowIso).run();
        seeded++;
      }
      await purge();
      return json({ ok: true, seeded, message: `Seeded ${seeded} flagship bilingual Odisha cohort courses.` });
    }

    // 2c. $0 AI GENERATE COURSE SYLLABUS, WEEKLY ASSIGNMENTS & 10-MCQ MOCK TEST (v553)
    if (action === 'generate_course_pack') {
      const topic = String(body.title || body.topic || 'OPSC / OSSC Odisha Exam Track').trim();
      const examTrack = String(body.exam_track || 'OPSC · OSSC · OSSSC').trim();
      const negMark = Number(body.negative_marking ?? 0.25);

      const systemPrompt = [
        'You are the Chief Curriculum Designer for Common Sense Odisha Student LMS (csodisha.com).',
        'Generate a complete bilingual (English + Odia Unicode script) cohort pack for Odisha competitive exams.',
        'Include: title_en, title_or, summary_en, summary_or, 5 syllabus_modules [{title_en,title_or,url}], 3 weekly assignments [{title,title_or,due_offset_days,calendar_dot_type}], and 10 high-yield Odisha exam MCQ questions [{q_en,q_or,opts:[4 strings],ans:0-3,exp}].',
        'Return STRICT JSON ONLY.'
      ].join(' ');
      const userPrompt = `Course Title / Focus: ${topic}\nExam Track: ${examTrack}\nNegative Marking: -${negMark}`;

      let aiRes = { ok: false, provider: 'fallback', parsed: null };
      try {
        aiRes = await invokeStudioAi(env, {
          task: 'lms_course_pack',
          systemPrompt,
          userPrompt,
          structuredJson: true,
          maxTokens: 2400,
          temperature: 0.25
        });
      } catch {}

      const parsed = (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const fallbackModules = [
        { title_en: `${topic} — Foundation & Official Syllabus Strategy`, title_or: `${topic} — ମୂଳଭିତ୍ତି ଓ ସିଲାବସ୍ ରଣନୀତି`, url: '/study-library/syllabus/' },
        { title_en: 'Odisha 30-District GK, Rivers & History Core', title_or: 'ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା GK, ନଦୀ ଓ ଇତିହାସ', url: '/study-library/gk/' },
        { title_en: 'Odia Grammar (Sandhi, Samasa, Suddha-Asuddha) Drill', title_or: 'ଓଡ଼ିଆ ବ୍ୟାକରଣ ଅଭ୍ୟାସ', url: '/study-library/notes/' },
        { title_en: 'Quantitative Aptitude, DI & Logical Reasoning PYQs', title_or: 'ଗଣିତ, DI ଓ ଯୁକ୍ତି PYQ ସମାଧାନ', url: '/study-library/pyqs/' },
        { title_en: 'Full-Length CBT Simulation & Error Analysis', title_or: 'ସମ୍ପୂର୍ଣ୍ଣ CBT ମକ୍ ଟେଷ୍ଟ ଓ ବିଶ୍ଳେଷଣ', url: '/candidate-hub/' }
      ];
      const fallbackQuestions = [
        { q_en: 'Which dam is constructed across the Mahanadi River in Sambalpur district of Odisha?', q_or: 'ଓଡ଼ିଶାର ସମ୍ବଲପୁର ଜିଲ୍ଲାରେ ମହାନଦୀ ଉପରେ କେଉଁ ବନ୍ଧ ନିର୍ମିତ ହୋଇଛି?', opts: ['Hirakud Dam', 'Rengali Dam', 'Indravati Dam', 'Balimela Dam'], ans: 0, exp: 'Hirakud Dam across the Mahanadi near Sambalpur is one of the longest earthen dams in the world.' },
        { q_en: 'How many Community Development (CD) Blocks are there across the 30 districts of Odisha?', q_or: 'ଓଡ଼ିଶାର ୩୦ଟି ଜିଲ୍ଲାରେ ମୋଟ କେତୋଟି ବ୍ଲକ୍ (CD Blocks) ରହିଛି?', opts: ['284', '300', '314', '326'], ans: 2, exp: 'Odisha has 3 Revenue Divisions, 30 Districts, 58 Sub-Divisions, and 314 CD Blocks.' },
        { q_en: 'Which Article of the Indian Constitution deals with the State Public Service Commission (OPSC)?', q_or: 'ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ରାଜ୍ୟ ଲୋକ ସେବା ଆୟୋଗ (OPSC) ସହ ସମ୍ପୃକ୍ତ?', opts: ['Article 280', 'Article 315', 'Article 324', 'Article 352'], ans: 1, exp: 'Article 315 provides for Public Service Commissions for the Union and for the States.' },
        { q_en: 'Utkal Divas (Odisha Foundation Day) is observed every year on which date?', q_or: 'ଉତ୍କଳ ଦିବସ ପ୍ରତିବର୍ଷ କେଉଁ ତାରିଖରେ ପାଳନ କରାଯାଏ?', opts: ['15 August', '26 January', '1 April', '2 October'], ans: 2, exp: 'Odisha became a separate linguistic province on 1 April 1936.' },
        { q_en: 'Identify the correct Sandhi of "ସୂର୍ଯ୍ୟ + ଉଦୟ":', q_or: '"ସୂର୍ଯ୍ୟ + ଉଦୟ" ର ସଠିକ୍ ସନ୍ଧି କ’ଣ?', opts: ['ସୂର୍ଯ୍ୟୋଦୟ', 'ସୂର୍ଯ୍ୟଉଦୟ', 'ସୂର୍ଯ୍ୟାଦୟ', 'ସୂର୍ଯ୍ୟଦୟ'], ans: 0, exp: 'ଅ + ଉ = ଓ (ଗୁଣ ସନ୍ଧି) -> ସୂର୍ଯ୍ୟୋଦୟ।' },
        { q_en: 'Chilika Lake, Asia’s largest brackish water lagoon, spans which Odisha districts?', q_or: 'ଚିଲିକା ହ୍ରଦ ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲାମାନଙ୍କରେ ବିସ୍ତୃତ?', opts: ['Puri, Khordha & Ganjam', 'Cuttack, Puri & Balasore', 'Bhadrak, Kendrapara & Puri', 'Ganjam, Gajapati & Rayagada'], ans: 0, exp: 'Chilika Lake spreads across Puri, Khordha, and Ganjam districts.' },
        { q_en: 'What is the standard OSSC / OSSSC CBT negative marking penalty per wrong answer?', q_or: 'OSSC / OSSSC CBT ପରୀକ୍ଷାରେ ପ୍ରତି ଭୁଲ୍ ଉତ୍ତର ପାଇଁ କେତେ Negative Marking କଟାଯାଏ?', opts: ['0.10 mark', '0.25 mark', '0.50 mark', '1.00 mark'], ans: 1, exp: 'Most OSSC & OSSSC CBT exams deduct 0.25 (one-fourth) mark per incorrect answer.' },
        { q_en: 'If the ratio of two numbers is 3:5 and their sum is 96, what is the larger number?', q_or: 'ଦୁଇଟି ସଂଖ୍ୟାର ଅନୁପାତ ୩:୫ ଏବଂ ଯୋଗଫଳ ୯୬ ହେଲେ ବଡ଼ ସଂଖ୍ୟାଟି କେତେ?', opts: ['36', '48', '60', '72'], ans: 2, exp: '(5 / 8) × 96 = 60.' },
        { q_en: 'Similipal National Park & Tiger Reserve is located in which district of Odisha?', q_or: 'ଶିମିଳିପାଳ ଜାତୀୟ ଉଦ୍ୟାନ ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲାରେ ଅବସ୍ଥିତ?', opts: ['Kendujhar', 'Mayurbhanj', 'Sundargarh', 'Angul'], ans: 1, exp: 'Similipal Biosphere Reserve lies in Mayurbhanj district of northern Odisha.' },
        { q_en: 'Which shortcut key is used to check spelling & grammar in MS Word (Computer Practical)?', q_or: 'MS Word ରେ Spelling ଓ Grammar ଯାଞ୍ଚ ପାଇଁ କେଉଁ ସର୍ଟକଟ୍ କି ବ୍ୟବହୃତ ହୁଏ?', opts: ['F2', 'F5', 'F7', 'F12'], ans: 2, exp: 'F7 launches the Spelling & Grammar check dialog in Microsoft Word.' }
      ];

      const modules = Array.isArray(parsed.syllabus_modules) && parsed.syllabus_modules.length
        ? parsed.syllabus_modules.slice(0, 8).map((m) => ({
            title_en: String(m.title_en || m.title || 'Syllabus Module').slice(0, 140),
            title_or: String(m.title_or || '').slice(0, 140),
            url: safeUrl(m.url, '/study-library/')
          }))
        : fallbackModules;

      const rawQs = Array.isArray(parsed.questions) && parsed.questions.length >= 5 ? parsed.questions : fallbackQuestions;
      const questions = rawQs.slice(0, 10).map((q) => ({
        q_en: String(q.q_en || q.question || '').trim(),
        q_or: String(q.q_or || '').trim(),
        opts: Array.isArray(q.opts) && q.opts.length >= 4 ? q.opts.slice(0, 4).map(String) : ['Option A', 'Option B', 'Option C', 'Option D'],
        ans: Math.max(0, Math.min(3, Number(q.ans ?? 0))),
        exp: String(q.exp || q.explanation || '').trim()
      })).filter((q) => q.q_en);

      const assignments = Array.isArray(parsed.assignments) && parsed.assignments.length
        ? parsed.assignments.slice(0, 4)
        : [
            { title: `${topic}: Week 1 Syllabus & PYQ Drill`, title_or: `${topic}: ସପ୍ତାହ ୧ ସିଲାବସ୍ ଓ PYQ ଅଭ୍ୟାସ`, due_offset_days: 3, calendar_dot_type: 'assignment' },
            { title: `${topic}: Sectional Mock Review`, title_or: `${topic}: ବିଭାଗୀୟ ମକ୍ ସମୀକ୍ଷା`, due_offset_days: 6, calendar_dot_type: 'test' },
            { title: `${topic}: Official Portal Circular & Cutoff Check`, title_or: `${topic}: ଅଫିସିଆଲ୍ ପୋର୍ଟାଲ୍ ବିଜ୍ଞପ୍ତି ଯାଞ୍ଚ`, due_offset_days: 9, calendar_dot_type: 'deadline' }
          ];

      const pack = {
        title: String(parsed.title_en || topic).slice(0, 180),
        title_or: String(parsed.title_or || `${topic} (ଓଡ଼ିଆ କୋହର୍ଟ)`).slice(0, 180),
        summary_en: String(parsed.summary_en || `Structured bilingual Odisha cohort roadmap for ${topic} (${examTrack}) with syllabus modules, weekly assignments, and CBT mock practice.`).slice(0, 900),
        summary_or: String(parsed.summary_or || `${topic} (${examTrack}) ପାଇଁ ସମ୍ପୂର୍ଣ୍ଣ ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ସିଲାବସ୍, ସାପ୍ତାହିକ ଅଭ୍ୟାସ ଓ CBT ମକ୍ ଟେଷ୍ଟ ପ୍ୟାକ୍।`).slice(0, 900),
        syllabus_modules: modules,
        assignments,
        mock_test: {
          title: `${topic} — 10-Q Bilingual CBT Mock Test`,
          title_or: `${topic} — ୧୦-ପ୍ରଶ୍ନ ଦ୍ୱିଭାଷୀ CBT ମକ୍ ଟେଷ୍ଟ`,
          exam_track: examTrack,
          duration_minutes: 20,
          negative_marking: negMark,
          pass_percent: 45,
          questions
        }
      };

      let savedMockId = '';
      let savedAssignments = 0;
      if (body.saveToLms === true) {
        savedMockId = `res_ai_${Date.now().toString(36)}`;
        await env.DB.prepare(`
          INSERT INTO lms_resources (id, title, title_or, resource_type, subject, exam_track, duration_marks, url, status, updated_at)
          VALUES (?, ?, ?, 'test', ?, ?, ?, '/candidate-hub/', 'published', ?)
        `).bind(savedMockId, pack.mock_test.title.slice(0, 200), pack.mock_test.title_or.slice(0, 200), examTrack.slice(0, 80), examTrack.slice(0, 80), `20 min · -${negMark} neg`, nowIso).run();
        await env.DB.prepare(`
          INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, negative_marking, duration_minutes, pass_percent, questions_json, deleted_at, updated_at)
          VALUES ('resource', ?, ?, ?, 20, 45, ?, '', ?)
        `).bind(savedMockId, examTrack.slice(0, 80), negMark, JSON.stringify(questions), nowIso).run();

        for (let i = 0; i < assignments.length; i++) {
          const a = assignments[i];
          const aid = `asg_ai_${Date.now().toString(36)}_${i}`;
          const due = new Date(Date.now() + Number(a.due_offset_days || (i + 1) * 3) * 86400000).toISOString().slice(0, 10);
          const dotType = ['assignment', 'test', 'deadline'].includes(a.calendar_dot_type) ? a.calendar_dot_type : 'assignment';
          await env.DB.prepare(`
            INSERT INTO lms_assignments (id, title, title_or, due_date, event_type, exam_track, link_url, status, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, '/study-library/', 'published', ?)
          `).bind(aid, String(a.title || 'Weekly Assignment').slice(0, 200), String(a.title_or || '').slice(0, 200), due, dotType, examTrack.slice(0, 80), nowIso).run();
          await env.DB.prepare(`
            INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, calendar_dot_type, deleted_at, updated_at)
            VALUES ('assignment', ?, ?, ?, '', ?)
          `).bind(aid, examTrack.slice(0, 80), dotType, nowIso).run();
          savedAssignments++;
        }
        await purge();
      }

      return json({
        ok: true,
        provider: aiRes.providerLabel || aiRes.provider || 'fallback',
        pack,
        savedMockId,
        savedAssignments
      });
    }

    // 2d. VERIFY LINKS ACROSS LMS RESOURCES & NOTICES (v553 — 4s timeout + HEAD -> GET fallback)
    if (action === 'verify_links') {
      const origin = new URL(request.url).origin;
      const hydrated = await loadHydratedLms(env.DB);
      const kindFilter = String(body.item_kind || 'all').toLowerCase();
      const targets = [];
      if (kindFilter === 'all' || kindFilter === 'resource') {
        hydrated.resources.forEach((r) => {
          const u = r.pdf_url || r.url;
          if (u) targets.push({ id: r.id, item_kind: 'resource', url: u });
        });
      }
      if (kindFilter === 'all' || kindFilter === 'notice') {
        hydrated.notices.forEach((n) => {
          if (n.link_url) targets.push({ id: n.id, item_kind: 'notice', url: n.link_url });
        });
      }
      if (kindFilter === 'course') {
        hydrated.courses.forEach((c) => {
          if (c.url) targets.push({ id: c.id, item_kind: 'course', url: c.url });
        });
      }
      const results = [];
      let okCount = 0;
      let brokenCount = 0;
      for (const t of targets.slice(0, 35)) {
        const check = await probeHttpStatus(t.url, origin);
        if (check.ok) okCount++;
        else brokenCount++;
        results.push({ id: t.id, item_kind: t.item_kind, ...check });
      }
      return json({ ok: true, checked: results.length, okCount, brokenCount, results });
    }

    // 2e. EMPTY TRASH PERMANENTLY (v553 — confirmed delete of ONLY trashed LMS items)
    if (action === 'empty_trash') {
      if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required to empty trash.' }, 400);
      const hydrated = await loadHydratedLms(env.DB);
      const tblMap = { course: 'lms_courses', notice: 'lms_notices', assignment: 'lms_assignments', resource: 'lms_resources' };
      let purged = 0;
      for (const item of hydrated.trashedItems) {
        const tbl = tblMap[item.item_kind];
        if (!tbl) continue;
        await env.DB.prepare(`DELETE FROM ${tbl} WHERE id = ?`).bind(item.id).run();
        await env.DB.prepare('DELETE FROM lms_studio_meta WHERE item_kind = ? AND item_key = ?').bind(item.item_kind, item.id).run();
        purged++;
      }
      await purge();
      return json({ ok: true, purged });
    }

    // 3. SAVE NOTICE
    if (action === 'save_notice') {
      const n = body.notice || body;
      const title = String(n.title || n.title_en || '').trim();
      if (title.length < 3) return json({ ok: false, error: 'Notice title is required (min 3 characters).' }, 400);
      const id = String(n.id || `ntc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const prev = await safeFirst(env.DB, 'SELECT * FROM lms_notices WHERE id = ?', [id]);
      if (prev) await saveLmsRevision(env.DB, 'notice', id, 'Saved Student Notice', { row: prev });
      const cat = ['Exam', 'Scheme', 'Job', 'General'].includes(n.category) ? n.category : 'Exam';
      const status = n.status === 'draft' ? 'draft' : 'published';
      await env.DB.prepare(`
        INSERT INTO lms_notices (id, title, title_or, body, category, exam_track, district, publish_date, link_url, status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title, title_or = excluded.title_or, body = excluded.body, category = excluded.category,
          exam_track = excluded.exam_track, district = excluded.district, publish_date = excluded.publish_date,
          link_url = excluded.link_url, status = excluded.status, updated_at = excluded.updated_at
      `).bind(
        id, title.slice(0, 200), String(n.title_or || '').slice(0, 200), String(n.body || '').slice(0, 2000),
        cat, String(n.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), String(n.district || n.target_district || 'All Odisha').slice(0, 60),
        String(n.publish_date || nowIso.slice(0, 10)).slice(0, 10), safeUrl(n.link_url, '/exam-updates/'), status, nowIso
      ).run();
      await env.DB.prepare(`
        INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, category_tag, target_district, summary_or, expiry_date, is_pinned, deleted_at, updated_at)
        VALUES ('notice', ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_kind, item_key) DO UPDATE SET
          exam_track = excluded.exam_track, category_tag = excluded.category_tag, target_district = excluded.target_district,
          summary_or = excluded.summary_or, expiry_date = excluded.expiry_date, is_pinned = excluded.is_pinned, deleted_at = '', updated_at = excluded.updated_at
      `).bind(
        id, String(n.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), cat, String(n.district || n.target_district || 'All Odisha').slice(0, 60),
        String(n.body_or || '').slice(0, 2000), String(n.expiry_date || '').slice(0, 20), n.is_pinned ? 1 : 0, nowIso
      ).run();
      await purge();
      return json({ ok: true, id });
    }

    // 4. SAVE ASSIGNMENT / CALENDAR MILESTONE
    if (action === 'save_assignment') {
      const a = body.assignment || body;
      const title = String(a.title || a.title_en || '').trim();
      if (title.length < 3) return json({ ok: false, error: 'Assignment title is required.' }, 400);
      const id = String(a.id || `asg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const prev = await safeFirst(env.DB, 'SELECT * FROM lms_assignments WHERE id = ?', [id]);
      if (prev) await saveLmsRevision(env.DB, 'assignment', id, 'Saved Assignment', { row: prev });
      const dotType = ['assignment', 'test', 'deadline'].includes(a.calendar_dot_type || a.event_type) ? (a.calendar_dot_type || a.event_type) : 'assignment';
      const status = a.status === 'draft' ? 'draft' : 'published';
      await env.DB.prepare(`
        INSERT INTO lms_assignments (id, title, title_or, due_date, event_type, exam_track, link_url, status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title, title_or = excluded.title_or, due_date = excluded.due_date,
          event_type = excluded.event_type, exam_track = excluded.exam_track, link_url = excluded.link_url,
          status = excluded.status, updated_at = excluded.updated_at
      `).bind(
        id, title.slice(0, 200), String(a.title_or || '').slice(0, 200), String(a.due_date || nowIso.slice(0, 10)).slice(0, 10),
        dotType, String(a.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), safeUrl(a.link_url, '/study-library/'), status, nowIso
      ).run();
      await env.DB.prepare(`
        INSERT INTO lms_studio_meta (item_kind, item_key, exam_track, calendar_dot_type, summary_en, summary_or, is_pinned, deleted_at, updated_at)
        VALUES ('assignment', ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_kind, item_key) DO UPDATE SET
          exam_track = excluded.exam_track, calendar_dot_type = excluded.calendar_dot_type,
          summary_en = excluded.summary_en, summary_or = excluded.summary_or, is_pinned = excluded.is_pinned, deleted_at = '', updated_at = excluded.updated_at
      `).bind(
        id, String(a.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), dotType,
        String(a.instructions_en || '').slice(0, 1200), String(a.instructions_or || '').slice(0, 1200), a.is_pinned ? 1 : 0, nowIso
      ).run();
      await purge();
      return json({ ok: true, id });
    }

    // 5. SAVE MATERIAL / EBOOK OR BILINGUAL MCQ MOCK TEST
    if (action === 'save_material_or_test') {
      const r = body.resource || body;
      const title = String(r.title || r.title_en || '').trim();
      if (title.length < 3) return json({ ok: false, error: 'Resource or test title is required.' }, 400);
      const id = String(r.id || `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const prev = await safeFirst(env.DB, 'SELECT * FROM lms_resources WHERE id = ?', [id]);
      if (prev) await saveLmsRevision(env.DB, 'resource', id, 'Saved Material / Mock Test', { row: prev });
      const rType = r.resource_type === 'test' ? 'test' : 'ebook';
      const status = r.status === 'draft' ? 'draft' : 'published';
      const durMin = Math.max(5, Math.min(240, Number(r.duration_minutes || 30)));
      const negMark = Number(r.negative_marking ?? 0.25);
      const passPct = Math.max(10, Math.min(100, Number(r.pass_percent || 40)));
      const questions = Array.isArray(r.questions) ? r.questions : parseJson(r.questions_json, []);
      const pdfUrl = safeUrl(r.pdf_url || r.url, '/study-library/');
      const durMarks = rType === 'test' ? `${durMin} min · -${negMark} neg` : `PDF${r.pdf_size_label ? ' · ' + r.pdf_size_label : ''}`;

      await env.DB.prepare(`
        INSERT INTO lms_resources (id, title, title_or, resource_type, subject, exam_track, duration_marks, url, status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title, title_or = excluded.title_or, resource_type = excluded.resource_type,
          subject = excluded.subject, exam_track = excluded.exam_track, duration_marks = excluded.duration_marks,
          url = excluded.url, status = excluded.status, updated_at = excluded.updated_at
      `).bind(
        id, title.slice(0, 200), String(r.title_or || '').slice(0, 200), rType,
        String(r.subject || 'General Studies').slice(0, 80), String(r.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80),
        durMarks, pdfUrl, status, nowIso
      ).run();

      await env.DB.prepare(`
        INSERT INTO lms_studio_meta (
          item_kind, item_key, exam_track, negative_marking, duration_minutes, pass_percent,
          questions_json, pdf_url, pdf_size_label, is_pinned, deleted_at, updated_at
        ) VALUES ('resource', ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_kind, item_key) DO UPDATE SET
          exam_track = excluded.exam_track, negative_marking = excluded.negative_marking,
          duration_minutes = excluded.duration_minutes, pass_percent = excluded.pass_percent,
          questions_json = excluded.questions_json, pdf_url = excluded.pdf_url, pdf_size_label = excluded.pdf_size_label,
          is_pinned = excluded.is_pinned, deleted_at = '', updated_at = excluded.updated_at
      `).bind(
        id, String(r.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), negMark, durMin, passPct,
        JSON.stringify(questions), pdfUrl, String(r.pdf_size_label || '').slice(0, 40), r.is_pinned ? 1 : 0, nowIso
      ).run();
      await purge();
      return json({ ok: true, id });
    }

    // 6. UPDATE REGISTERED STUDENT METADATA (NON-DESTRUCTIVE)
    if (action === 'update_student' && body.student_id) {
      const sid = String(body.student_id).trim();
      const status = body.cohort_status === 'suspended' ? 'suspended' : 'active';
      await env.DB.prepare(`
        INSERT INTO lms_student_meta (student_id, exam_track, cohort_status, mentor_remark, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(student_id) DO UPDATE SET
          exam_track = excluded.exam_track, cohort_status = excluded.cohort_status,
          mentor_remark = excluded.mentor_remark, updated_at = excluded.updated_at
      `).bind(sid, String(body.exam_track || 'OPSC · OSSC · OSSSC').slice(0, 80), status, String(body.mentor_remark || '').slice(0, 1000), nowIso).run();
      await purge();
      return json({ ok: true, student_id: sid });
    }

    // 7. SHARED ITEM ACTIONS (toggle_live, toggle_pin, duplicate_item, trash_item, restore_item, delete_permanent)
    const tableMap = { course: 'lms_courses', notice: 'lms_notices', assignment: 'lms_assignments', resource: 'lms_resources' };
    if (action === 'restore_item' && (Array.isArray(body.items) || Array.isArray(body.ids))) {
      const targetStatus = body.targetStatus === 'published' ? 'published' : 'draft';
      const batchList = Array.isArray(body.items)
        ? body.items
        : (Array.isArray(body.ids) && tableMap[body.item_kind] ? body.ids.map((id) => ({ item_kind: body.item_kind, id })) : []);
      let restored = 0;
      for (const entry of batchList.slice(0, 60)) {
        const k = String(entry.item_kind || '');
        const tbl = tableMap[k];
        const eid = String(entry.id || '');
        if (!tbl || !eid) continue;
        await env.DB.prepare(`UPDATE ${tbl} SET status = ?, updated_at = ? WHERE id = ?`).bind(targetStatus, nowIso, eid).run();
        await env.DB.prepare(`UPDATE lms_studio_meta SET deleted_at = '', updated_at = ? WHERE item_kind = ? AND item_key = ?`).bind(nowIso, k, eid).run();
        restored++;
      }
      await purge();
      return json({ ok: true, restored, status: targetStatus });
    }

    if (['toggle_live', 'toggle_pin', 'duplicate_item', 'trash_item', 'restore_item', 'delete_permanent'].includes(action) && body.id && tableMap[body.item_kind]) {
      const kind = String(body.item_kind);
      const tbl = tableMap[kind];
      const id = String(body.id);
      const prev = await safeFirst(env.DB, `SELECT * FROM ${tbl} WHERE id = ?`, [id]);
      if (!prev) return json({ ok: false, error: 'Item not found.' }, 404);
      const prevMeta = await safeFirst(env.DB, 'SELECT * FROM lms_studio_meta WHERE item_kind = ? AND item_key = ?', [kind, id]);
      await saveLmsRevision(env.DB, kind, id, `Action: ${action}`, { row: prev, meta: prevMeta });

      if (action === 'toggle_live') {
        const next = prev.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare(`UPDATE ${tbl} SET status = ?, updated_at = ? WHERE id = ?`).bind(next, nowIso, id).run();
      } else if (action === 'toggle_pin') {
        const nextPin = Number(prevMeta?.is_pinned || 0) === 1 ? 0 : 1;
        await env.DB.prepare(`INSERT INTO lms_studio_meta (item_kind, item_key, is_pinned, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(item_kind, item_key) DO UPDATE SET is_pinned = excluded.is_pinned, updated_at = excluded.updated_at`).bind(kind, id, nextPin, nowIso).run();
      } else if (action === 'duplicate_item') {
        const copyId = `${kind.slice(0, 3)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        if (kind === 'course') {
          await env.DB.prepare(`INSERT INTO lms_courses (id, title, title_or, exam_track, module_label, total_lessons, url, status, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`).bind(copyId, `${prev.title} (Copy)`, prev.title_or || '', prev.exam_track || '', prev.module_label || '', Number(prev.total_lessons || 12), prev.url || '/study-library/', Number(prev.sort_order || 50) + 5, nowIso).run();
        } else if (kind === 'notice') {
          await env.DB.prepare(`INSERT INTO lms_notices (id, title, title_or, body, category, exam_track, district, publish_date, link_url, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`).bind(copyId, `${prev.title} (Copy)`, prev.title_or || '', prev.body || '', prev.category || 'Exam', prev.exam_track || '', prev.district || 'All Odisha', prev.publish_date || nowIso.slice(0, 10), prev.link_url || '/exam-updates/', nowIso).run();
        } else if (kind === 'assignment') {
          await env.DB.prepare(`INSERT INTO lms_assignments (id, title, title_or, due_date, event_type, exam_track, link_url, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?)`).bind(copyId, `${prev.title} (Copy)`, prev.title_or || '', prev.due_date || nowIso.slice(0, 10), prev.event_type || 'assignment', prev.exam_track || '', prev.link_url || '/study-library/', nowIso).run();
        } else if (kind === 'resource') {
          await env.DB.prepare(`INSERT INTO lms_resources (id, title, title_or, resource_type, subject, exam_track, duration_marks, url, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`).bind(copyId, `${prev.title} (Copy)`, prev.title_or || '', prev.resource_type || 'ebook', prev.subject || 'General', prev.exam_track || '', prev.duration_marks || '', prev.url || '/study-library/', nowIso).run();
        }
      } else if (action === 'trash_item') {
        await env.DB.prepare(`UPDATE ${tbl} SET status = 'draft', updated_at = ? WHERE id = ?`).bind(nowIso, id).run();
        await env.DB.prepare(`INSERT INTO lms_studio_meta (item_kind, item_key, deleted_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(item_kind, item_key) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at`).bind(kind, id, nowIso, nowIso).run();
      } else if (action === 'restore_item') {
        const nextSt = body.targetStatus === 'published' ? 'published' : 'draft';
        await env.DB.prepare(`UPDATE ${tbl} SET status = ?, updated_at = ? WHERE id = ?`).bind(nextSt, nowIso, id).run();
        await env.DB.prepare(`UPDATE lms_studio_meta SET deleted_at = '', updated_at = ? WHERE item_kind = ? AND item_key = ?`).bind(nowIso, kind, id).run();
      } else if (action === 'delete_permanent') {
        if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required.' }, 400);
        await env.DB.prepare(`DELETE FROM ${tbl} WHERE id = ?`).bind(id).run();
        await env.DB.prepare('DELETE FROM lms_studio_meta WHERE item_kind = ? AND item_key = ?').bind(kind, id).run();
      }
      await purge();
      return json({ ok: true, id, action });
    }

    // 8. BULK ACTION
    if (action === 'bulk_action' && tableMap[body.item_kind]) {
      const kind = String(body.item_kind);
      const tbl = tableMap[kind];
      const op = String(body.bulkOp || body.op || '');
      const ids = Array.isArray(body.ids) ? body.ids.map(String).filter(Boolean).slice(0, 60) : [];
      if (!ids.length) return json({ ok: false, error: 'No items selected.' }, 400);
      let affected = 0;
      for (const id of ids) {
        if (op === 'publish' || op === 'draft') {
          await env.DB.prepare(`UPDATE ${tbl} SET status = ?, updated_at = ? WHERE id = ?`).bind(op === 'publish' ? 'published' : 'draft', nowIso, id).run();
          affected++;
        } else if (op === 'trash') {
          await env.DB.prepare(`UPDATE ${tbl} SET status = 'draft', updated_at = ? WHERE id = ?`).bind(nowIso, id).run();
          await env.DB.prepare(`INSERT INTO lms_studio_meta (item_kind, item_key, deleted_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(item_kind, item_key) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at`).bind(kind, id, nowIso, nowIso).run();
          affected++;
        }
      }
      await purge();
      return json({ ok: true, bulkOp: op, affected });
    }

    // 9. ROLLBACK REVISION
    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM lms_revisions WHERE id = ?', [String(body.revision_id)]);
      if (!rev) return json({ ok: false, error: 'Revision not found.' }, 404);
      const snap = parseJson(rev.snapshot_json, {});
      if (rev.entity_kind === 'course' && snap.row) {
        const r = snap.row;
        await env.DB.prepare('UPDATE lms_courses SET title = ?, title_or = ?, exam_track = ?, module_label = ?, url = ?, status = ?, updated_at = ? WHERE id = ?')
          .bind(r.title || '', r.title_or || '', r.exam_track || '', r.module_label || '', r.url || '/study-library/', r.status || 'published', nowIso, r.id).run();
        if (snap.meta) {
          await env.DB.prepare("UPDATE lms_studio_meta SET syllabus_modules_json = ?, summary_en = ?, summary_or = ?, deleted_at = '', updated_at = ? WHERE item_kind = 'course' AND item_key = ?")
            .bind(snap.meta.syllabus_modules_json || '[]', snap.meta.summary_en || '', snap.meta.summary_or || '', nowIso, r.id).run();
        }
      }
      await purge();
      return json({ ok: true, restored: true });
    }

    return json({ ok: false, error: `Unsupported action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

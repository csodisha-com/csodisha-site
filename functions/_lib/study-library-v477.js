/**
 * Common Sense Odisha — Study Library, CSO School Desk (Nursery-12) & CSO Vidya Daan Engine (v477)
 * Supports:
 *  - /study-library/ + 7 subpages: school, notes, gk, current-affairs, syllabus, pyqs, share
 *  - /study-library/<slug> Distraction-Free 780px SSR Reader
 *  - Public APIs: /api/public/study-library/list, /requests, /requests/:id/upvote, /submit
 *  - Admin APIs: /api/admin/study-library/resources*, /presets*, /submissions*
 * Strict CSP-compliant: zero inline style= or on*=, zero innerHTML.
 */
import { HttpError, json, readJson, validationError } from './http.js';
import { STAFF_ROLES, requireRole, verifyCsrf, audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER } from './ssr-shell.js';

export const RESERVED_STUDY_SLUGS = [
  'school',
  'notes',
  'gk',
  'current-affairs',
  'syllabus',
  'pyqs',
  'share',
  'exams-results'
];

export const STUDY_SECTIONS = {
  school: { en: 'CSO School Desk (Nursery–12)', or: 'CSO ସ୍କୁଲ୍ ଡେସ୍କ୍ (ନର୍ସରୀ–୧୨)', icon: '🏫' },
  notes: { en: 'Subject-Wise Notes', or: 'ବିଷୟ-ଭିତ୍ତିକ ନୋଟ୍ସ', icon: '📝' },
  gk: { en: 'General Knowledge (GK)', or: 'ସାଧାରଣ ଜ୍ଞାନ (GK)', icon: '🌍' },
  'current-affairs': { en: 'Current Affairs (PDFs)', or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ (PDF)', icon: '🗞️' },
  syllabus: { en: 'Exam Syllabus & Pattern', or: 'ପରୀକ୍ଷା ସିଲାବସ୍ ଓ ପ୍ୟାଟର୍ଣ୍ଣ', icon: '📋' },
  pyqs: { en: 'Previous Year Papers (PYQs)', or: 'ପୂର୍ବ ବର୍ଷ ପ୍ରଶ୍ନପତ୍ର (PYQs)', icon: '🗂️' }
};

export const SCHOOL_STAGES = {
  'foundational-n-2': { en: 'Nursery–Class 2 (Foundational)', or: 'ନର୍ସରୀ–୨ୟ (ମୌଳିକ)' },
  'preparatory-3-5': { en: 'Classes 3–5 (Preparatory)', or: '୩ୟ–୫ମ (ପ୍ରସ୍ତୁତି)' },
  'middle-6-8': { en: 'Classes 6–8 (Middle)', or: '୬ଷ୍ଠ–୮ମ (ମାଧ୍ୟମିକ)' },
  'secondary-9-12': { en: 'Classes 9–12 (Secondary & +2)', or: '୯ମ–୧୨ଶ (ଉଚ୍ଚ ମାଧ୍ୟମିକ ଓ +୨)' }
};

export const SCHOOL_BOARDS = {
  'scert-bse': 'SCERT / BSE Odisha',
  chse: 'CHSE Odisha (+2)',
  'ncert-cbse': 'NCERT / CBSE'
};

export const SCHOOL_KINDS = {
  textbook: 'Official Textbook PDF',
  notes: 'Chapter Notes',
  worksheet: 'Worksheet / Bagless Activity',
  'sample-paper': 'Board Sample Paper'
};

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

let schemaReady = null;
async function safeExec(db, sql) { try { await db.prepare(sql).run(); } catch {} }
async function safeFirst(db, sql, binds = []) { try { return await db.prepare(sql).bind(...binds).first(); } catch { return null; } }
async function safeAll(db, sql, binds = []) { try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch { return []; } }

export async function ensureStudyLibrarySchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const colSql of [
        `ALTER TABLE informative_guides ADD COLUMN study_section TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN school_stage TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN school_class_label TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN school_stream TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN school_board TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN school_resource_kind TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN edition_tag TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN exam_board TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN subject_tag TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN district_tag TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN paper_year TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN issue_month TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN ca_edition_type TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN page_count INTEGER NOT NULL DEFAULT 0`,
        `ALTER TABLE informative_guides ADD COLUMN file_size_label TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN marking_scheme_en TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN marking_scheme_or TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN pdf_url TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN topics_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE informative_guides ADD COLUMN flashcards_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE informative_guides ADD COLUMN faqs_json TEXT NOT NULL DEFAULT '[]'`,
        `ALTER TABLE informative_guides ADD COLUMN corrigendum_json TEXT NOT NULL DEFAULT '{}'`,
        `ALTER TABLE informative_guides ADD COLUMN contributor_name TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN contributor_district TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN contributor_role TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE informative_guides ADD COLUMN deleted_at TEXT DEFAULT NULL`
      ]) {
        await safeExec(db, colSql);
      }
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_ig_v477_study_sec ON informative_guides (study_section, status, deleted_at, updated_at)`);
      await safeExec(db, `CREATE TABLE IF NOT EXISTS study_submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        submission_type TEXT NOT NULL DEFAULT 'share',
        study_section TEXT NOT NULL DEFAULT 'notes',
        school_stage TEXT NOT NULL DEFAULT '',
        school_class_label TEXT NOT NULL DEFAULT '',
        school_board TEXT NOT NULL DEFAULT '',
        exam_board TEXT NOT NULL DEFAULT '',
        subject_tag TEXT NOT NULL DEFAULT '',
        paper_year TEXT NOT NULL DEFAULT '',
        variation_tag TEXT NOT NULL DEFAULT '',
        title_en TEXT NOT NULL,
        title_or TEXT NOT NULL DEFAULT '',
        summary_en TEXT NOT NULL DEFAULT '',
        notes_body TEXT NOT NULL DEFAULT '',
        pdf_r2_key TEXT NOT NULL DEFAULT '',
        pdf_filename TEXT NOT NULL DEFAULT '',
        pdf_size_bytes INTEGER NOT NULL DEFAULT 0,
        contributor_name TEXT NOT NULL DEFAULT '',
        contributor_district TEXT NOT NULL DEFAULT '',
        contributor_role TEXT NOT NULL DEFAULT '',
        contributor_contact TEXT NOT NULL DEFAULT '',
        fulfills_request_id INTEGER DEFAULT NULL,
        upvote_count INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending',
        published_slug TEXT NOT NULL DEFAULT '',
        submitter_ip_hash TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        reviewed_at TEXT DEFAULT NULL
      )`);
      await safeExec(db, `CREATE INDEX IF NOT EXISTS idx_study_sub_type_status ON study_submissions (submission_type, status, upvote_count DESC, created_at DESC)`);
      await safeExec(db, `CREATE TABLE IF NOT EXISTS study_presets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        preset_key TEXT NOT NULL UNIQUE,
        title_en TEXT NOT NULL,
        title_or TEXT NOT NULL DEFAULT '',
        subtitle_en TEXT NOT NULL DEFAULT '',
        subtitle_or TEXT NOT NULL DEFAULT '',
        badge_label TEXT NOT NULL DEFAULT '',
        target_url TEXT NOT NULL DEFAULT '/study-library/',
        filter_section TEXT NOT NULL DEFAULT '',
        filter_query TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'published',
        deleted_at TEXT DEFAULT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

function slugify(raw, fallback = 'study-resource') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 88);
  return s || fallback;
}

export function sanitizeStudySlug(raw, fallback = 'study-resource') {
  const s = slugify(raw, fallback);
  if (RESERVED_STUDY_SLUGS.includes(s) || ['admin', 'api', 'index-html', 'new', 'assets', 'pyq'].includes(s)) {
    return `${s}-resource`;
  }
  return s;
}

function safeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript)\s*:/i.test(s)) return '';
  if (s.startsWith('/')) return s.slice(0, 500);
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString().slice(0, 500);
  } catch {}
  return '';
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function parseJsonArr(raw) {
  if (Array.isArray(raw)) return raw;
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

function parseJsonObj(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  try { const v = JSON.parse(raw || '{}'); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; } catch { return {}; }
}

async function sha256Hex(str) {
  const buf = new TextEncoder().encode(String(str || ''));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

function getBucket(env) {
  return (env && (env.CSO_FILES || env.MEDIA)) || null;
}

function inferStudySection(r) {
  if (r.study_section && STUDY_SECTIONS[r.study_section]) return r.study_section;
  const cat = String(r.category || '').toLowerCase();
  const s = `${r.slug || ''} ${r.title_en || ''}`.toLowerCase();
  if (cat === 'odisha-gk') return 'gk';
  if (s.includes('syllabus') || cat === 'syllabus') return 'syllabus';
  if (s.includes('pyq') || s.includes('previous year') || cat === 'pyqs') return 'pyqs';
  if (s.includes('current-affairs') || cat === 'current-affairs') return 'current-affairs';
  if (cat === 'school' || r.school_stage) return 'school';
  if (cat === 'exam-strategy' || cat === 'study-notes' || cat === 'study-library') return 'notes';
  return '';
}

function normalizeGuideAsStudyItem(r) {
  const sec = inferStudySection(r);
  if (!sec) return null;
  const corr = parseJsonObj(r.corrigendum_json);
  return {
    id: r.id,
    source: 'informative_guides',
    slug: r.slug,
    study_section: sec,
    school_stage: r.school_stage || '',
    school_class_label: r.school_class_label || '',
    school_stream: r.school_stream || '',
    school_board: r.school_board || '',
    school_resource_kind: r.school_resource_kind || '',
    edition_tag: r.edition_tag || '',
    exam_board: r.exam_board || 'Odisha & Central',
    subject_tag: r.subject_tag || (sec === 'gk' ? 'Odisha GK & History' : 'General Studies'),
    district_tag: r.district_tag || '',
    paper_year: r.paper_year || '',
    issue_month: r.issue_month || '',
    ca_edition_type: r.ca_edition_type || '',
    page_count: Number(r.page_count || 0),
    file_size_label: r.file_size_label || '',
    marking_scheme_en: r.marking_scheme_en || '',
    marking_scheme_or: r.marking_scheme_or || '',
    pdf_url: safeUrl(r.pdf_url || ''),
    title_en: r.title_en || '',
    title_or: r.title_or || '',
    summary_en: r.summary_en || '',
    summary_or: r.summary_or || '',
    body_en: r.body_en || '',
    body_or: r.body_or || '',
    topics: parseJsonArr(r.topics_json),
    flashcards: parseJsonArr(r.flashcards_json),
    faqs: parseJsonArr(r.faqs_json),
    corrigendum: corr,
    contributor_name: r.contributor_name || '',
    contributor_district: r.contributor_district || '',
    contributor_role: r.contributor_role || '',
    status: r.status || 'published',
    deleted_at: r.deleted_at || null,
    updated_at: r.updated_at || r.created_at || ''
  };
}

function normalizeCurrentAffairsRow(ca) {
  const hlEn = parseJsonArr(ca.highlights_en);
  const hlOr = parseJsonArr(ca.highlights_or);
  const d = String(ca.capsule_date || '').slice(0, 10);
  const ym = d.slice(0, 7);
  const summaryEn = hlEn.slice(0, 2).map((x) => (typeof x === 'string' ? x : (x.title || x.text || ''))).filter(Boolean).join(' · ') || 'Verified Odisha & National Current Affairs Capsule';
  const summaryOr = hlOr.slice(0, 2).map((x) => (typeof x === 'string' ? x : (x.title || x.text || ''))).filter(Boolean).join(' · ');
  return {
    id: `ca_${ca.id}`,
    source: 'cso_current_affairs',
    slug: `ca-${slugify(ca.id || ca.title_en, 'capsule')}`,
    study_section: 'current-affairs',
    school_stage: '',
    school_class_label: '',
    school_stream: '',
    school_board: '',
    school_resource_kind: '',
    edition_tag: ca.category === 'Odisha' ? 'Odisha Special' : '2026 Capsule',
    exam_board: 'OPSC · OSSC · OSSSC',
    subject_tag: ca.category || 'Odisha',
    district_tag: '',
    paper_year: d.slice(0, 4) || '2026',
    issue_month: ym,
    ca_edition_type: ca.category === 'Odisha' ? 'odisha-special' : 'weekly',
    page_count: Math.max(4, hlEn.length * 2),
    file_size_label: 'Web + Print PDF',
    marking_scheme_en: '',
    marking_scheme_or: '',
    pdf_url: '',
    title_en: ca.title_en || 'Current Affairs Capsule',
    title_or: ca.title_or || '',
    summary_en: summaryEn,
    summary_or: summaryOr,
    body_en: hlEn.map((x, idx) => `${idx + 1}. ${typeof x === 'string' ? x : (x.title || x.text || '')}`).join('\n'),
    body_or: hlOr.map((x, idx) => `${idx + 1}. ${typeof x === 'string' ? x : (x.title || x.text || '')}`).join('\n'),
    topics: hlEn.slice(0, 6).map((x) => (typeof x === 'string' ? x : (x.title || x.text || ''))).filter(Boolean),
    flashcards: [],
    faqs: [],
    corrigendum: {},
    contributor_name: '',
    contributor_district: '',
    contributor_role: '',
    status: ca.status || 'published',
    capsule_date: d,
    updated_at: ca.updated_at || ca.created_at || d
  };
}

// Bilingual phonetic keyword aliases so "odia" matches "ଓଡ଼ିଆ", "bhugola" matches "Geography", etc.
const PHONETIC_EXPANSIONS = [
  ['odia', 'ଓଡ଼ିଆ', 'oriya', 'vyakarana', 'ବ୍ୟାକରଣ'],
  ['odisha', 'ଓଡ଼ିଶା', 'kalinga', 'utkal'],
  ['history', 'itihasa', 'ଇତିହାସ'],
  ['geography', 'bhugola', 'ଭୂଗୋଳ', 'river', 'ନଦୀ'],
  ['math', 'ganita', 'ଗଣିତ', 'arithmetic'],
  ['science', 'bigyana', 'ବିଜ୍ଞାନ'],
  ['polity', 'rajniti', 'ରାଜନୀତି', 'constitution'],
  ['pedagogy', 'sikshadana', 'ଶିକ୍ଷାଦାନ', 'otet', 'osstet', 'ctet'],
  ['current', 'sampratika', 'ସାମ୍ପ୍ରତିକ']
];

function matchesQuery(item, qRaw) {
  const q = String(qRaw || '').trim().toLowerCase();
  if (!q) return true;
  const hay = `${item.title_en} ${item.title_or} ${item.summary_en} ${item.summary_or} ${item.exam_board} ${item.subject_tag} ${item.school_class_label} ${item.school_board} ${item.district_tag} ${item.paper_year} ${item.issue_month} ${item.edition_tag}`.toLowerCase();
  if (hay.includes(q)) return true;
  for (const grp of PHONETIC_EXPANSIONS) {
    if (grp.some((term) => q.includes(term) || term.includes(q))) {
      if (grp.some((term) => hay.includes(term))) return true;
    }
  }
  return false;
}

async function saveStudyRevision(db, id, snap, note, actorEmail) {
  if (!db || !id) return;
  const postId = `study_guides:${id}`;
  const verRow = await safeFirst(db, 'SELECT COALESCE(MAX(version_no), 0) AS max_v FROM content_revisions WHERE post_id = ?', [postId]);
  const nextVer = Number((verRow && verRow.max_v) || 0) + 1;
  await db.prepare(
    `INSERT INTO content_revisions (post_id, version_no, title, post_type, status, snapshot_json, edited_by, change_note)
     VALUES (?, ?, ?, 'study_resource', ?, ?, ?, ?)`
  ).bind(
    postId, nextVer, String(snap.title_en || '').slice(0, 180),
    String(snap.status || 'published').slice(0, 40),
    JSON.stringify(snap || {}), String(actorEmail || 'admin').slice(0, 120),
    String(note || 'Updated').slice(0, 200)
  ).run().catch(() => {});
  const safePid = postId.replace(/'/g, '');
  await safeExec(db, `DELETE FROM content_revisions WHERE post_id = '${safePid}' AND id NOT IN (SELECT id FROM content_revisions WHERE post_id = '${safePid}' ORDER BY id DESC LIMIT 5)`);
}

async function purgeStudyCaches(request, slug = '', ctx = null) {
  const paths = [
    '/study-library/', '/study-library/school/', '/study-library/notes/', '/study-library/gk/',
    '/study-library/current-affairs/', '/study-library/syllabus/', '/study-library/pyqs/', '/study-library/share/',
    '/api/public/study-library/list', '/api/public/study-library/requests',
    '/api/public/search-index', '/sitemap.xml', '/sitemap-study-library.xml', '/'
  ];
  if (slug) paths.push(`/study-library/${encodeURIComponent(slug)}`);
  const task = invalidateAllPublicCaches(request, paths).catch(() => {});
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
  await task;
}

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================
export async function handlePublicStudyLibraryListApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureStudyLibrarySchema(env.DB);
  const url = new URL(request.url);
  const section = String(url.searchParams.get('section') || '').trim().toLowerCase();
  const stage = String(url.searchParams.get('stage') || '').trim().toLowerCase();
  const classLbl = String(url.searchParams.get('class_label') || '').trim().toLowerCase();
  const stream = String(url.searchParams.get('stream') || '').trim().toLowerCase();
  const board = String(url.searchParams.get('board') || '').trim().toLowerCase();
  const kind = String(url.searchParams.get('kind') || '').trim().toLowerCase();
  const examBoard = String(url.searchParams.get('exam_board') || '').trim().toLowerCase();
  const subject = String(url.searchParams.get('subject') || '').trim().toLowerCase();
  const district = String(url.searchParams.get('district') || '').trim().toLowerCase();
  const year = String(url.searchParams.get('year') || '').trim();
  const month = String(url.searchParams.get('month') || '').trim();
  const editionType = String(url.searchParams.get('edition_type') || '').trim().toLowerCase();
  const q = String(url.searchParams.get('q') || '').trim();

  const [guideRows, caRows, presets, studioMetaRows] = await Promise.all([
    safeAll(env.DB, `SELECT * FROM informative_guides WHERE status = 'published' AND deleted_at IS NULL ORDER BY is_pinned DESC, updated_at DESC LIMIT 300`),
    safeAll(env.DB, `SELECT * FROM cso_current_affairs WHERE status = 'published' ORDER BY capsule_date DESC, updated_at DESC LIMIT 120`),
    safeAll(env.DB, `SELECT * FROM study_presets WHERE status = 'published' AND deleted_at IS NULL ORDER BY sort_order ASC, id ASC LIMIT 30`),
    safeAll(env.DB, `SELECT * FROM study_studio_meta`)
  ]);

  const metaMap = new Map();
  for (const m of studioMetaRows) metaMap.set(String(m.resource_key), m);

  const applyStudioMeta = (it) => {
    const m = metaMap.get(String(it.id));
    if (!m) return it;
    if (String(m.deleted_at || '').trim() || Number(m.is_enabled ?? 1) === 0) return null;
    return {
      ...it,
      study_section: (m.pillar_slug && STUDY_SECTIONS[m.pillar_slug]) ? m.pillar_slug : it.study_section,
      school_stage: m.school_stage || it.school_stage,
      school_class_label: m.class_grade || it.school_class_label,
      exam_board: m.board_exam || it.exam_board,
      subject_tag: m.subject_name || it.subject_tag,
      edition_tag: m.academic_edition || it.edition_tag,
      paper_year: m.pyq_year || it.paper_year,
      pdf_url: safeUrl(m.pdf_url || '') || it.pdf_url,
      file_size_label: m.pdf_size_label || it.file_size_label,
      page_count: Number(m.page_count || 0) || it.page_count,
      is_pinned: Number(m.is_pinned || 0),
      is_featured: Number(m.is_featured || 0),
      verified_official: Number(m.verified_official || 0)
    };
  };

  const guidesNorm = guideRows.map(normalizeGuideAsStudyItem).filter(Boolean).map(applyStudioMeta).filter(Boolean);
  const caNorm = caRows.map(normalizeCurrentAffairsRow).map(applyStudioMeta).filter(Boolean);
  const allItems = [...guidesNorm, ...caNorm];

  const sectionCounts = { all: allItems.length };
  for (const k of Object.keys(STUDY_SECTIONS)) sectionCounts[k] = 0;
  for (const it of allItems) {
    if (sectionCounts[it.study_section] !== undefined) sectionCounts[it.study_section] += 1;
  }

  const filtered = allItems.filter((it) => {
    if (section && section !== 'all' && it.study_section !== section) return false;
    if (stage && stage !== 'all' && it.school_stage !== stage) return false;
    if (classLbl && classLbl !== 'all' && !String(it.school_class_label || '').toLowerCase().includes(classLbl)) return false;
    if (stream && stream !== 'all' && it.school_stream !== stream) return false;
    if (board && board !== 'all' && it.school_board !== board) return false;
    if (kind && kind !== 'all' && it.school_resource_kind !== kind) return false;
    if (examBoard && examBoard !== 'all' && !`${it.exam_board} ${it.title_en}`.toLowerCase().includes(examBoard)) return false;
    if (subject && subject !== 'all' && !`${it.subject_tag} ${it.title_en}`.toLowerCase().includes(subject)) return false;
    if (district && district !== 'all' && !`${it.district_tag} ${it.title_en}`.toLowerCase().includes(district)) return false;
    if (year && year !== 'all' && String(it.paper_year || it.issue_month || '').indexOf(year) === -1) return false;
    if (month && month !== 'all' && String(it.issue_month || '').indexOf(month) === -1) return false;
    if (editionType && editionType !== 'all' && it.ca_edition_type !== editionType) return false;
    if (q && !matchesQuery(it, q)) return false;
    return true;
  });

  return json({
    ok: true,
    total: allItems.length,
    count: filtered.length,
    section_counts: sectionCounts,
    presets,
    items: filtered
  }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=120' });
}

export async function handlePublicStudyRequestsApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureStudyLibrarySchema(env.DB);
  const url = new URL(request.url);
  const sec = String(url.searchParams.get('section') || '').trim().toLowerCase();
  let sql = `SELECT id, study_section, school_stage, school_class_label, school_board, exam_board, subject_tag, paper_year, title_en, title_or, summary_en, contributor_name, contributor_district, upvote_count, status, published_slug, created_at FROM study_submissions WHERE submission_type = 'request' AND status IN ('pending', 'approved', 'fulfilled')`;
  const binds = [];
  if (sec && STUDY_SECTIONS[sec]) { sql += ` AND study_section = ?`; binds.push(sec); }
  sql += ` ORDER BY CASE WHEN status = 'fulfilled' THEN 1 ELSE 0 END, upvote_count DESC, created_at DESC LIMIT 100`;
  const items = await safeAll(env.DB, sql, binds);
  return json({ ok: true, count: items.length, items }, 200, { 'Cache-Control': 'no-store' });
}

export async function handlePublicStudyRequestUpvoteApi(request, env, id) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureStudyLibrarySchema(env.DB);
  const numId = Number(id);
  if (!numId) throw new HttpError(400, 'BAD_ID', 'Invalid request ID');
  await env.DB.prepare(`UPDATE study_submissions SET upvote_count = upvote_count + 1 WHERE id = ? AND submission_type = 'request'`).bind(numId).run();
  const row = await safeFirst(env.DB, `SELECT id, upvote_count FROM study_submissions WHERE id = ?`, [numId]);
  if (!row) throw new HttpError(404, 'NOT_FOUND', 'Request not found');
  return json({ ok: true, id: row.id, upvote_count: row.upvote_count });
}

export async function handlePublicStudySubmitApi(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  await ensureStudyLibrarySchema(env.DB);

  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'anon';
  const ipHash = await sha256Hex(`v477:${ip}`);
  const recent = await safeFirst(
    env.DB,
    `SELECT COUNT(*) AS cnt FROM study_submissions WHERE submitter_ip_hash = ? AND created_at >= datetime('now', '-1 hour')`,
    [ipHash]
  );
  if (Number((recent && recent.cnt) || 0) >= 3) {
    throw new HttpError(429, 'RATE_LIMITED', 'Rate limit reached (max 3 Vidya Daan submissions per hour). Please try again later.');
  }

  const ct = String(request.headers.get('Content-Type') || '').toLowerCase();
  let fields = {};
  let pdfFile = null;

  if (ct.includes('multipart/form-data')) {
    const fd = await request.formData();
    for (const [k, v] of fd.entries()) {
      if (typeof v === 'string') fields[k] = v;
      else if (k === 'pdf_file' && v && typeof v.arrayBuffer === 'function' && v.size > 0) pdfFile = v;
    }
  } else {
    fields = await readJson(request, 120000);
  }

  // Honeypot spam guard
  if (String(fields.website_hp || fields.honeypot || '').trim()) {
    return json({ ok: true, accepted: true, message: 'Thank you.' }, 200);
  }

  const subType = fields.submission_type === 'request' ? 'request' : 'share';
  const titleEn = String(fields.title_en || '').trim();
  if (titleEn.length < 4) throw validationError({ title_en: 'Please provide a clear title (at least 4 characters).' });
  if (subType === 'share' && String(fields.originality_confirmed || '') !== '1' && fields.originality_confirmed !== true) {
    throw validationError({ originality_confirmed: 'Please confirm originality / fair public educational sharing.' });
  }

  let pdfR2Key = '';
  let pdfFilename = '';
  let pdfSizeBytes = 0;

  if (pdfFile) {
    if (pdfFile.size > MAX_UPLOAD_BYTES) {
      throw new HttpError(413, 'FILE_TOO_LARGE', 'PDF file exceeds the 15 MB maximum upload limit.');
    }
    const buf = new Uint8Array(await pdfFile.arrayBuffer());
    // Strict %PDF- magic-byte validation (0x25 0x50 0x44 0x46 0x2D)
    if (buf.length < 5 || buf[0] !== 0x25 || buf[1] !== 0x50 || buf[2] !== 0x44 || buf[3] !== 0x46 || buf[4] !== 0x2d) {
      throw new HttpError(400, 'INVALID_PDF', 'Uploaded file failed %PDF- magic-byte verification. Only valid PDF files are accepted.');
    }
    const bucket = getBucket(env);
    const uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    pdfR2Key = `community-pending/${uid}.pdf`;
    pdfFilename = String(pdfFile.name || 'study-material.pdf').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120);
    pdfSizeBytes = buf.byteLength;
    if (bucket) {
      await bucket.put(pdfR2Key, buf, {
        httpMetadata: { contentType: 'application/pdf' },
        customMetadata: { original_name: pdfFilename, status: 'pending' }
      });
    }
  } else if (subType === 'share' && String(fields.notes_body || '').trim().length < 20) {
    throw validationError({ notes_body: 'Please upload a valid PDF (<= 15 MB) or enter structured study notes (at least 20 characters).' });
  }

  const section = STUDY_SECTIONS[fields.study_section] ? fields.study_section : 'notes';
  const res = await env.DB.prepare(
    `INSERT INTO study_submissions (
      submission_type, study_section, school_stage, school_class_label, school_board,
      exam_board, subject_tag, paper_year, variation_tag,
      title_en, title_or, summary_en, notes_body,
      pdf_r2_key, pdf_filename, pdf_size_bytes,
      contributor_name, contributor_district, contributor_role, contributor_contact,
      fulfills_request_id, upvote_count, status, submitter_ip_hash
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
  ).bind(
    subType, section,
    String(fields.school_stage || '').slice(0, 40),
    String(fields.school_class_label || '').slice(0, 60),
    String(fields.school_board || '').slice(0, 40),
    String(fields.exam_board || '').slice(0, 80),
    String(fields.subject_tag || '').slice(0, 80),
    String(fields.paper_year || '').slice(0, 20),
    String(fields.variation_tag || '').slice(0, 60),
    titleEn.slice(0, 220),
    String(fields.title_or || '').slice(0, 240),
    String(fields.summary_en || '').slice(0, 800),
    String(fields.notes_body || '').slice(0, 40000),
    pdfR2Key, pdfFilename, pdfSizeBytes,
    String(fields.contributor_name || 'Odisha Aspirant').slice(0, 100),
    String(fields.contributor_district || 'Odisha').slice(0, 60),
    String(fields.contributor_role || 'Student').slice(0, 60),
    String(fields.contributor_contact || '').slice(0, 120),
    fields.fulfills_request_id ? Number(fields.fulfills_request_id) : null,
    subType === 'request' ? 1 : 0,
    ipHash
  ).run();

  return json({
    ok: true,
    id: res.meta.last_row_id,
    submission_type: subType,
    status: 'pending',
    message: subType === 'share'
      ? 'Submitted to CSO Vidya Daan review queue! Once verified by our editors, your name & district credit will appear live.'
      : 'Your request is now live on the CSO Vidya Daan Community Wishlist Board!'
  }, 201);
}

// ============================================================================
// ADMIN ENDPOINTS — #7 Study Library (3 Tabs)
// ============================================================================
export async function handleAdminStudyLibraryApi(request, env, ctx = null, subPath = '') {
  const actor = await requireRole(request, env, STAFF_ROLES);
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') verifyCsrf(request);
  await ensureStudyLibrarySchema(env.DB);

  const url = new URL(request.url);
  const cleanSub = String(subPath || '').replace(/^\/+|\/+$/g, '');
  const parts = cleanSub ? cleanSub.split('/') : [];
  const area = parts[0] || 'resources';
  const id = parts[1] ? decodeURIComponent(parts[1]) : '';
  const action = parts[2] || '';

  // --- TAB 2: QUICK EXAM & SCHOOL PRESETS ---
  if (area === 'presets') {
    if (!id && method === 'GET') {
      const items = await safeAll(env.DB, `SELECT * FROM study_presets WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC LIMIT 100`);
      return json({ ok: true, items });
    }
    if (!id && method === 'POST') {
      const body = await readJson(request, 12000);
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) throw validationError({ title_en: 'Preset title is required.' });
      const key = slugify(body.preset_key || titleEn, `kit-${Date.now().toString(36)}`);
      const res = await env.DB.prepare(
        `INSERT INTO study_presets (preset_key, title_en, title_or, subtitle_en, subtitle_or, badge_label, target_url, filter_section, filter_query, sort_order, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        key, titleEn.slice(0, 140), String(body.title_or || '').slice(0, 160),
        String(body.subtitle_en || '').slice(0, 320), String(body.subtitle_or || '').slice(0, 320),
        String(body.badge_label || 'Starter Kit').slice(0, 40),
        safeUrl(body.target_url || '/study-library/'),
        String(body.filter_section || '').slice(0, 40),
        String(body.filter_query || '').slice(0, 80),
        Number(body.sort_order || 0),
        body.status === 'draft' ? 'draft' : 'published'
      ).run();
      const item = await safeFirst(env.DB, `SELECT * FROM study_presets WHERE id = ?`, [res.meta.last_row_id]);
      await purgeStudyCaches(request, '', ctx);
      return json({ ok: true, item }, 201);
    }
    if (id && (method === 'PUT' || method === 'PATCH')) {
      const prev = await safeFirst(env.DB, `SELECT * FROM study_presets WHERE id = ?`, [id]);
      if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Preset not found');
      const body = await readJson(request, 12000);
      await env.DB.prepare(
        `UPDATE study_presets SET title_en = ?, title_or = ?, subtitle_en = ?, subtitle_or = ?, badge_label = ?, target_url = ?, filter_section = ?, filter_query = ?, sort_order = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
      ).bind(
        String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 140),
        String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 160),
        String(body.subtitle_en !== undefined ? body.subtitle_en : prev.subtitle_en).slice(0, 320),
        String(body.subtitle_or !== undefined ? body.subtitle_or : prev.subtitle_or).slice(0, 320),
        String(body.badge_label !== undefined ? body.badge_label : prev.badge_label).slice(0, 40),
        body.target_url !== undefined ? safeUrl(body.target_url) : prev.target_url,
        String(body.filter_section !== undefined ? body.filter_section : prev.filter_section).slice(0, 40),
        String(body.filter_query !== undefined ? body.filter_query : prev.filter_query).slice(0, 80),
        Number(body.sort_order !== undefined ? body.sort_order : prev.sort_order),
        ['published', 'draft'].includes(body.status) ? body.status : prev.status,
        id
      ).run();
      const item = await safeFirst(env.DB, `SELECT * FROM study_presets WHERE id = ?`, [id]);
      await purgeStudyCaches(request, '', ctx);
      return json({ ok: true, item });
    }
    if (id && method === 'DELETE') {
      await env.DB.prepare(`UPDATE study_presets SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`).bind(id).run();
      await purgeStudyCaches(request, '', ctx);
      return json({ ok: true, deleted: true });
    }
  }

  // --- TAB 3: CSO VIDYA DAAN QUEUE (SUBMISSIONS + STUDENT REQUESTS) ---
  if (area === 'submissions') {
    if (!id && method === 'GET') {
      const subType = String(url.searchParams.get('type') || '').trim().toLowerCase();
      const stFilter = String(url.searchParams.get('status') || '').trim().toLowerCase();
      let sql = `SELECT * FROM study_submissions WHERE 1=1`;
      const binds = [];
      if (subType && ['share', 'request'].includes(subType)) { sql += ` AND submission_type = ?`; binds.push(subType); }
      if (stFilter && ['pending', 'approved', 'rejected', 'fulfilled'].includes(stFilter)) { sql += ` AND status = ?`; binds.push(stFilter); }
      sql += ` ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, upvote_count DESC, created_at DESC LIMIT 200`;
      const items = await safeAll(env.DB, sql, binds);
      return json({ ok: true, count: items.length, items });
    }
    if (id && action === 'pdf' && method === 'GET') {
      const row = await safeFirst(env.DB, `SELECT pdf_r2_key, pdf_filename FROM study_submissions WHERE id = ?`, [id]);
      if (!row || !row.pdf_r2_key) throw new HttpError(404, 'NOT_FOUND', 'No PDF attached to this submission.');
      const bucket = getBucket(env);
      if (!bucket) throw new HttpError(503, 'NO_BUCKET', 'R2 storage unavailable');
      const obj = await bucket.get(row.pdf_r2_key);
      if (!obj) throw new HttpError(404, 'NOT_FOUND', 'Pending PDF file not found in R2');
      return new Response(obj.body, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${row.pdf_filename || 'submission.pdf'}"`,
          'Cache-Control': 'no-store'
        }
      });
    }
    if (id && action === 'approve' && method === 'POST') {
      const sub = await safeFirst(env.DB, `SELECT * FROM study_submissions WHERE id = ?`, [id]);
      if (!sub) throw new HttpError(404, 'NOT_FOUND', 'Submission not found');
      const body = await readJson(request, 20000).catch(() => ({}));

      let publicPdfUrl = '';
      if (sub.pdf_r2_key) {
        const bucket = getBucket(env);
        const approvedKey = `study-library/community-${sub.id}-${slugify(sub.title_en, 'notes').slice(0, 48)}.pdf`;
        if (bucket) {
          const obj = await bucket.get(sub.pdf_r2_key);
          if (obj) {
            await bucket.put(approvedKey, await obj.arrayBuffer(), {
              httpMetadata: { contentType: 'application/pdf' }
            });
            await bucket.delete(sub.pdf_r2_key).catch(() => {});
            publicPdfUrl = `/files/${approvedKey}`;
          }
        }
      }

      const slug = sanitizeStudySlug(body.slug || sub.title_en, `vidya-daan-${sub.id}`);
      const guideId = `ig_vd_${Date.now().toString(36)}_${sub.id}`;
      const sizeLbl = sub.pdf_size_bytes ? `${(sub.pdf_size_bytes / (1024 * 1024)).toFixed(2)} MB PDF` : 'Structured Notes';
      await env.DB.prepare(
        `INSERT INTO informative_guides (
          id, slug, category, title_en, title_or, summary_en, body_en,
          study_section, school_stage, school_class_label, school_board,
          exam_board, subject_tag, paper_year, edition_tag, file_size_label, pdf_url,
          contributor_name, contributor_district, contributor_role, status, author_email
        ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Community Verified', ?, ?, ?, ?, ?, 'published', ?)`
      ).bind(
        guideId, slug,
        String(body.title_en || sub.title_en).slice(0, 240),
        String(body.title_or || sub.title_or || '').slice(0, 260),
        String(body.summary_en || sub.summary_en || `Community verified resource shared by ${sub.contributor_name} (${sub.contributor_district}).`).slice(0, 1000),
        String(body.notes_body || sub.notes_body || '').slice(0, 40000),
        STUDY_SECTIONS[sub.study_section] ? sub.study_section : 'notes',
        sub.school_stage || '', sub.school_class_label || '', sub.school_board || '',
        sub.exam_board || 'Odisha & Central', sub.subject_tag || 'General Studies', sub.paper_year || '',
        sizeLbl, publicPdfUrl,
        sub.contributor_name || 'Odisha Contributor', sub.contributor_district || 'Odisha', sub.contributor_role || 'Student',
        actor.email || 'admin'
      ).run();

      await env.DB.prepare(`UPDATE study_submissions SET status = 'approved', published_slug = ?, reviewed_at = datetime('now') WHERE id = ?`).bind(slug, id).run();
      if (sub.fulfills_request_id) {
        await env.DB.prepare(`UPDATE study_submissions SET status = 'fulfilled', published_slug = ?, reviewed_at = datetime('now') WHERE id = ?`).bind(slug, sub.fulfills_request_id).run();
      }
      await audit(env, request, actor, 'study_submission.approve', 'study_submissions', String(id), { slug });
      await purgeStudyCaches(request, slug, ctx);
      return json({ ok: true, approved: true, slug, guide_id: guideId });
    }
    if (id && action === 'reject' && method === 'POST') {
      const sub = await safeFirst(env.DB, `SELECT pdf_r2_key FROM study_submissions WHERE id = ?`, [id]);
      if (!sub) throw new HttpError(404, 'NOT_FOUND', 'Submission not found');
      if (sub.pdf_r2_key) {
        const bucket = getBucket(env);
        if (bucket) await bucket.delete(sub.pdf_r2_key).catch(() => {});
      }
      await env.DB.prepare(`DELETE FROM study_submissions WHERE id = ?`).bind(id).run();
      await audit(env, request, actor, 'study_submission.reject_purge', 'study_submissions', String(id), {});
      return json({ ok: true, rejected: true, purged_r2: Boolean(sub.pdf_r2_key) });
    }
  }

  // --- TAB 1: STUDY RESOURCES (informative_guides) + BULK R2 PDF IMPORTER ---
  if (area === 'resources' && id === 'bulk-import' && method === 'POST') {
    const body = await readJson(request, 60000);
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) throw validationError({ items: 'Provide at least 1 PDF entry to import.' });
    const created = [];
    for (const raw of items.slice(0, 40)) {
      const titleEn = String(raw.title_en || '').trim();
      if (!titleEn) continue;
      const slug = sanitizeStudySlug(raw.slug || titleEn, `study-${Date.now().toString(36)}-${created.length}`);
      const gid = `ig_sl_${Date.now().toString(36)}_${created.length}_${Math.random().toString(36).slice(2, 5)}`;
      const sec = STUDY_SECTIONS[raw.study_section] ? raw.study_section : 'notes';
      await env.DB.prepare(
        `INSERT INTO informative_guides (id, slug, category, title_en, title_or, summary_en, study_section, school_stage, school_class_label, school_board, school_resource_kind, edition_tag, exam_board, subject_tag, paper_year, issue_month, ca_edition_type, page_count, file_size_label, pdf_url, status, author_email)
         VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        gid, slug, titleEn.slice(0, 240), String(raw.title_or || '').slice(0, 260),
        String(raw.summary_en || '').slice(0, 1000), sec,
        String(raw.school_stage || ''), String(raw.school_class_label || ''), String(raw.school_board || ''),
        String(raw.school_resource_kind || ''), String(raw.edition_tag || '2026-27 Revised Edition'),
        String(raw.exam_board || 'Odisha & Central'), String(raw.subject_tag || ''),
        String(raw.paper_year || ''), String(raw.issue_month || ''), String(raw.ca_edition_type || ''),
        Number(raw.page_count || 0), String(raw.file_size_label || ''), safeUrl(raw.pdf_url || ''),
        raw.status === 'draft' ? 'draft' : 'published', actor.email || 'admin'
      ).run();
      created.push({ id: gid, slug, title_en: titleEn });
    }
    await purgeStudyCaches(request, '', ctx);
    return json({ ok: true, imported: created.length, items: created }, 201);
  }

  if (!id && method === 'GET') {
    const showTrash = url.searchParams.get('trash') === '1';
    const sec = String(url.searchParams.get('section') || '').trim().toLowerCase();
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    let sql = `SELECT * FROM informative_guides WHERE ${showTrash ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'}`;
    const binds = [];
    if (sec && STUDY_SECTIONS[sec]) { sql += ` AND study_section = ?`; binds.push(sec); }
    sql += ` ORDER BY is_pinned DESC, updated_at DESC LIMIT 300`;
    const rows = await safeAll(env.DB, sql, binds);
    let items = rows.map(normalizeGuideAsStudyItem).filter(Boolean);
    if (q) items = items.filter((it) => matchesQuery(it, q));
    return json({ ok: true, count: items.length, items });
  }

  if (!id && method === 'POST') {
    const body = await readJson(request, 80000);
    const titleEn = String(body.title_en || '').trim();
    if (!titleEn) throw validationError({ title_en: 'Resource English title is required.' });
    const rawSlug = slugify(body.slug || titleEn, '');
    if (RESERVED_STUDY_SLUGS.includes(rawSlug)) {
      throw validationError({ slug: `Slug "${rawSlug}" is reserved for a Study Library route.` });
    }
    const slug = sanitizeStudySlug(body.slug || titleEn, `study-${Date.now().toString(36)}`);
    const gid = `ig_sl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const sec = STUDY_SECTIONS[body.study_section] ? body.study_section : 'notes';

    await env.DB.prepare(
      `INSERT INTO informative_guides (
        id, slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or,
        study_section, school_stage, school_class_label, school_stream, school_board, school_resource_kind,
        edition_tag, exam_board, subject_tag, district_tag, paper_year, issue_month, ca_edition_type,
        page_count, file_size_label, marking_scheme_en, marking_scheme_or, pdf_url,
        topics_json, flashcards_json, faqs_json, corrigendum_json,
        contributor_name, contributor_district, contributor_role, status, author_email
      ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      gid, slug, titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
      String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
      String(body.body_en || '').slice(0, 50000), String(body.body_or || '').slice(0, 50000),
      sec, String(body.school_stage || ''), String(body.school_class_label || ''),
      String(body.school_stream || ''), String(body.school_board || ''), String(body.school_resource_kind || ''),
      String(body.edition_tag || ''), String(body.exam_board || ''), String(body.subject_tag || ''),
      String(body.district_tag || ''), String(body.paper_year || ''), String(body.issue_month || ''),
      String(body.ca_edition_type || ''), Number(body.page_count || 0), String(body.file_size_label || ''),
      String(body.marking_scheme_en || ''), String(body.marking_scheme_or || ''), safeUrl(body.pdf_url || ''),
      typeof body.topics_json === 'string' ? body.topics_json : JSON.stringify(body.topics || []),
      typeof body.flashcards_json === 'string' ? body.flashcards_json : JSON.stringify(body.flashcards || []),
      typeof body.faqs_json === 'string' ? body.faqs_json : JSON.stringify(body.faqs || []),
      typeof body.corrigendum_json === 'string' ? body.corrigendum_json : JSON.stringify(body.corrigendum || {}),
      String(body.contributor_name || ''), String(body.contributor_district || ''), String(body.contributor_role || ''),
      body.status === 'draft' ? 'draft' : 'published', actor.email || 'admin'
    ).run();

    const item = normalizeGuideAsStudyItem(await safeFirst(env.DB, `SELECT * FROM informative_guides WHERE id = ?`, [gid]));
    await audit(env, request, actor, 'study_resource.create', 'informative_guides', gid, { slug, section: sec });
    await purgeStudyCaches(request, slug, ctx);
    return json({ ok: true, item }, 201);
  }

  if (id && action === 'revisions' && method === 'GET') {
    const rows = await safeAll(env.DB, `SELECT id, version_no, title, status, snapshot_json, edited_by, change_note, created_at FROM content_revisions WHERE post_id = ? ORDER BY id DESC LIMIT 5`, [`study_guides:${id}`]);
    return json({ ok: true, revisions: rows });
  }
  if (id && action === 'rollback' && method === 'POST') {
    const body = await readJson(request, 4000);
    const rev = await safeFirst(env.DB, `SELECT * FROM content_revisions WHERE id = ? AND post_id = ?`, [body.revision_id, `study_guides:${id}`]);
    if (!rev) throw new HttpError(404, 'NOT_FOUND', 'Revision not found');
    const s = JSON.parse(rev.snapshot_json || '{}');
    await env.DB.prepare(
      `UPDATE informative_guides SET title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, body_en = ?, body_or = ?, study_section = ?, pdf_url = ?, edition_tag = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(s.title_en || '', s.title_or || '', s.summary_en || '', s.summary_or || '', s.body_en || '', s.body_or || '', s.study_section || 'notes', s.pdf_url || '', s.edition_tag || '', s.status || 'draft', id).run();
    await purgeStudyCaches(request, s.slug || '', ctx);
    return json({ ok: true, restored: true });
  }
  if (id && action === 'restore' && method === 'POST') {
    await env.DB.prepare(`UPDATE informative_guides SET deleted_at = NULL, status = 'draft', updated_at = datetime('now') WHERE id = ?`).bind(id).run();
    await purgeStudyCaches(request, '', ctx);
    return json({ ok: true, restored: true });
  }
  if (id && !action && (method === 'PUT' || method === 'PATCH')) {
    const prev = await safeFirst(env.DB, `SELECT * FROM informative_guides WHERE id = ?`, [id]);
    if (!prev) throw new HttpError(404, 'NOT_FOUND', 'Study resource not found');
    await saveStudyRevision(env.DB, id, prev, 'Auto-snapshot before edit', actor.email);
    const body = await readJson(request, 80000);
    const sec = STUDY_SECTIONS[body.study_section] ? body.study_section : (prev.study_section || 'notes');
    await env.DB.prepare(
      `UPDATE informative_guides SET
        title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, body_en = ?, body_or = ?,
        study_section = ?, school_stage = ?, school_class_label = ?, school_stream = ?, school_board = ?, school_resource_kind = ?,
        edition_tag = ?, exam_board = ?, subject_tag = ?, district_tag = ?, paper_year = ?, issue_month = ?, ca_edition_type = ?,
        page_count = ?, file_size_label = ?, marking_scheme_en = ?, marking_scheme_or = ?, pdf_url = ?,
        topics_json = ?, flashcards_json = ?, faqs_json = ?, corrigendum_json = ?,
        contributor_name = ?, contributor_district = ?, contributor_role = ?, status = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).bind(
      String(body.title_en !== undefined ? body.title_en : prev.title_en).slice(0, 240),
      String(body.title_or !== undefined ? body.title_or : prev.title_or).slice(0, 260),
      String(body.summary_en !== undefined ? body.summary_en : prev.summary_en).slice(0, 1200),
      String(body.summary_or !== undefined ? body.summary_or : prev.summary_or).slice(0, 1200),
      String(body.body_en !== undefined ? body.body_en : prev.body_en).slice(0, 50000),
      String(body.body_or !== undefined ? body.body_or : prev.body_or).slice(0, 50000),
      sec,
      String(body.school_stage !== undefined ? body.school_stage : (prev.school_stage || '')),
      String(body.school_class_label !== undefined ? body.school_class_label : (prev.school_class_label || '')),
      String(body.school_stream !== undefined ? body.school_stream : (prev.school_stream || '')),
      String(body.school_board !== undefined ? body.school_board : (prev.school_board || '')),
      String(body.school_resource_kind !== undefined ? body.school_resource_kind : (prev.school_resource_kind || '')),
      String(body.edition_tag !== undefined ? body.edition_tag : (prev.edition_tag || '')),
      String(body.exam_board !== undefined ? body.exam_board : (prev.exam_board || '')),
      String(body.subject_tag !== undefined ? body.subject_tag : (prev.subject_tag || '')),
      String(body.district_tag !== undefined ? body.district_tag : (prev.district_tag || '')),
      String(body.paper_year !== undefined ? body.paper_year : (prev.paper_year || '')),
      String(body.issue_month !== undefined ? body.issue_month : (prev.issue_month || '')),
      String(body.ca_edition_type !== undefined ? body.ca_edition_type : (prev.ca_edition_type || '')),
      Number(body.page_count !== undefined ? body.page_count : (prev.page_count || 0)),
      String(body.file_size_label !== undefined ? body.file_size_label : (prev.file_size_label || '')),
      String(body.marking_scheme_en !== undefined ? body.marking_scheme_en : (prev.marking_scheme_en || '')),
      String(body.marking_scheme_or !== undefined ? body.marking_scheme_or : (prev.marking_scheme_or || '')),
      body.pdf_url !== undefined ? safeUrl(body.pdf_url) : (prev.pdf_url || ''),
      body.topics_json !== undefined ? String(body.topics_json) : (Array.isArray(body.topics) ? JSON.stringify(body.topics) : (prev.topics_json || '[]')),
      body.flashcards_json !== undefined ? String(body.flashcards_json) : (Array.isArray(body.flashcards) ? JSON.stringify(body.flashcards) : (prev.flashcards_json || '[]')),
      body.faqs_json !== undefined ? String(body.faqs_json) : (Array.isArray(body.faqs) ? JSON.stringify(body.faqs) : (prev.faqs_json || '[]')),
      body.corrigendum_json !== undefined ? String(body.corrigendum_json) : (body.corrigendum ? JSON.stringify(body.corrigendum) : (prev.corrigendum_json || '{}')),
      String(body.contributor_name !== undefined ? body.contributor_name : (prev.contributor_name || '')),
      String(body.contributor_district !== undefined ? body.contributor_district : (prev.contributor_district || '')),
      String(body.contributor_role !== undefined ? body.contributor_role : (prev.contributor_role || '')),
      ['published', 'draft'].includes(body.status) ? body.status : prev.status,
      id
    ).run();
    const item = normalizeGuideAsStudyItem(await safeFirst(env.DB, `SELECT * FROM informative_guides WHERE id = ?`, [id]));
    await purgeStudyCaches(request, prev.slug, ctx);
    return json({ ok: true, item });
  }
  if (id && !action && method === 'DELETE') {
    const prev = await safeFirst(env.DB, `SELECT slug FROM informative_guides WHERE id = ?`, [id]);
    if (url.searchParams.get('purge') === '1') {
      await env.DB.prepare(`DELETE FROM informative_guides WHERE id = ?`).bind(id).run();
    } else {
      await env.DB.prepare(`UPDATE informative_guides SET deleted_at = datetime('now'), status = 'draft', updated_at = datetime('now') WHERE id = ?`).bind(id).run();
    }
    await purgeStudyCaches(request, prev ? prev.slug : '', ctx);
    return json({ ok: true, deleted: true });
  }

  throw new HttpError(404, 'NOT_FOUND', `Unknown admin study-library route: ${cleanSub}`);
}

// ============================================================================
// DISTRACTION-FREE 780px SSR STUDY READER (/study-library/<slug>)
// ============================================================================
export async function renderStudyDetailPage(request, env, slug) {
  if (!env || !env.DB || !slug || RESERVED_STUDY_SLUGS.includes(slug.toLowerCase())) return null;
  await ensureStudyLibrarySchema(env.DB);
  let item = null;
  const raw = await safeFirst(env.DB, `SELECT * FROM informative_guides WHERE slug = ? AND status = 'published' AND deleted_at IS NULL LIMIT 1`, [slug]);
  if (raw) {
    item = normalizeGuideAsStudyItem(raw);
    if (!item) {
      item = normalizeGuideAsStudyItem({ ...raw, study_section: 'notes' });
    }
  } else if (slug.startsWith('ca-')) {
    const allCa = await safeAll(env.DB, `SELECT * FROM cso_current_affairs WHERE status = 'published' LIMIT 120`);
    const found = allCa.map(normalizeCurrentAffairsRow).find((x) => x.slug === slug);
    if (found) item = found;
  }
  if (!item) return null;

  const sMeta = await safeFirst(env.DB, `SELECT * FROM study_studio_meta WHERE resource_key = ? LIMIT 1`, [String(item.id)]);
  if (sMeta) {
    if (String(sMeta.deleted_at || '').trim() || Number(sMeta.is_enabled ?? 1) === 0) return null;
    if (sMeta.pillar_slug && STUDY_SECTIONS[sMeta.pillar_slug]) item.study_section = sMeta.pillar_slug;
    if (sMeta.school_stage) item.school_stage = sMeta.school_stage;
    if (sMeta.class_grade) item.school_class_label = sMeta.class_grade;
    if (sMeta.board_exam) item.exam_board = sMeta.board_exam;
    if (sMeta.subject_name) item.subject_tag = sMeta.subject_name;
    if (sMeta.academic_edition) item.edition_tag = sMeta.academic_edition;
    if (sMeta.pyq_year) item.paper_year = sMeta.pyq_year;
    if (sMeta.pdf_url) item.pdf_url = safeUrl(sMeta.pdf_url) || item.pdf_url;
    if (sMeta.pdf_size_label) item.file_size_label = sMeta.pdf_size_label;
    if (Number(sMeta.page_count || 0) > 0) item.page_count = Number(sMeta.page_count);
    const metaTopics = parseJsonArr(sMeta.key_topics_en_or_json);
    if (metaTopics.length) {
      item.topics = metaTopics.map((t) => (typeof t === 'string' ? t : (t.en || t.or || ''))).filter(Boolean);
    }
    if (sMeta.updated_at && String(sMeta.updated_at) > String(item.updated_at || '')) item.updated_at = sMeta.updated_at;
  }

  const secMeta = STUDY_SECTIONS[item.study_section] || STUDY_SECTIONS.notes;
  const canonical = `https://csodisha.com/study-library/${encodeURIComponent(item.slug)}`;
  const corr = item.corrigendum || {};
  const corrDate = String(corr.updated_date || corr.date || '').trim();
  const corrNote = String(corr.note_en || corr.note || '').trim();

  const [matchJobs, matchExams, relatedGuides] = await Promise.all([
    safeAll(env.DB, `SELECT slug, title_en, organisation_en, last_date FROM job_articles WHERE is_published = 1 AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 3`),
    safeAll(env.DB, `SELECT slug, title_en, category, exam_date FROM exam_updates WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 3`),
    safeAll(env.DB, `SELECT slug, title_en, study_section, exam_board, edition_tag FROM informative_guides WHERE status = 'published' AND deleted_at IS NULL AND slug != ? AND study_section != '' ORDER BY CASE WHEN study_section = ? THEN 0 ELSE 1 END, updated_at DESC LIMIT 4`, [item.slug, item.study_section])
  ]);

  const cell1Val = item.study_section === 'school'
    ? `${SCHOOL_BOARDS[item.school_board] || item.school_board || 'SCERT / BSE Odisha'}${item.school_class_label ? ` · ${item.school_class_label}` : ''}`
    : (item.exam_board || 'Odisha & Central Exams');
  const cell2Val = `${secMeta.en}${item.subject_tag ? ` · ${item.subject_tag}` : ''}`;
  const cell3Val = item.marking_scheme_en || (item.school_stage && SCHOOL_STAGES[item.school_stage] ? SCHOOL_STAGES[item.school_stage].en : (item.paper_year ? `Paper Year: ${item.paper_year}` : 'Bilingual Study Guide'));
  const cell4Val = `${item.edition_tag || '2026–27 Verified'}${item.file_size_label ? ` · ${item.file_size_label}` : (item.page_count ? ` · ${item.page_count} pages` : '')}`;

  const topics = item.topics.length
    ? item.topics.map((t) => (typeof t === 'string' ? t : (t.title || t.label || ''))).filter(Boolean)
    : ['Core Concepts & High-Yield Summary', 'Key Odisha / Exam-Specific Facts', 'Revision & Formula Check', 'Previous Year Questions Practice'];

  const flashcards = item.flashcards.filter((f) => f && (f.front || f.term) && (f.back || f.answer));
  const faqs = item.faqs.filter((f) => f && (f.q || f.question) && (f.a || f.answer));

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: item.title_en,
    description: item.summary_en || item.title_en,
    url: canonical,
    dateModified: item.updated_at || new Date().toISOString().slice(0, 10),
    author: { '@type': 'Organization', name: item.contributor_name ? `${item.contributor_name} (CSO Vidya Daan)` : 'Common Sense Odisha', url: 'https://csodisha.com/' },
    publisher: { '@type': 'Organization', name: 'Common Sense Odisha', url: 'https://csodisha.com/' }
  };
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
      { '@type': 'ListItem', position: 2, name: 'Study Library', item: 'https://csodisha.com/study-library/' },
      { '@type': 'ListItem', position: 3, name: secMeta.en, item: `https://csodisha.com/study-library/${encodeURIComponent(item.study_section)}/` },
      { '@type': 'ListItem', position: 4, name: item.title_en, item: canonical }
    ]
  };
  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${item.title_en} — Key Topics & Syllabus Checklist`,
    numberOfItems: topics.length,
    itemListElement: topics.slice(0, 20).map((tp, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: String(tp)
    }))
  };

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${item.title_en}\nStudy Notes & PDF: ${canonical}`)}`;
  const flagHref = `/community/?channel=study-groups-notes&flag=${encodeURIComponent(item.slug)}`;

  const topicsHtml = topics.map((tp, idx) => (
    `<li class="slr-check-item"><label class="slr-check-lbl"><input type="checkbox" class="slr-topic-cb" data-topic-idx="${idx}"><span>${escHtml(tp)}</span></label></li>`
  )).join('');

  const flipHtml = flashcards.length
    ? `<section id="sec-flashcards" class="slr-section"><h2>Key Terms &amp; Formula Flip Cards</h2><div class="slr-flip-grid">${flashcards.map((fc) => `<details class="slr-flip-card"><summary>${escHtml(fc.front || fc.term)}</summary><p>${escHtml(fc.back || fc.answer)}</p></details>`).join('')}</div></section>`
    : '';

  const pdfRel = item.contributor_name ? 'ugc nofollow noopener noreferrer' : 'noopener noreferrer';
  const pdfHtml = item.pdf_url
    ? `<section id="sec-pdf" class="slr-section slr-pdf-box">
        <div class="slr-pdf-head">
          <h2>Embedded PDF Reader</h2>
          <div class="slr-pdf-acts">
            <button type="button" class="jv-btn jv-btn--primary" id="csoStudyPdfToggle" data-pdf-url="${escHtml(item.pdf_url)}">📖 Open Inline PDF Viewer</button>
            <button type="button" class="jv-btn" id="csoStudyPdfFull" hidden>⤢ Full Screen</button>
            <a class="jv-btn" href="${escHtml(item.pdf_url)}" target="_blank" rel="${pdfRel}" download>Download PDF ↓</a>
          </div>
        </div>
        <div id="csoStudyPdfMount" class="slr-pdf-mount" hidden></div>
      </section>`
    : '';

  const faqHtml = faqs.length
    ? `<section id="sec-faqs" class="slr-section"><h2>Frequently Asked Questions</h2>${faqs.map((f) => `<details class="slr-faq-item"><summary>${escHtml(f.q || f.question)}</summary><p>${escHtml(f.a || f.answer)}</p></details>`).join('')}</section>`
    : '';

  const jobsCrossHtml = matchJobs.length
    ? `<div class="slr-cross-col"><h3>Matching Live Jobs</h3>${matchJobs.map((j) => `<a class="slr-cross-card" href="/jobs/${encodeURIComponent(j.slug)}"><strong>${escHtml(j.title_en)}</strong><span>${escHtml(j.organisation_en || 'Verified Recruitment')}</span></a>`).join('')}</div>`
    : '';
  const examsCrossHtml = matchExams.length
    ? `<div class="slr-cross-col"><h3>Upcoming Exam Updates</h3>${matchExams.map((e) => `<a class="slr-cross-card" href="/exam-updates/${encodeURIComponent(e.slug)}"><strong>${escHtml(e.title_en)}</strong><span>${escHtml(e.exam_date || e.category || 'Exam Update')}</span></a>`).join('')}</div>`
    : '';
  const relatedHtml = relatedGuides.length
    ? `<section id="sec-related" class="slr-section"><h2>Related Study Resources</h2><div class="slr-rel-grid">${relatedGuides.map((r) => `<a class="slr-cross-card" href="/study-library/${encodeURIComponent(r.slug)}"><strong>${escHtml(r.title_en)}</strong><span>${escHtml(r.exam_board || r.study_section)}</span></a>`).join('')}</div></section>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
  <meta name="theme-color" content="#14532d">
  <title>${escHtml(item.title_en)} | Study Library | Common Sense Odisha</title>
  <meta name="description" content="${escHtml(item.summary_en || item.title_en)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escHtml(item.title_en)}">
  <meta property="og:description" content="${escHtml(item.summary_en || item.title_en)}">
  <meta property="og:url" content="${canonical}">
  <link rel="icon" href="/assets/img/favicon-32x32.png?v=20261126v330" type="image/png" sizes="32x32">
  <link rel="icon" href="/favicon.ico?v=20261126v330" sizes="any">
  ${CSO_SHELL_HEAD_LINKS}
  <link rel="stylesheet" href="/assets/css/study-library-v477.css?v=20261201v535">
  <script src="/assets/js/study-reader-v477.js?v=20261201v535" defer></script>
  <script type="application/ld+json">${JSON.stringify(articleLd)}</script>
  <script type="application/ld+json">${JSON.stringify(breadcrumbLd)}</script>
  <script type="application/ld+json">${JSON.stringify(itemListLd)}</script>
</head>
<body class="cso-portal-page" data-cso-portal="study-library" data-cso-study-slug="${escHtml(item.slug)}">
${CSO_SHELL_HEADER}
<main id="main-content" class="cso-v466-main">
  <article class="slr-reader-wrap" data-study-slug="${escHtml(item.slug)}" data-study-title="${escHtml(item.title_en)}">
    <nav class="slr-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a> <span aria-hidden="true">›</span>
      <a href="/study-library/">Study Library</a> <span aria-hidden="true">›</span>
      <a href="/study-library/${encodeURIComponent(item.study_section)}/">${escHtml(secMeta.en)}</a>
    </nav>

    <header class="slr-masthead">
      <div class="slr-badges">
        <span class="jv-chip jv-chip--cat">${escHtml(secMeta.icon)} ${escHtml(secMeta.en)}</span>
        ${item.edition_tag ? `<span class="jv-chip sl-chip-edition">${escHtml(item.edition_tag)}</span>` : ''}
        ${corrDate ? `<span class="jv-chip sl-chip-updated">Updated • ${escHtml(corrDate)}</span>` : ''}
        ${item.contributor_name ? `<span class="jv-chip sl-chip-verified">✓ Community Verified · Shared by ${escHtml(item.contributor_name)}${item.contributor_district ? `, ${escHtml(item.contributor_district)}` : ''}</span>` : ''}
      </div>
      <h1>${escHtml(item.title_en)}</h1>
      ${item.title_or ? `<p class="slr-title-or">${escHtml(item.title_or)}</p>` : ''}
      <div class="slr-actions-bar">
        ${item.pdf_url ? `<a class="jv-btn jv-btn--primary" href="${escHtml(item.pdf_url)}" target="_blank" rel="${pdfRel}">Download PDF ↓</a>` : ''}
        <button type="button" class="jv-btn" id="csoStudySavePackBtn" data-slug="${escHtml(item.slug)}" data-title="${escHtml(item.title_en)}">★ Save to My Study Pack</button>
        <button type="button" class="jv-btn" id="csoStudyPrintBtn">🖨 Clean Print</button>
        <a class="jv-btn jv-btn--wa" href="${escHtml(waHref)}" target="_blank" rel="noopener noreferrer">🟢 WhatsApp Share</a>
        <a class="jv-btn" href="${escHtml(flagHref)}">⚑ Flag Outdated / Issue</a>
      </div>
    </header>

    <section id="sec-keyfacts" class="slr-top-box" aria-label="Study Resource Key Facts">
      <div class="slr-key-facts">
        <div class="slr-kf-cell"><span class="slr-kf-k">Board / Class or Exam</span><strong class="slr-kf-v">${escHtml(cell1Val)}</strong></div>
        <div class="slr-kf-cell"><span class="slr-kf-k">Section &amp; Subject</span><strong class="slr-kf-v">${escHtml(cell2Val)}</strong></div>
        <div class="slr-kf-cell"><span class="slr-kf-k">Pattern / Scope</span><strong class="slr-kf-v">${escHtml(cell3Val)}</strong></div>
        <div class="slr-kf-cell"><span class="slr-kf-k">Edition / File Format</span><strong class="slr-kf-v">${escHtml(cell4Val)}</strong>${corrDate ? `<span class="slr-kf-updated">Updated • ${escHtml(corrDate)}</span>` : ''}</div>
      </div>
    </section>

    ${corrNote ? `<aside class="slr-corrigendum" role="note"><strong>Official Update / Revision${corrDate ? ` (${escHtml(corrDate)})` : ''}:</strong> ${escHtml(corrNote)}</aside>` : ''}

    <nav class="slr-jump-bar" aria-label="Jump to section">
      <a href="#sec-keyfacts">Key Facts</a>
      <a href="#sec-overview">Study Notes</a>
      <a href="#sec-checklist">Revision Checklist</a>
      ${flashcards.length ? '<a href="#sec-flashcards">Flip Cards</a>' : ''}
      ${item.pdf_url ? '<a href="#sec-pdf">Inline PDF</a>' : ''}
      ${faqs.length ? '<a href="#sec-faqs">FAQs</a>' : ''}
      <a href="#sec-related">Related</a>
    </nav>

    <section id="sec-overview" class="slr-section">
      <h2>Study Overview &amp; Notes</h2>
      ${item.summary_en ? `<p class="slr-lead">${escHtml(item.summary_en)}</p>` : ''}
      ${item.summary_or ? `<p class="slr-lead-or">${escHtml(item.summary_or)}</p>` : ''}
      ${item.body_en ? `<div class="slr-body-text">${escHtml(item.body_en)}</div>` : ''}
      ${item.body_or ? `<div class="slr-body-text slr-body-or">${escHtml(item.body_or)}</div>` : ''}
    </section>

    <section id="sec-checklist" class="slr-section slr-check-box">
      <div class="slr-check-head">
        <h2>Topic / Chapter Revision Checklist</h2>
        <span id="csoStudyRevProgress" class="jv-count-pill">0 / ${topics.length} Revised</span>
      </div>
      <p class="slr-check-hint">Synced automatically with your local My Study Pack progress tracker.</p>
      <ul id="cso-study-rev-checklist" class="slr-check-list" data-study-slug="${escHtml(item.slug)}">${topicsHtml}</ul>
    </section>

    ${flipHtml}
    ${pdfHtml}
    ${faqHtml}

    <section class="slr-section slr-cross-wrap">
      ${jobsCrossHtml}
      ${examsCrossHtml}
    </section>
    ${relatedHtml}
  </article>
</main>
${CSO_SHELL_FOOTER}
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60'
    }
  });
}

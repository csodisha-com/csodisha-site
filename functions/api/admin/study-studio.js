/**
 * Admin Studio & Public Sync — Study Library Studio API (v549)
 * Routes:
 *   GET/POST /api/admin/study-library  (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET/POST /api/admin/study-studio   (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/study-live    (public SWR, or ?preview=draft no-store for authenticated admins)
 * Non-destructive companion tables — preserves 100% of Bucket A `informative_guides`,
 * `cso_current_affairs`, `study_presets`, `study_submissions`, `media_files` & R2 `CSO_FILES`.
 */
import { requireAdmin } from './ai-providers.js';
import { ensureMediaFilesSchema } from './files.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import { pingIndexNowUrls } from '../../_lib/indexnow-pinger.js';
import {
  ensureStudyLibrarySchema,
  sanitizeStudySlug,
  STUDY_SECTIONS,
  SCHOOL_STAGES,
  SCHOOL_BOARDS
} from '../../_lib/study-library-v477.js';
import {
  ensureStudyHierarchySchema,
  getStudyCategoriesCatalog,
  getCanonicalCategory,
  getCanonicalSubcategory,
  slugifyHierarchy,
  humanizeSlug,
  normalizeNotePath
} from '../../_lib/study-hierarchy-v535.js';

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

const VERIFIED_OFFICIAL_RE = /^(?:\/files\/|https?:\/\/(?:[^/]+\.)?(?:gov\.in|nic\.in|ac\.in|osepa\.odisha\.gov\.in|ncert\.nic\.in|bseodisha\.ac\.in|chseodisha\.nic\.in|opsc\.gov\.in|ossc\.gov\.in|osssc\.gov\.in|nta\.ac\.in|cbse\.gov\.in)(?:\/|$))/i;

const DEFAULT_PORTAL_CONFIG = {
  academic_edition_default: '2026–27 Verified',
  show_starter_kits: true,
  show_featured_rail: true,
  show_school_scholarship_strip: true,
  show_lms_quiz_crosslinks: true,
  show_jobs_crosslinks: true,
  vidya_daan_enabled: true,
  featured_slugs: [],
  school_stages: [
    { key: 'foundational-n-2', label_en: 'Nursery–Class 2 (Foundational)', label_or: 'ନର୍ସରୀ–୨ୟ (ମୌଳିକ)', enabled: true },
    { key: 'preparatory-3-5', label_en: 'Classes 3–5 (Preparatory)', label_or: '୩ୟ–୫ମ (ପ୍ରସ୍ତୁତି)', enabled: true },
    { key: 'middle-6-8', label_en: 'Classes 6–8 (Middle)', label_or: '୬ଷ୍ଠ–୮ମ (ମାଧ୍ୟମିକ)', enabled: true },
    { key: 'secondary-9-12', label_en: 'Classes 9–12 (Secondary & +2)', label_or: '୯ମ–୧୨ଶ (ଉଚ୍ଚ ମାଧ୍ୟମିକ ଓ +୨)', enabled: true }
  ],
  pillars: [
    { key: 'all', label_en: 'All Study Resources', label_or: 'ସମସ୍ତ ଅଧ୍ୟୟନ ସମ୍ବଳ', icon: '📚', href: '/study-library/', group: 'STUDY PILLARS & SCHOOL DESK', enabled: true, sort_order: 1 },
    { key: 'school', label_en: 'CSO School Desk (Nursery–12)', label_or: 'CSO ସ୍କୁଲ୍ ଡେସ୍କ୍ (ନର୍ସରୀ–୧୨)', icon: '🏫', href: '/study-library/school/', group: 'STUDY PILLARS & SCHOOL DESK', enabled: true, sort_order: 2 },
    { key: 'notes', label_en: 'Subject-Wise Notes', label_or: 'ବିଷୟ-ଭିତ୍ତିକ ନୋଟ୍ସ', icon: '📝', href: '/study-library/notes/', group: 'STUDY PILLARS & SCHOOL DESK', enabled: true, sort_order: 3 },
    { key: 'gk', label_en: 'General Knowledge (GK)', label_or: 'ସାଧାରଣ ଜ୍ଞାନ (GK)', icon: '🌍', href: '/study-library/gk/', group: 'STUDY PILLARS & SCHOOL DESK', enabled: true, sort_order: 4 },
    { key: 'current-affairs', label_en: 'Current Affairs (PDFs)', label_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ (PDF)', icon: '🗞️', href: '/study-library/current-affairs/', group: 'STUDY PILLARS & SCHOOL DESK', enabled: true, sort_order: 5 },
    { key: 'syllabus', label_en: 'Exam Syllabus & Pattern', label_or: 'ପରୀକ୍ଷା ସିଲାବସ୍ ଓ ପ୍ୟାଟର୍ଣ୍ଣ', icon: '📋', href: '/study-library/syllabus/', group: 'STUDY PILLARS & SCHOOL DESK', enabled: true, sort_order: 6 },
    { key: 'pyqs', label_en: 'Previous Year Papers (PYQs)', label_or: 'ପୂର୍ବ ବର୍ଷ ପ୍ରଶ୍ନପତ୍ର (PYQs)', icon: '🗂️', href: '/study-library/pyqs/', group: 'STUDY PILLARS & SCHOOL DESK', enabled: true, sort_order: 7 },
    { key: 'share', label_en: 'CSO Vidya Daan — Share & Request Notes', label_or: 'CSO ବିଦ୍ୟା ଦାନ — ନୋଟ୍ସ ବାଣ୍ଟନ୍ତୁ ଓ ଅନୁରୋଧ କରନ୍ତୁ', icon: '🤝', href: '/study-library/share/', group: 'COMMUNITY CONTRIBUTION', enabled: true, sort_order: 8 }
  ]
};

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

async function safeExec(db, sql) {
  try {
    await db.prepare(sql).run();
  } catch {}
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

function slugify(raw, fallback = 'study-resource') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 88);
  return s || fallback;
}

function getBucket(env) {
  return (env && (env.CSO_FILES || env.MEDIA)) || null;
}

const STUDY_PURGE_BASE_PATHS = [
  '/',
  '/study-library/',
  '/study-library/school/',
  '/study-library/notes/',
  '/study-library/gk/',
  '/study-library/current-affairs/',
  '/study-library/syllabus/',
  '/study-library/pyqs/',
  '/study-library/share/',
  '/api/public/study-live',
  '/api/public/study-library/list',
  '/api/public/study-library/categories',
  '/api/public/study-library/bootstrap'
];

async function purgeStudyCaches(request, extraPaths = []) {
  try {
    await invalidateAllPublicCaches(request, [...STUDY_PURGE_BASE_PATHS, ...(Array.isArray(extraPaths) ? extraPaths : [])]);
  } catch { /* non-fatal */ }
}

function fmtFileSize(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1048576) return `${(n / 1048576).toFixed(2)} MB`;
  if (n >= 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${n} B`;
}

const ALLOWED_STUDY_EXTS = {
  pdf: { mime: 'application/pdf', format: 'pdf', isImage: false },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', format: 'ppt', isImage: false },
  ppt: { mime: 'application/vnd.ms-powerpoint', format: 'ppt', isImage: false },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', format: 'doc', isImage: false },
  doc: { mime: 'application/msword', format: 'doc', isImage: false },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', format: 'excel', isImage: false },
  xls: { mime: 'application/vnd.ms-excel', format: 'excel', isImage: false },
  csv: { mime: 'text/csv', format: 'csv', isImage: false },
  jpg: { mime: 'image/jpeg', format: 'photo', isImage: true },
  jpeg: { mime: 'image/jpeg', format: 'photo', isImage: true },
  png: { mime: 'image/png', format: 'photo', isImage: true },
  webp: { mime: 'image/webp', format: 'photo', isImage: true }
};

function extractXmlOrTextFallback(buf, ext, origName) {
  try {
    const raw = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    if (ext === 'csv') {
      const rows = raw.split(/\r?\n/).map((r) => r.trim()).filter(Boolean).slice(0, 80);
      if (rows.length) {
        const parsed = rows.map((r) => r.split(',').map((c) => c.replace(/^"|"$/g, '').trim()));
        const hdr = parsed[0];
        const md = [
          `| ${hdr.join(' | ')} |`,
          `| ${hdr.map(() => '---').join(' | ')} |`,
          ...parsed.slice(1).map((r) => `| ${hdr.map((_, i) => r[i] || '').join(' | ')} |`)
        ];
        return md.join('\n').slice(0, 12000);
      }
    }
    const xmlNodes = raw.match(/<(?:a:t|w:t|t)(?:\s[^>]*)?>([^<]{2,400})<\/(?:a:t|w:t|t)>/g);
    if (xmlNodes && xmlNodes.length) {
      return xmlNodes
        .map((n) => n.replace(/<[^>]+>/g, '').trim())
        .filter(Boolean)
        .join(' ')
        .slice(0, 12000);
    }
    const ascii = new TextDecoder('latin1').decode(buf);
    const chunks = ascii.match(/[A-Za-z0-9][A-Za-z0-9 ,.:;/()\-₹%]{6,}/g) || [];
    if (chunks.length) return chunks.join(' ').slice(0, 10000);
  } catch { /* fallback */ }
  return `Study file uploaded: ${origName}`;
}

function buildFallbackStudyPack(titleEn, pillarSlug = 'notes', boardExam = 'OPSC / OSSC / OSSSC / BSE Odisha') {
  const cleanTitle = String(titleEn || 'Odisha Competitive Study Note').trim();
  return {
    title_or: `${cleanTitle} — ଓଡ଼ିଆ ଅଧ୍ୟୟନ ନୋଟ୍ସ`.normalize('NFC'),
    summary_en: `Verified bilingual 2026–27 study guide on ${cleanTitle} for ${boardExam} with structured revision points, flashcards, and exam practice MCQs.`,
    summary_or: `${boardExam} ପାଇଁ ${cleanTitle} ଉପରେ ସମ୍ପୂର୍ଣ୍ଣ ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ଅଧ୍ୟୟନ ନୋଟ୍ସ, ଫ୍ଲାସ୍ କାର୍ଡ ଓ ଅଭ୍ୟାସ ପ୍ରଶ୍ନୋତ୍ତର।`.normalize('NFC'),
    content_en: [
      `## Overview of ${cleanTitle}`,
      `This verified 2026–27 Common Sense Odisha study note covers high-yield concepts, statutory facts, and previous year question trends for **${boardExam}**.`,
      '',
      '## Key Exam Highlights & Revision Points',
      `- Focus on core definitions, Odisha-specific context, and chronological milestones linked to **${cleanTitle}**.`,
      '- Cross-check dates, constitutional articles, official portals, and institutional names frequently tested in OPSC, OSSC, and OSSSC prelims.',
      '- Revise the bilingual flashcards and solve all 8 self-scoring MCQs below before exam day.',
      '',
      '## Quick Comparison Matrix',
      '| Parameter | High-Yield Fact | Exam Relevance |',
      '| --- | --- | --- |',
      `| Core Focus | ${cleanTitle} | Prelims & Mains |`,
      `| Target Track | ${boardExam} | 2026–27 Syllabus |`,
      '| Revision Format | Bilingual Notes + Flashcards + MCQs | Rapid Recall |'
    ].join('\n'),
    content_or: [
      `## ${cleanTitle} — ମୁଖ୍ୟ ବିଷୟବସ୍ତୁ`,
      `ଏହି ୨୦୨୬–୨୭ ସତ୍ୟାପିତ ଅଧ୍ୟୟନ ନୋଟ୍ ${boardExam} ପରୀକ୍ଷାର୍ଥୀମାନଙ୍କ ପାଇଁ ପ୍ରସ୍ତୁତ କରାଯାଇଛି।`,
      '',
      '## ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ପରୀକ୍ଷା ପଏଣ୍ଟ',
      '- ମୁଖ୍ୟ ତଥ୍ୟ, ଓଡ଼ିଶା ସମ୍ବନ୍ଧିତ ବିଷୟ ଏବଂ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ତାରିଖ ନିୟମିତ ଅଭ୍ୟାସ କରନ୍ତୁ।',
      '- ତଳେ ଥିବା ଫ୍ଲାସ୍ କାର୍ଡ ଓ ବହୁ-ବିକଳ୍ପ ପ୍ରଶ୍ନ (MCQ) ଦ୍ୱାରା ନିଜ ପ୍ରସ୍ତୁତି ଯାଞ୍ଚ କରନ୍ତୁ।'
    ].join('\n').normalize('NFC'),
    key_topics_en_or: [
      { en: `Core concepts & definitions of ${cleanTitle}`, or: `${cleanTitle} ର ମୌଳିକ ଧାରଣା ଓ ସଂଜ୍ଞା` },
      { en: `Odisha state context & ${boardExam} syllabus linkage`, or: `ଓଡ଼ିଶା ପରିପ୍ରେକ୍ଷୀ ଓ ${boardExam} ସିଲାବସ୍` },
      { en: 'High-yield dates, numbers & institutional facts', or: 'ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ତାରିଖ, ସଂଖ୍ୟା ଓ ଅନୁଷ୍ଠାନ' },
      { en: 'Previous Year Question (PYQ) trends & common traps', or: 'ପୂର୍ବ ବର୍ଷ ପ୍ରଶ୍ନ ଧାରା ଓ ସତର୍କତା' },
      { en: 'Rapid one-liner revision checklist', or: 'ଦ୍ରୁତ ସମୀକ୍ଷା ତାଲିକା' },
      { en: 'Self-assessment flashcards & practice quiz', or: 'ସ୍ୱ-ମୂଲ୍ୟାୟନ ଫ୍ଲାସ୍ କାର୍ଡ ଓ କୁଇଜ୍' }
    ],
    flashcards: [
      { front_en: `What is the primary exam focus of ${cleanTitle}?`, front_or: `${cleanTitle} ର ମୁଖ୍ୟ ପରୀକ୍ଷା ଉଦ୍ଦେଶ୍ୟ କଣ?`, back_en: `Covers high-yield factual recall, conceptual clarity, and Odisha-specific application for ${boardExam}.`, back_or: `${boardExam} ପାଇଁ ମୁଖ୍ୟ ତଥ୍ୟ, ଧାରଣାଗତ ସ୍ପଷ୍ଟତା ଓ ଓଡ଼ିଶା ସମ୍ବନ୍ଧିତ ପ୍ରଶ୍ନ।` },
      { front_en: 'Which study pillar hosts this resource?', front_or: 'ଏହି ସମ୍ବଳ କେଉଁ ଅଧ୍ୟୟନ ସ୍ତମ୍ଭରେ ଅଛି?', back_en: `${pillarSlug} — verified under CSOdisha 2026–27 Study Library.`, back_or: `${pillarSlug} — CSOdisha ୨୦୨୬–୨୭ ଅଧ୍ୟୟନ ପାଠାଗାର।` },
      { front_en: 'Best revision strategy before Prelims?', front_or: 'ପ୍ରିଲିମ୍ସ ପୂର୍ବରୁ ସର୍ବୋତ୍ତମ ଅଭ୍ୟାସ କୌଶଳ?', back_en: 'Review key comparison tables, flip all revision cards until mastered, and retry wrong MCQs.', back_or: 'ତୁଳନାତ୍ମକ ସାରଣୀ, ଫ୍ଲାସ୍ କାର୍ଡ ଓ ଭୁଲ୍ MCQ ପୁନର୍ବାର ଅଭ୍ୟାସ କରନ୍ତୁ।' },
      { front_en: 'How to avoid negative marking in OSSC / OSSSC / OPSC?', front_or: 'OSSC / OSSSC / OPSC ରେ ନେଗେଟିଭ୍ ମାର୍କିଂ କିପରି ଏଡାଇବେ?', back_en: 'Eliminate clearly false options first and verify exact years, articles, and Odisha district names.', back_or: 'ପ୍ରଥମେ ଭୁଲ୍ ବିକଳ୍ପ ବାଦ୍ ଦିଅନ୍ତୁ ଏବଂ ସଠିକ୍ ବର୍ଷ ଓ ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ।' },
      { front_en: 'How does bilingual study help Odisha aspirants?', front_or: 'ଦ୍ୱିଭାଷୀ ଅଧ୍ୟୟନ କିପରି ସାହାଯ୍ୟ କରେ?', back_en: 'Reading EN + ଓଡ଼ିଆ side-by-side improves comprehension in Odia language papers and GS Mains.', back_or: 'ଇଂରାଜୀ ଓ ଓଡ଼ିଆ ଏକାସାଙ୍ଗରେ ପଢିଲେ ଉଭୟ ପେପରରେ ସ୍ପଷ୍ଟତା ବଢେ।' },
      { front_en: 'When should you save this study note offline?', front_or: 'ଏହି ନୋଟ୍ କେବେ ଅଫଲାଇନ୍ ସେଭ୍ କରିବେ?', back_en: 'Use Save Note Offline before exam travel or low-network revision sessions.', back_or: 'ପରୀକ୍ଷା ଯାତ୍ରା କିମ୍ବା କମ୍ ନେଟୱାର୍କ ସମୟ ପୂର୍ବରୁ ଅଫଲାଇନ୍ ସେଭ୍ କରନ୍ତୁ।' }
    ],
    mcqs: [
      { q_en: `Which examination track directly aligns with "${cleanTitle}"?`, q_or: `"${cleanTitle}" କେଉଁ ପରୀକ୍ଷା ସହିତ ସିଧାସଳଖ ସମ୍ବନ୍ଧିତ?`, options_en: [boardExam, 'Unrelated International Licensing', 'Non-Academic Sports Trial', 'None of the above'], options_or: [boardExam, 'ଅସମ୍ବନ୍ଧିତ ଆନ୍ତର୍ଜାତୀୟ ପରୀକ୍ଷା', 'କ୍ରୀଡ଼ା ପରୀକ୍ଷା', 'ଉପରୋକ୍ତ ମଧ୍ୟରୁ କେହି ନୁହେଁ'], answer_index: 0, explanation_en: `This verified CSOdisha study guide is curated specifically for ${boardExam}.`, explanation_or: `ଏହି ନୋଟ୍ ବିଶେଷ ଭାବରେ ${boardExam} ପରୀକ୍ଷାର୍ଥୀଙ୍କ ପାଇଁ ପ୍ରସ୍ତୁତ।` },
      { q_en: 'Which active-recall technique gives the highest retention for Odisha GK & syllabus revision?', q_or: 'ଓଡ଼ିଶା GK ଓ ସିଲାବସ୍ ସମୀକ୍ଷା ପାଇଁ କେଉଁ କୌଶଳ ସର୍ବାଧିକ ଫଳପ୍ରଦ?', options_en: ['Passive rereading once', 'Spaced repetition with flashcards + MCQs', 'Skipping practice questions', 'Memorizing without understanding'], options_or: ['ଥରେ ମାତ୍ର ପଢିବା', 'ଫ୍ଲାସ୍ କାର୍ଡ ଓ MCQ ସହିତ ନିୟମିତ ଅଭ୍ୟାସ', 'ଅଭ୍ୟାସ ପ୍ରଶ୍ନ ଛାଡିଦେବା', 'ନ ବୁଝି ଘୋଷିବା'], answer_index: 1, explanation_en: 'Active recall via flip cards and self-scoring MCQs significantly boosts exam-day recall.', explanation_or: 'ଫ୍ଲାସ୍ କାର୍ଡ ଓ MCQ ଅଭ୍ୟାସ ପରୀକ୍ଷା ଦିନ ସ୍ମରଣଶକ୍ତି ବଢାଏ।' },
      { q_en: 'What should every Odisha state exam candidate verify before finalizing syllabus notes?', q_or: 'ସିଲାବସ୍ ନୋଟ୍ସ ଚୂଡାନ୍ତ କରିବା ପୂର୍ବରୁ ପ୍ରାର୍ଥୀ କଣ ଯାଞ୍ଚ କରିବା ଉଚିତ୍?', options_en: ['Official .gov.in / .nic.in syllabus edition', 'Unverified social media rumors', 'Outdated 2010 patterns only', 'Random blog guesses'], options_or: ['ସରକାରୀ .gov.in / .nic.in ସିଲାବସ୍', 'ଅସତ୍ୟାପିତ ସୋସିଆଲ୍ ମିଡିଆ ଖବର', 'ପୁରୁଣା ୨୦୧୦ ପ୍ୟାଟର୍ଣ୍ଣ', 'ଅନୁମାନ'], answer_index: 0, explanation_en: 'Always cross-verify exam patterns against official OPSC, OSSC, OSSSC, or BSE/CHSE Odisha notices.', explanation_or: 'ସର୍ବଦା OPSC, OSSC, OSSSC କିମ୍ବା BSE/CHSE ସରକାରୀ ବିଜ୍ଞପ୍ତି ସହିତ ମିଳାଇ ନିଅନ୍ତୁ।' },
      { q_en: 'Which section of a CSOdisha Study Note helps verify difficult MCQs immediately?', q_or: 'CSOdisha ନୋଟର କେଉଁ ଅଂଶ କଠିନ ପ୍ରଶ୍ନ ତୁରନ୍ତ ବୁଝିବାରେ ସାହାଯ୍ୟ କରେ?', options_en: ['Bilingual Answer Explanations & Retry Incorrect mode', 'Blank margins', 'External ads', 'Unstructured text dumps'], options_or: ['ଦ୍ୱିଭାଷୀ ବ୍ୟାଖ୍ୟା ଓ ଭୁଲ୍ ପ୍ରଶ୍ନ ପୁନଃ-ଅଭ୍ୟାସ', 'ଖାଲି ପୃଷ୍ଠା', 'ବିଜ୍ଞାପନ', 'ଅସଜଡା ଲେଖା'], answer_index: 0, explanation_en: 'Immediate bilingual explanations clarify why an option is right and let you retry missed items.', explanation_or: 'ତୁରନ୍ତ ଦ୍ୱିଭାଷୀ ବ୍ୟାଖ୍ୟା ଭୁଲ୍ ସୁଧାରିବାରେ ସାହାଯ୍ୟ କରେ।' },
      { q_en: 'Which language pair is officially supported across CSOdisha 2026–27 study packs?', q_or: 'CSOdisha ୨୦୨୬–୨୭ ଅଧ୍ୟୟନ ପ୍ୟାକରେ କେଉଁ ଦୁଇଟି ଭାଷା ଉପଲବ୍ଧ?', options_en: ['English and Odia (ଓଡ଼ିଆ)', 'French and German', 'Spanish only', 'Latin only'], options_or: ['ଇଂରାଜୀ ଓ ଓଡ଼ିଆ', 'ଫରାସୀ ଓ ଜର୍ମାନ', 'କେବଳ ସ୍ପାନିଶ୍', 'କେବଳ ଲାଟିନ୍'], answer_index: 0, explanation_en: 'Every verified CSOdisha study resource supports English and Unicode Odia (ଓଡ଼ିଆ).', explanation_or: 'CSOdisha ର ପ୍ରତ୍ୟେକ ଅଧ୍ୟୟନ ସମ୍ବଳ ଇଂରାଜୀ ଓ ଓଡ଼ିଆ ଭାଷାରେ ଉପଲବ୍ଧ।' },
      { q_en: 'What is the recommended way to revise a multi-chapter Odisha exam topic in 15 minutes?', q_or: '୧୫ ମିନିଟରେ ବଡ଼ ବିଷୟ କିପରି ଦ୍ରୁତ ସମୀକ୍ଷା କରିବେ?', options_en: ['Read comparison table + flip cards + 5–8 MCQs', 'Start a brand new textbook from page 1', 'Ignore previous year questions', 'Avoid summary notes'], options_or: ['ସାରଣୀ + ଫ୍ଲାସ୍ କାର୍ଡ + MCQ ଅଭ୍ୟାସ', 'ନୂଆ ବହି ପ୍ରଥମ ପୃଷ୍ଠାରୁ ପଢିବା', 'PYQ ଛାଡିଦେବା', 'ସାରାଂଶ ନ ପଢିବା'], answer_index: 0, explanation_en: 'Structured tables, flashcards, and targeted MCQs condense high-yield facts into rapid revision.', explanation_or: 'ସାରଣୀ, ଫ୍ଲାସ୍ କାର୍ଡ ଓ MCQ ଦ୍ରୁତ ସମୀକ୍ଷା ପାଇଁ ସର୍ବୋତ୍ତମ।' },
      { q_en: 'Which tool inside the CSOdisha Study Reader assists audio-based revision on mobile?', q_or: 'ମୋବାଇଲରେ ଶୁଣି ଅଭ୍ୟାସ କରିବା ପାଇଁ କେଉଁ ସୁବିଧା ଅଛି?', options_en: ['Listen (TTS) voice reader + Sepia Paper mode', 'Pop-up banners', 'Manual zoom only', 'None'], options_or: ['Listen (TTS) ଅଡିଓ ଓ ସେପିଆ ପେପର୍ ମୋଡ୍', 'ପପ୍-ଅପ୍ ବ୍ୟାନର୍', 'କେବଳ ଜୁମ୍', 'କୌଣସିଟି ନୁହେଁ'], answer_index: 0, explanation_en: 'Built-in Web Speech TTS reads English or Odia notes aloud alongside A-/A+ and Sepia controls.', explanation_or: 'TTS ସୁବିଧା ଇଂରାଜୀ ଓ ଓଡ଼ିଆ ନୋଟ୍ ପଢି ଶୁଣାଏ।' },
      { q_en: 'Why should candidates track "Review Again" flashcards separately from "Know It" cards?', q_or: '"Review Again" ଓ "Know It" ଫ୍ଲାସ୍ କାର୍ଡ କାହିଁକି ଅଲଗା ରଖିବା ଉଚିତ୍?', options_en: ['To focus revision time on weaker facts', 'To delete all notes', 'To skip the exam', 'No practical benefit'], options_or: ['ଦୁର୍ବଳ ତଥ୍ୟ ଉପରେ ଅଧିକ ଧ୍ୟାନ ଦେବା ପାଇଁ', 'ସବୁ ନୋଟ୍ ଡିଲିଟ୍ କରିବା ପାଇଁ', 'ପରୀକ୍ଷା ଛାଡିବା ପାଇଁ', 'କୌଣସି ଲାଭ ନାହିଁ'], answer_index: 0, explanation_en: 'Tracking mastery lets you concentrate repeat practice on facts you have not yet memorized.', explanation_or: 'ଏହା ଦ୍ୱାରା ଅଜଣା ତଥ୍ୟ ଉପରେ ଅଧିକ ଅଭ୍ୟାସ କରିହୁଏ।' }
    ]
  };
}

const STARTER_STUDY_PACK_SEEDS = [
  {
    slug: 'bse-odisha-class-10-odia-grammar-sahitya-revision-guide',
    pillar_slug: 'school',
    category_slug: 'odia-english-grammar',
    subcategory_slug: 'odia-grammar',
    school_stage: 'secondary-9-12',
    class_grade: 'Class 10',
    school_board: 'scert-bse',
    school_resource_kind: 'notes',
    board_exam: 'BSE Odisha (Class 10 HSC)',
    subject_name: 'Odia Grammar & Sahitya',
    title_en: 'BSE Odisha Class 10 Odia Grammar & Sahitya Revision Guide (2026–27)',
    title_or: 'BSE ଓଡ଼ିଶା ଦଶମ ଶ୍ରେଣୀ ଓଡ଼ିଆ ବ୍ୟାକରଣ ଓ ସାହିତ୍ୟ ସମୀକ୍ଷା ନୋଟ୍ସ (୨୦୨୬–୨୭)'
  },
  {
    slug: 'odisha-history-paika-rebellion-1817-freedom-struggle-notes',
    pillar_slug: 'notes',
    category_slug: 'odisha-history-culture',
    subcategory_slug: 'paika-rebellion',
    board_exam: 'OPSC OAS / OSSC CGL / OSSSC',
    subject_name: 'Odisha History',
    title_en: 'Odisha History: Paika Rebellion 1817 & Freedom Struggle Master Notes',
    title_or: 'ଓଡ଼ିଶା ଇତିହାସ: ପାଇକ ବିଦ୍ରୋହ ୧୮୧୭ ଓ ସ୍ୱାଧୀନତା ସଂଗ୍ରାମ ମାଷ୍ଟର ନୋଟ୍ସ'
  },
  {
    slug: 'odisha-geography-rivers-dams-national-parks-mineral-belts-gk',
    pillar_slug: 'gk',
    category_slug: 'odisha-geography-economy',
    subcategory_slug: 'rivers-dams',
    board_exam: 'OPSC / OSSC / OSSSC / Odisha Police',
    subject_name: 'Odisha Geography GK',
    title_en: 'Odisha Geography GK: Rivers, Dams, National Parks & Mineral Belts',
    title_or: 'ଓଡ଼ିଶା ଭୂଗୋଳ GK: ନଦୀ, ବନ୍ଧ, ଜାତୀୟ ଉଦ୍ୟାନ ଓ ଖଣିଜ ସମ୍ପଦ'
  },
  {
    slug: 'odisha-national-current-affairs-monthly-capsule-2026-27',
    pillar_slug: 'current-affairs',
    category_slug: 'current-affairs-notes',
    subcategory_slug: 'odisha-current-affairs',
    board_exam: 'OPSC OAS / OSSC / OSSSC / Banking',
    subject_name: 'Odisha & National Current Affairs',
    title_en: 'Odisha & National Current Affairs Monthly Revision Capsule (2026–27)',
    title_or: 'ଓଡ଼ିଶା ଓ ଜାତୀୟ ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ମାସିକ କ୍ୟାପସୁଲ୍ (୨୦୨୬–୨୭)'
  },
  {
    slug: 'opsc-oas-ossc-cgl-2026-27-complete-exam-syllabus-pattern',
    pillar_slug: 'syllabus',
    category_slug: 'indian-polity-governance',
    subcategory_slug: 'exam-syllabus',
    board_exam: 'OPSC OAS & OSSC CGL',
    subject_name: 'Exam Syllabus & Pattern',
    title_en: 'OPSC OAS & OSSC CGL 2026–27 Complete Exam Pattern & Syllabus Guide',
    title_or: 'OPSC OAS ଓ OSSC CGL ୨୦୨୬–୨୭ ସମ୍ପୂର୍ଣ୍ଣ ପରୀକ୍ଷା ସିଲାବସ୍ ଓ ପ୍ୟାଟର୍ଣ୍ଣ'
  },
  {
    slug: 'osssc-ri-ari-amin-forest-guard-high-yield-pyq-analysis',
    pillar_slug: 'pyqs',
    category_slug: 'arithmetic-reasoning',
    subcategory_slug: 'osssc-pyqs',
    board_exam: 'OSSSC RI / ARI / Amin / Forest Guard',
    subject_name: 'OSSSC Previous Year Papers',
    pyq_year: '2025–26',
    title_en: 'OSSSC RI, ARI, Amin & Forest Guard High-Yield PYQ Analysis Pack',
    title_or: 'OSSSC RI, ARI, ଅମିନ ଓ ଫରେଷ୍ଟ ଗାର୍ଡ ପୂର୍ବ ବର୍ଷ ପ୍ରଶ୍ନ ବିଶ୍ଳେଷଣ ପ୍ୟାକ୍'
  }
];

export async function ensureStudyStudioSchema(db) {
  if (!db) return;
  await ensureStudyLibrarySchema(db);
  await ensureStudyHierarchySchema(db);
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS study_studio_meta (
      resource_key TEXT PRIMARY KEY,
      pillar_slug TEXT DEFAULT 'notes',
      school_stage TEXT DEFAULT '',
      class_grade TEXT DEFAULT '',
      board_exam TEXT DEFAULT 'Odisha & Central',
      medium_lang TEXT DEFAULT 'bilingual',
      subject_name TEXT DEFAULT '',
      academic_edition TEXT DEFAULT '2026–27 Verified',
      pyq_year TEXT DEFAULT '',
      pdf_url TEXT DEFAULT '',
      pdf_size_label TEXT DEFAULT '',
      page_count INTEGER DEFAULT 0,
      key_topics_en_or_json TEXT DEFAULT '[]',
      related_lms_quiz_id TEXT DEFAULT '',
      related_job_slug TEXT DEFAULT '',
      source_attribution TEXT DEFAULT '',
      is_pinned INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      publish_at TEXT DEFAULT '',
      expire_at TEXT DEFAULT '',
      verified_official INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS study_revisions (
      id TEXT PRIMARY KEY,
      resource_key TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS study_portal_config (
      config_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);
  await safeExec(db, `ALTER TABLE study_submissions ADD COLUMN reviewer_note TEXT NOT NULL DEFAULT ''`);
}

async function saveStudyStudioRevision(db, resourceKey, label, snapshot) {
  if (!db || !resourceKey) return;
  const revId = `strev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO study_revisions (id, resource_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(revId, String(resourceKey), String(label || 'Saved').slice(0, 140), JSON.stringify(snapshot || {}), nowIso)
    .run().catch(() => {});
  await db.prepare(`
    DELETE FROM study_revisions
    WHERE resource_key = ? AND id NOT IN (
      SELECT id FROM study_revisions WHERE resource_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(resourceKey), String(resourceKey)).run().catch(() => {});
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

function detectMisfiledExam(item) {
  const hay = `${item.title_en || ''} ${item.slug || ''}`.toLowerCase();
  // Explicit exam notices (Result out, Admit Card, City Slip, Exam Dates/Schedule notice, OMR sheet)
  if (/\b(result\s*20\d{2}|scorecard|omr\s*sheet|admit\s*card|hall\s*ticket|city\s*(intimation\s*)?slip|complete\s*exam\s*schedule|exam\s*dates?,?\s*city\s*slip|answer\s*key\s*20\d{2})\b/i.test(hay)) {
    // Allow pure syllabus bulletins or PYQ solved papers to remain in Study Library
    if (/\b(syllabus|information\s*bulletin|previous\s*year|pyq|preparation\s*strategy|blueprint)\b/i.test(hay) && !/\b(result\s*20\d{2}|admit\s*card|city\s*(intimation\s*)?slip)\b/i.test(hay)) {
      return false;
    }
    return true;
  }
  return false;
}

function inferExamCategoryFromTitle(title) {
  const s = String(title || '').toLowerCase();
  if (/admit\s*card|hall\s*ticket|city\s*(intimation\s*)?slip/.test(s)) return 'admit-cards';
  if (/answer\s*key|omr/.test(s) && !/result/.test(s)) return 'answer-keys';
  if (/result|scorecard|merit\s*list|pass/.test(s)) return 'results';
  return 'exam-dates';
}

function computeVerifiedOfficial(pdfUrl, sourceAttribution) {
  const u = String(pdfUrl || '').trim();
  if (u && VERIFIED_OFFICIAL_RE.test(u)) return 1;
  const src = String(sourceAttribution || '').toLowerCase();
  if (/\b(osepa|scert|ncert|bse\s*odisha|chse|opsc|ossc|osssc|nta|cbse)\b/.test(src)) return 1;
  return 0;
}

function normalizeTopics(rawMetaTopics, rawGuideTopics) {
  const arr = parseJson(rawMetaTopics, null);
  const src = Array.isArray(arr) && arr.length ? arr : parseJson(rawGuideTopics, []);
  if (!Array.isArray(src)) return [];
  return src.map((t) => {
    if (typeof t === 'string') return { en: t.trim(), or: '' };
    if (t && typeof t === 'object') {
      return {
        en: String(t.en || t.title || t.label || t.text || '').trim(),
        or: String(t.or || t.title_or || t.label_or || '').trim()
      };
    }
    return null;
  }).filter((x) => x && (x.en || x.or));
}

function computeEnOrParity(item) {
  const hasTitleOr = String(item.title_or || '').trim().length >= 2;
  const hasBodyOr = String(item.summary_or || '').trim().length >= 8 || String(item.body_or || '').trim().length >= 16;
  if (hasTitleOr && hasBodyOr) return 'bilingual';
  if (hasTitleOr) return 'partial';
  return 'missing';
}

/**
 * Active 2026 Google SEO readiness score (0–100%):
 * Validates Article + BreadcrumbList + ItemList structured data fields.
 * NEVER rewards retired PracticeProblem, CourseInfo, LearningVideo, or FAQPage schema.
 */
function computeSeoScore(item) {
  let pts = 0;
  if (String(item.title_en || '').trim().length >= 8) pts += 20;
  if (String(item.title_or || '').trim().length >= 3) pts += 15;
  if (String(item.summary_en || '').trim().length >= 25) pts += 15;
  if (String(item.body_en || '').trim().length >= 80 || String(item.pdf_url || '').trim()) pts += 15;
  if (String(item.board_exam || '').trim() && String(item.academic_edition || '').trim()) pts += 15;
  if (Array.isArray(item.key_topics_en_or) && item.key_topics_en_or.length >= 2) pts += 10;
  if (item.verified_official === 1 || String(item.source_attribution || '').trim()) pts += 10;
  return Math.min(100, pts);
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM study_portal_config WHERE config_key = 'portal_settings'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    school_stages: Array.isArray(parsed.school_stages) && parsed.school_stages.length ? parsed.school_stages : DEFAULT_PORTAL_CONFIG.school_stages,
    pillars: Array.isArray(parsed.pillars) && parsed.pillars.length ? parsed.pillars : DEFAULT_PORTAL_CONFIG.pillars,
    featured_slugs: Array.isArray(parsed.featured_slugs) ? parsed.featured_slugs : []
  };
}

async function loadTelemetryMap(db) {
  const map = new Map();
  const rows = await safeAll(
    db,
    `SELECT path,
            COUNT(*) AS views,
            SUM(CASE WHEN LOWER(COALESCE(event_type, '')) LIKE '%download%' OR LOWER(COALESCE(event_type, '')) LIKE '%pdf%' THEN 1 ELSE 0 END) AS pdf_downloads,
            SUM(CASE WHEN LOWER(COALESCE(event_type, '')) LIKE '%bookmark%' OR LOWER(COALESCE(event_type, '')) LIKE '%pack%' THEN 1 ELSE 0 END) AS bookmarks
     FROM analytics_events
     WHERE path LIKE '/study-library/%'
     GROUP BY path
     LIMIT 300`
  );
  for (const r of rows) {
    const slug = String(r.path || '').replace(/^\/study-library\//, '').replace(/\/+$/, '').split('?')[0];
    if (slug) {
      map.set(slug, {
        views: Number(r.views || 0),
        pdfDownloads: Number(r.pdf_downloads || 0),
        bookmarks: Number(r.bookmarks || 0)
      });
    }
  }
  return map;
}

function hydrateGuideRecord(r, meta, telemetryMap) {
  const inferredSec = inferStudySection(r);
  const pillarSlug = (meta && meta.pillar_slug && STUDY_SECTIONS[meta.pillar_slug])
    ? meta.pillar_slug
    : (inferredSec || '');
  if (!pillarSlug) return null;

  const pdfUrl = safeUrl((meta && meta.pdf_url) || r.pdf_url || '');
  const sourceAttribution = (meta && meta.source_attribution)
    || (r.contributor_name ? `${r.contributor_name} (CSO Vidya Daan)` : 'CSO Editorial');
  const keyTopics = normalizeTopics(meta && meta.key_topics_en_or_json, r.topics_json);
  const deletedAt = String((meta && meta.deleted_at) || r.deleted_at || '').trim();
  const isLive = !deletedAt && String(r.status || 'published') === 'published' && (meta ? Number(meta.is_enabled ?? 1) === 1 : true);
  const publishAt = String((meta && meta.publish_at) || '').trim();
  const expireAt = String((meta && meta.expire_at) || '').trim();
  const nowIso = new Date().toISOString();
  const lifecycleStatus = deletedAt
    ? 'trashed'
    : (publishAt && publishAt > nowIso ? 'scheduled' : (isLive ? 'published' : 'draft'));

  const verifiedOfficial = (meta && Number(meta.verified_official) === 1)
    ? 1
    : computeVerifiedOfficial(pdfUrl, sourceAttribution);

  const tel = telemetryMap.get(r.slug) || { views: 0, pdfDownloads: 0, bookmarks: 0 };
  const item = {
    resource_key: String(r.id),
    id: String(r.id),
    source: 'informative_guides',
    slug: String(r.slug || ''),
    pillar_slug: pillarSlug,
    study_section: pillarSlug,
    title_en: String(r.title_en || ''),
    title_or: String(r.title_or || ''),
    summary_en: String(r.summary_en || ''),
    summary_or: String(r.summary_or || ''),
    body_en: String(r.body_en || ''),
    body_or: String(r.body_or || ''),
    school_stage: String((meta && meta.school_stage) || r.school_stage || ''),
    class_grade: String((meta && meta.class_grade) || r.school_class_label || ''),
    school_class_label: String((meta && meta.class_grade) || r.school_class_label || ''),
    school_stream: String(r.school_stream || ''),
    school_board: String(r.school_board || ''),
    school_resource_kind: String(r.school_resource_kind || ''),
    board_exam: String((meta && meta.board_exam) || r.exam_board || 'Odisha & Central'),
    exam_board: String((meta && meta.board_exam) || r.exam_board || 'Odisha & Central'),
    medium_lang: String((meta && meta.medium_lang) || (r.title_or ? 'bilingual' : 'english')),
    subject_name: String((meta && meta.subject_name) || r.subject_tag || (pillarSlug === 'gk' ? 'Odisha GK & History' : 'General Studies')),
    subject_tag: String((meta && meta.subject_name) || r.subject_tag || (pillarSlug === 'gk' ? 'Odisha GK & History' : 'General Studies')),
    academic_edition: String((meta && meta.academic_edition) || r.edition_tag || '2026–27 Verified'),
    edition_tag: String((meta && meta.academic_edition) || r.edition_tag || '2026–27 Verified'),
    pyq_year: String((meta && meta.pyq_year) || r.paper_year || ''),
    paper_year: String((meta && meta.pyq_year) || r.paper_year || ''),
    issue_month: String(r.issue_month || ''),
    ca_edition_type: String(r.ca_edition_type || ''),
    pdf_url: pdfUrl,
    pdf_size_label: String((meta && meta.pdf_size_label) || r.file_size_label || ''),
    file_size_label: String((meta && meta.pdf_size_label) || r.file_size_label || ''),
    page_count: Number((meta && meta.page_count) || r.page_count || 0),
    category_slug: String(r.category_slug || 'general-notes'),
    category_title_en: String(r.category_title_en || 'General Study Notes'),
    category_title_or: String(r.category_title_or || 'ସାଧାରଣ ଅଧ୍ୟୟନ ନୋଟ୍'),
    subcategory_slug: String(r.subcategory_slug || ''),
    subcategory_title_en: String(r.subcategory_title_en || ''),
    subcategory_title_or: String(r.subcategory_title_or || ''),
    attached_files: parseJson(r.attached_files_json, []),
    attached_photos: parseJson(r.attached_photos_json, []),
    mcqs: parseJson(r.mcqs_json, []),
    flashcards: parseJson(r.flashcards_json, []),
    helpful_yes: Number(r.helpful_yes || 0),
    helpful_no: Number(r.helpful_no || 0),
    view_count: Number(r.view_count || 0),
    reading_minutes: Number(r.reading_minutes || 3),
    live_url: normalizeNotePath(r),
    marking_scheme_en: String(r.marking_scheme_en || ''),
    marking_scheme_or: String(r.marking_scheme_or || ''),
    key_topics_en_or: keyTopics,
    topics: keyTopics.map((t) => t.en || t.or).filter(Boolean),
    related_lms_quiz_id: String((meta && meta.related_lms_quiz_id) || ''),
    related_job_slug: String((meta && meta.related_job_slug) || ''),
    source_attribution: sourceAttribution,
    contributor_name: String(r.contributor_name || ''),
    contributor_district: String(r.contributor_district || ''),
    contributor_role: String(r.contributor_role || ''),
    corrigendum: parseJson(r.corrigendum_json, {}),
    is_pinned: Number((meta && meta.is_pinned) ?? r.is_pinned ?? 0) ? 1 : 0,
    is_featured: Number((meta && meta.is_featured) ?? 0) ? 1 : 0,
    is_enabled: isLive ? 1 : 0,
    status: lifecycleStatus,
    publish_at: publishAt,
    expire_at: expireAt,
    verified_official: verifiedOfficial,
    deleted_at: deletedAt,
    updated_at: String((meta && meta.updated_at) || r.updated_at || r.created_at || ''),
    telemetry: tel
  };
  item.isMisfiledExam = detectMisfiledExam(item);
  item.enOrParity = computeEnOrParity(item);
  item.seoScore = computeSeoScore(item);
  return item;
}

function hydrateCurrentAffairsRecord(ca, meta, telemetryMap) {
  const rk = `ca_${ca.id}`;
  const slug = `ca-${slugify(ca.id || ca.title_en, 'capsule')}`;
  const hlEn = parseJson(ca.highlights_en, []);
  const hlOr = parseJson(ca.highlights_or, []);
  const d = String(ca.capsule_date || '').slice(0, 10);
  const ym = d.slice(0, 7);
  const fallbackSummaryEn = (Array.isArray(hlEn) ? hlEn : []).slice(0, 2)
    .map((x) => (typeof x === 'string' ? x : (x?.title || x?.text || '')))
    .filter(Boolean).join(' · ') || 'Verified Odisha & National Current Affairs Capsule';
  const fallbackSummaryOr = (Array.isArray(hlOr) ? hlOr : []).slice(0, 2)
    .map((x) => (typeof x === 'string' ? x : (x?.title || x?.text || '')))
    .filter(Boolean).join(' · ');
  const fallbackTopics = (Array.isArray(hlEn) ? hlEn : []).slice(0, 8)
    .map((x, idx) => ({
      en: typeof x === 'string' ? x : String(x?.title || x?.text || ''),
      or: Array.isArray(hlOr) && hlOr[idx] ? (typeof hlOr[idx] === 'string' ? hlOr[idx] : String(hlOr[idx]?.title || hlOr[idx]?.text || '')) : ''
    })).filter((x) => x.en || x.or);

  const keyTopics = normalizeTopics(meta && meta.key_topics_en_or_json, fallbackTopics);
  const pillarSlug = (meta && meta.pillar_slug && STUDY_SECTIONS[meta.pillar_slug]) ? meta.pillar_slug : 'current-affairs';
  const pdfUrl = safeUrl((meta && meta.pdf_url) || '');
  const sourceAttribution = String((meta && meta.source_attribution) || 'CSO Editorial');
  const deletedAt = String((meta && meta.deleted_at) || '').trim();
  const isLive = !deletedAt && String(ca.status || 'published') === 'published' && (meta ? Number(meta.is_enabled ?? 1) === 1 : true);
  const publishAt = String((meta && meta.publish_at) || '').trim();
  const expireAt = String((meta && meta.expire_at) || '').trim();
  const nowIso = new Date().toISOString();
  const lifecycleStatus = deletedAt
    ? 'trashed'
    : (publishAt && publishAt > nowIso ? 'scheduled' : (isLive ? 'published' : 'draft'));
  const tel = telemetryMap.get(slug) || { views: 0, pdfDownloads: 0, bookmarks: 0 };

  const item = {
    resource_key: rk,
    id: rk,
    ca_raw_id: String(ca.id),
    source: 'cso_current_affairs',
    slug,
    pillar_slug: pillarSlug,
    study_section: pillarSlug,
    title_en: String(ca.title_en || 'Current Affairs Capsule'),
    title_or: String(ca.title_or || ''),
    summary_en: fallbackSummaryEn,
    summary_or: fallbackSummaryOr,
    body_en: (Array.isArray(hlEn) ? hlEn : []).map((x, idx) => `${idx + 1}. ${typeof x === 'string' ? x : (x?.title || x?.text || '')}`).join('\n'),
    body_or: (Array.isArray(hlOr) ? hlOr : []).map((x, idx) => `${idx + 1}. ${typeof x === 'string' ? x : (x?.title || x?.text || '')}`).join('\n'),
    school_stage: String((meta && meta.school_stage) || ''),
    class_grade: String((meta && meta.class_grade) || ''),
    school_class_label: String((meta && meta.class_grade) || ''),
    school_stream: '',
    school_board: '',
    school_resource_kind: '',
    board_exam: String((meta && meta.board_exam) || 'OPSC · OSSC · OSSSC'),
    exam_board: String((meta && meta.board_exam) || 'OPSC · OSSC · OSSSC'),
    medium_lang: String((meta && meta.medium_lang) || (ca.title_or ? 'bilingual' : 'english')),
    subject_name: String((meta && meta.subject_name) || ca.category || 'Odisha Current Affairs'),
    subject_tag: String((meta && meta.subject_name) || ca.category || 'Odisha'),
    academic_edition: String((meta && meta.academic_edition) || (ca.category === 'Odisha' ? 'Odisha Special · 2026–27' : '2026–27 Verified')),
    edition_tag: String((meta && meta.academic_edition) || (ca.category === 'Odisha' ? 'Odisha Special' : '2026–27 Verified')),
    pyq_year: String((meta && meta.pyq_year) || d.slice(0, 4) || '2026'),
    paper_year: String((meta && meta.pyq_year) || d.slice(0, 4) || '2026'),
    issue_month: ym,
    ca_edition_type: ca.category === 'Odisha' ? 'odisha-special' : 'weekly',
    pdf_url: pdfUrl,
    pdf_size_label: String((meta && meta.pdf_size_label) || 'Web + Print PDF'),
    file_size_label: String((meta && meta.pdf_size_label) || 'Web + Print PDF'),
    page_count: Number((meta && meta.page_count) || Math.max(4, (Array.isArray(hlEn) ? hlEn.length : 2) * 2)),
    marking_scheme_en: '',
    marking_scheme_or: '',
    key_topics_en_or: keyTopics,
    topics: keyTopics.map((t) => t.en || t.or).filter(Boolean),
    related_lms_quiz_id: String((meta && meta.related_lms_quiz_id) || ''),
    related_job_slug: String((meta && meta.related_job_slug) || ''),
    source_attribution: sourceAttribution,
    contributor_name: '',
    contributor_district: '',
    contributor_role: '',
    corrigendum: {},
    is_pinned: Number((meta && meta.is_pinned) ?? 0) ? 1 : 0,
    is_featured: Number((meta && meta.is_featured) ?? 0) ? 1 : 0,
    is_enabled: isLive ? 1 : 0,
    status: lifecycleStatus,
    publish_at: publishAt,
    expire_at: expireAt,
    verified_official: (meta && Number(meta.verified_official) === 1) ? 1 : computeVerifiedOfficial(pdfUrl, sourceAttribution),
    deleted_at: deletedAt,
    capsule_date: d,
    updated_at: String((meta && meta.updated_at) || ca.updated_at || ca.created_at || d),
    live_url: `/study-library/${encodeURIComponent(slug)}`,
    telemetry: tel
  };
  item.isMisfiledExam = detectMisfiledExam(item);
  item.enOrParity = computeEnOrParity(item);
  item.seoScore = computeSeoScore(item);
  return item;
}

export async function loadHydratedStudyLibrary(db) {
  await ensureStudyStudioSchema(db);
  const [guideRows, caRows, metaRows, telemetryMap] = await Promise.all([
    safeAll(db, `SELECT * FROM informative_guides ORDER BY is_pinned DESC, updated_at DESC LIMIT 400`),
    safeAll(db, `SELECT * FROM cso_current_affairs ORDER BY capsule_date DESC, updated_at DESC LIMIT 120`),
    safeAll(db, `SELECT * FROM study_studio_meta`),
    loadTelemetryMap(db)
  ]);

  const metaMap = new Map();
  for (const m of metaRows) metaMap.set(String(m.resource_key), m);

  const active = [];
  const trashed = [];

  for (const r of guideRows) {
    const meta = metaMap.get(String(r.id)) || null;
    const item = hydrateGuideRecord(r, meta, telemetryMap);
    if (!item) continue;
    if (item.deleted_at) trashed.push(item);
    else active.push(item);
  }
  for (const ca of caRows) {
    const meta = metaMap.get(`ca_${ca.id}`) || null;
    const item = hydrateCurrentAffairsRecord(ca, meta, telemetryMap);
    if (item.deleted_at) trashed.push(item);
    else active.push(item);
  }

  active.sort((a, b) => {
    if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
    if (b.is_featured !== a.is_featured) return b.is_featured - a.is_featured;
    return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
  });
  trashed.sort((a, b) => String(b.deleted_at || '').localeCompare(String(a.deleted_at || '')));

  return { active, trashed };
}

function buildPublicStudyJsonLd(items, activeSection = 'all') {
  const secMeta = STUDY_SECTIONS[activeSection] || null;
  const pageUrl = secMeta
    ? `https://csodisha.com/study-library/${activeSection}/`
    : 'https://csodisha.com/study-library/';

  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
    { '@type': 'ListItem', position: 2, name: 'Study Library', item: 'https://csodisha.com/study-library/' }
  ];
  if (secMeta) {
    breadcrumbItems.push({ '@type': 'ListItem', position: 3, name: secMeta.en, item: pageUrl });
  }

  const breadcrumbList = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems
  };

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: secMeta ? `${secMeta.en} — Common Sense Odisha` : 'Common Sense Odisha Study Library',
    url: pageUrl,
    numberOfItems: items.length,
    itemListElement: items.slice(0, 25).map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Article',
        headline: it.title_en,
        url: `https://csodisha.com/study-library/${encodeURIComponent(it.slug)}`,
        dateModified: it.updated_at || new Date().toISOString().slice(0, 10),
        author: { '@type': 'Organization', name: it.source_attribution || 'Common Sense Odisha' }
      }
    }))
  };

  return { breadcrumbList, itemList };
}

// ============================================================================
// PUBLIC ENDPOINT: GET /api/public/study-live (+ ?preview=draft for admins)
// ============================================================================
export async function handlePublicStudyLiveApi(request, env) {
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

  const [{ active }, presets, portalConfig, pendingReqRow] = await Promise.all([
    loadHydratedStudyLibrary(env.DB),
    safeAll(env.DB, `SELECT * FROM study_presets WHERE deleted_at IS NULL ${isAdminPreview ? '' : "AND status = 'published'"} ORDER BY sort_order ASC, id ASC LIMIT 40`),
    loadPortalConfig(env.DB),
    safeFirst(env.DB, `SELECT COUNT(*) AS open_requests FROM study_submissions WHERE submission_type = 'request' AND status IN ('pending', 'approved')`)
  ]);

  const nowIso = new Date().toISOString();
  const visible = active.filter((it) => {
    if (isAdminPreview) return true;
    if (it.status !== 'published') return false;
    if (it.expire_at && it.expire_at < nowIso) return false;
    return true;
  });

  const sectionCounts = { all: visible.length };
  for (const k of Object.keys(STUDY_SECTIONS)) sectionCounts[k] = 0;
  for (const it of visible) {
    if (sectionCounts[it.pillar_slug] !== undefined) sectionCounts[it.pillar_slug] += 1;
  }

  const section = String(url.searchParams.get('section') || url.searchParams.get('pillar') || '').trim().toLowerCase();
  const stage = String(url.searchParams.get('stage') || '').trim().toLowerCase();
  const classLbl = String(url.searchParams.get('class_label') || '').trim().toLowerCase();
  const stream = String(url.searchParams.get('stream') || '').trim().toLowerCase();
  const board = String(url.searchParams.get('board') || '').trim().toLowerCase();
  const kind = String(url.searchParams.get('kind') || '').trim().toLowerCase();
  const examBoard = String(url.searchParams.get('exam_board') || '').trim().toLowerCase();
  const subject = String(url.searchParams.get('subject') || '').trim().toLowerCase();
  const medium = String(url.searchParams.get('medium') || '').trim().toLowerCase();
  const year = String(url.searchParams.get('year') || '').trim();
  const editionType = String(url.searchParams.get('edition_type') || '').trim().toLowerCase();
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

  const filtered = visible.filter((it) => {
    if (section && section !== 'all' && it.pillar_slug !== section) return false;
    if (stage && stage !== 'all' && it.school_stage !== stage) return false;
    if (classLbl && classLbl !== 'all' && !String(it.class_grade || '').toLowerCase().includes(classLbl)) return false;
    if (stream && stream !== 'all' && it.school_stream !== stream) return false;
    if (board && board !== 'all' && !`${it.school_board} ${it.board_exam}`.toLowerCase().includes(board)) return false;
    if (kind && kind !== 'all' && it.school_resource_kind !== kind) return false;
    if (examBoard && examBoard !== 'all' && !`${it.board_exam} ${it.title_en}`.toLowerCase().includes(examBoard)) return false;
    if (subject && subject !== 'all' && !`${it.subject_name} ${it.title_en}`.toLowerCase().includes(subject)) return false;
    if (medium && medium !== 'all' && it.medium_lang !== medium) return false;
    if (year && year !== 'all' && !String(it.pyq_year || it.issue_month || '').includes(year)) return false;
    if (editionType && editionType !== 'all' && it.ca_edition_type !== editionType) return false;
    if (q) {
      const hay = `${it.title_en} ${it.title_or} ${it.summary_en} ${it.summary_or} ${it.board_exam} ${it.subject_name} ${it.class_grade} ${it.academic_edition} ${it.pyq_year}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const featuredItems = visible.filter((it) => it.is_featured === 1 || (portalConfig.featured_slugs || []).includes(it.slug)).slice(0, 6);
  const jsonLd = buildPublicStudyJsonLd(filtered, section || 'all');

  return json({
    ok: true,
    previewMode: isAdminPreview ? 'draft' : 'live',
    total: visible.length,
    count: filtered.length,
    section_counts: sectionCounts,
    items: filtered,
    featuredItems,
    presets,
    portalConfig,
    vidyaDaanSummary: {
      openRequests: Number(pendingReqRow?.open_requests || 0),
      enabled: portalConfig.vidya_daan_enabled !== false
    },
    jsonLd,
    syncedAt: nowIso
  }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

// ============================================================================
// ADMIN ENDPOINT: GET & POST /api/admin/study-studio
// ============================================================================
export async function handleAdminStudyStudioApi(request, env, ctx = null) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureStudyStudioSchema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const reqResourceKey = String(url.searchParams.get('resourceKey') || '').trim();
    const [
      { active, trashed },
      presets,
      submissions,
      portalConfig,
      revisions,
      lmsCourses,
      liveJobs,
      examCountRow,
      studyCategories,
      topicRequests
    ] = await Promise.all([
      loadHydratedStudyLibrary(env.DB),
      safeAll(env.DB, `SELECT * FROM study_presets WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC LIMIT 80`),
      safeAll(env.DB, `SELECT * FROM study_submissions ORDER BY CASE WHEN status = 'pending' THEN 0 WHEN status = 'revision_requested' THEN 1 ELSE 2 END, upvote_count DESC, created_at DESC LIMIT 200`),
      loadPortalConfig(env.DB),
      reqResourceKey
        ? safeAll(env.DB, `SELECT id, resource_key, label, created_at FROM study_revisions WHERE resource_key = ? ORDER BY created_at DESC LIMIT 5`, [reqResourceKey])
        : Promise.resolve([]),
      safeAll(env.DB, `SELECT id, title AS title_en, exam_track FROM lms_courses WHERE status = 'published' ORDER BY updated_at DESC LIMIT 40`),
      safeAll(env.DB, `SELECT slug, title_en, organisation_en FROM job_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 40`),
      safeFirst(env.DB, `SELECT COUNT(*) AS n FROM exam_updates WHERE deleted_at IS NULL`),
      getStudyCategoriesCatalog(env.DB),
      safeAll(env.DB, `SELECT id, category_slug, note_slug, topic_text, created_at FROM study_topic_requests ORDER BY created_at DESC LIMIT 50`)
    ]);

    const kpis = {
      totalResources: active.length,
      schoolDeskCount: active.filter((x) => x.pillar_slug === 'school').length,
      notesGkCount: active.filter((x) => x.pillar_slug === 'notes' || x.pillar_slug === 'gk').length,
      pdfsSyllabusPyqCount: active.filter((x) => x.pillar_slug === 'current-affairs' || x.pillar_slug === 'syllabus' || x.pillar_slug === 'pyqs').length,
      vidyaDaanPending: submissions.filter((s) => s.status === 'pending').length,
      missingOdia: active.filter((x) => x.enOrParity !== 'bilingual').length,
      misfiledExamCount: active.filter((x) => x.isMisfiledExam).length,
      publishedCount: active.filter((x) => x.status === 'published').length,
      draftCount: active.filter((x) => x.status !== 'published').length,
      examUpdatesCount: Number(examCountRow?.n || 0)
    };

    const sectionCounts = { all: active.length };
    for (const k of Object.keys(STUDY_SECTIONS)) sectionCounts[k] = 0;
    for (const it of active) {
      if (sectionCounts[it.pillar_slug] !== undefined) sectionCounts[it.pillar_slug] += 1;
    }

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      sectionCounts,
      studyCategories,
      topicRequests,
      resources: active,
      trashedItems: trashed,
      presets,
      vidyaDaanQueue: submissions,
      portalConfig,
      revisions,
      crossLinkOptions: {
        lmsQuizzes: lmsCourses,
        jobs: liveJobs
      }
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    // v549: Multipart Multi-Format Importer (PDF, PPTX, DOCX, XLSX, CSV, JPG/PNG/WEBP) -> R2 + media_files + env.AI.toMarkdown + $0 AI
    const ctype = String(request.headers.get('Content-Type') || '').toLowerCase();
    if (ctype.includes('multipart/form-data')) {
      try {
        const fd = await request.formData();
        const act = String(fd.get('action') || 'multi_format_import');
        if (act !== 'multi_format_import' && act !== 'upload_extract') {
          return json({ ok: false, error: `Unsupported multipart action: ${act}` }, 400);
        }
        const file = fd.get('file');
        if (!file || typeof file.arrayBuffer !== 'function') {
          return json({ ok: false, error: 'Please select a study file (PDF, PPTX, DOCX, XLSX, CSV, or Photo).' }, 400);
        }
        const origName = String(file.name || 'study-material.pdf').trim();
        const extMatch = origName.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
        const ext = extMatch ? extMatch[1] : '';
        const extInfo = ALLOWED_STUDY_EXTS[ext];
        if (!extInfo) {
          return json({ ok: false, error: `Unsupported file format ".${ext || 'unknown'}". Allowed: PDF, PPTX, DOCX, XLSX, CSV, JPG, PNG, WEBP.` }, 400);
        }
        const buf = await file.arrayBuffer();
        if (buf.byteLength > 20 * 1024 * 1024) {
          return json({ ok: false, error: 'File exceeds 20 MB upload limit.' }, 413);
        }

        const requestedPillar = String(fd.get('pillar_slug') || 'notes').trim().toLowerCase();
        const pillarSlug = STUDY_SECTIONS[requestedPillar] ? requestedPillar : 'notes';
        const mode = String(fd.get('mode') || 'create_resource').trim();
        const boardHint = String(fd.get('board_exam') || 'Odisha & Central').trim().slice(0, 80);
        const baseName = origName.replace(/\.[^.]+$/, '');
        const cleanSlug = sanitizeStudySlug(baseName, `study-${Date.now().toString(36)}`);
        const tsSuffix = Date.now().toString(36);
        const r2Key = `study/${pillarSlug}/${cleanSlug}-${tsSuffix}.${ext}`;
        const fileUrl = `/files/${r2Key}`;
        const sizeLabel = fmtFileSize(buf.byteLength);
        const bucket = getBucket(env);

        if (bucket && typeof bucket.put === 'function') {
          await bucket.put(r2Key, buf, {
            httpMetadata: {
              contentType: extInfo.mime,
              contentDisposition: `inline; filename="${cleanSlug}.${ext}"`,
              cacheControl: 'public, max-age=31536000, immutable'
            },
            customMetadata: {
              source: 'study_multi_format_importer',
              original_name: origName.slice(0, 200),
              pillar_slug: pillarSlug,
              folder: 'StudyLibrary'
            }
          });
          try {
            const schema = await ensureMediaFilesSchema(env.DB);
            const fileId = `mf_${tsSuffix}_${Math.random().toString(36).slice(2, 6)}`;
            const uploadedBy = String(actor.email || actor.username || 'admin');
            const fileCat = extInfo.isImage ? 'image' : (ext === 'pdf' ? 'pdf' : 'document');
            if (schema.hasLegacyCols) {
              await env.DB.prepare(
                `INSERT INTO media_files (
                  id, slug, file_category, storage_provider, r2_key, public_url, original_filename,
                  title_en, mime_type, file_size_bytes, status, uploaded_by, created_at, updated_at,
                  file_key, original_name, folder, size_bytes
                ) VALUES (?, ?, ?, 'r2_primary', ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, 'StudyLibrary', ?)`
              ).bind(
                fileId, fileId, fileCat, r2Key, fileUrl, origName.slice(0, 200),
                baseName.replace(/[-_]+/g, ' ').slice(0, 160), extInfo.mime, buf.byteLength,
                uploadedBy, nowIso, nowIso, r2Key, origName.slice(0, 200), buf.byteLength
              ).run();
            } else {
              await env.DB.prepare(
                `INSERT INTO media_files (id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at)
                 VALUES (?, ?, ?, 'StudyLibrary', ?, ?, ?, ?)`
              ).bind(fileId, r2Key, origName.slice(0, 200), extInfo.mime, buf.byteLength, uploadedBy, nowIso).run();
            }
          } catch { /* non-fatal media_files sync */ }
        }

        // Extract Markdown via Cloudflare env.AI.toMarkdown() + lightweight XML/CSV/text fallback
        let extractedText = '';
        if (!extInfo.isImage && env.AI && typeof env.AI.toMarkdown === 'function') {
          try {
            const mdRes = await env.AI.toMarkdown([{
              name: origName,
              blob: new Blob([buf], { type: extInfo.mime })
            }]);
            const first = Array.isArray(mdRes) ? mdRes[0] : mdRes;
            extractedText = String((first && (first.data || first.markdown || first.text)) || '').trim().slice(0, 24000);
          } catch { /* fallback below */ }
        }
        if (!extractedText) {
          extractedText = extractXmlOrTextFallback(buf, ext, origName);
        }

        // Persist low-data Markdown into media_extracted_text so public Lite Reader works immediately
        if (!extInfo.isImage && extractedText) {
          try {
            await env.DB.prepare(
              `CREATE TABLE IF NOT EXISTS media_extracted_text (
                asset_key TEXT PRIMARY KEY,
                source_kind TEXT NOT NULL DEFAULT 'r2',
                markdown_text TEXT NOT NULL DEFAULT '',
                byte_length INTEGER NOT NULL DEFAULT 0,
                pii_warning TEXT NOT NULL DEFAULT '',
                authenticity_note TEXT NOT NULL DEFAULT '',
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
              )`
            ).run();
            const cleanMd = extractedText.slice(0, 24000);
            await env.DB.prepare(
              `INSERT INTO media_extracted_text (asset_key, source_kind, markdown_text, byte_length, pii_warning, authenticity_note, updated_at)
               VALUES (?, 'r2', ?, ?, '', 'Uploaded via CSOdisha Study Library Multi-Format Importer.', ?)
               ON CONFLICT(asset_key) DO UPDATE SET markdown_text = excluded.markdown_text, byte_length = excluded.byte_length, updated_at = excluded.updated_at`
            ).bind(r2Key, cleanMd, cleanMd.length, nowIso).run();
          } catch { /* non-fatal */ }
        }

        // Auto-generate bilingual Study Metadata + Flashcards + MCQs via $0 AI Router
        const fallbackTitle = baseName.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 140) || 'Odisha Study Material';
        const fbPack = buildFallbackStudyPack(fallbackTitle, pillarSlug, boardHint);
        let parsedAi = null;
        let provider = 'Local Rule Engine';
        try {
          const aiRes = await invokeStudioAi(env, {
            task: 'parse_and_structure',
            systemPrompt: [
              'You are CSOdisha Study Library Multi-Format Curriculum Editor for Odisha exams (OPSC, OSSC, OSSSC, BSE/CHSE Odisha, NCERT).',
              'Extract structured bilingual (English + Unicode NFC Odia) study metadata, flashcards & MCQs from the uploaded file excerpt.',
              'Return STRICT JSON ONLY with keys: title_en, title_or, pillar_slug (one of: school, notes, gk, current-affairs, syllabus, pyqs), category_slug, subcategory_slug, board_exam, subject_name, summary_en, summary_or, content_en, content_or, tags (string[]), key_topics_en_or ([{en,or}]), flashcards ([{front_en,front_or,back_en,back_or}] x6), mcqs ([{q_en,q_or,options_en,options_or,answer_index,explanation_en,explanation_or}] x8).'
            ].join(' '),
            userPrompt: JSON.stringify({
              filename: origName,
              format: extInfo.format,
              pillarHint: pillarSlug,
              boardHint,
              excerpt: extractedText.slice(0, 9500)
            }),
            structuredJson: true,
            maxTokens: 2800,
            temperature: 0.2
          });
          if (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') {
            parsedAi = aiRes.parsed;
            provider = aiRes.providerLabel || aiRes.provider || '$0 Free AI';
          }
        } catch { /* deterministic fallback */ }

        const finalPillar = STUDY_SECTIONS[parsedAi?.pillar_slug] ? parsedAi.pillar_slug : pillarSlug;
        const finalTitleEn = String(parsedAi?.title_en || fallbackTitle).trim().slice(0, 220);
        const finalTitleOr = String(parsedAi?.title_or || fbPack.title_or).trim().normalize('NFC').slice(0, 240);
        const finalCat = slugifyHierarchy(parsedAi?.category_slug || 'odisha-history-culture', 'general-notes');
        const canonCat = getCanonicalCategory(finalCat);
        const finalSub = parsedAi?.subcategory_slug ? slugifyHierarchy(parsedAi.subcategory_slug, '') : '';
        const canonSub = finalSub ? getCanonicalSubcategory(finalCat, finalSub) : null;
        const finalBoard = String(parsedAi?.board_exam || boardHint || 'Odisha & Central').trim().slice(0, 80);
        const finalSubject = String(parsedAi?.subject_name || '').trim().slice(0, 100);
        const finalSummaryEn = String(parsedAi?.summary_en || fbPack.summary_en).trim().slice(0, 1000);
        const finalSummaryOr = String(parsedAi?.summary_or || fbPack.summary_or).trim().normalize('NFC').slice(0, 1000);
        const finalBodyEn = String(parsedAi?.content_en || parsedAi?.body_en || fbPack.content_en).trim().slice(0, 45000);
        const finalBodyOr = String(parsedAi?.content_or || parsedAi?.body_or || fbPack.content_or).trim().normalize('NFC').slice(0, 45000);
        const finalTopics = Array.isArray(parsedAi?.key_topics_en_or) && parsedAi.key_topics_en_or.length ? parsedAi.key_topics_en_or.slice(0, 10) : fbPack.key_topics_en_or;
        const finalFlashcards = Array.isArray(parsedAi?.flashcards) && parsedAi.flashcards.length ? parsedAi.flashcards.slice(0, 12) : fbPack.flashcards;
        const finalMcqs = Array.isArray(parsedAi?.mcqs) && parsedAi.mcqs.length ? parsedAi.mcqs.slice(0, 10) : fbPack.mcqs;
        const finalTags = Array.isArray(parsedAi?.tags) ? parsedAi.tags.map(String).slice(0, 10) : [finalPillar, finalBoard, extInfo.format];

        const fileAttachment = extInfo.isImage
          ? { url: fileUrl, caption_en: finalTitleEn, caption_or: finalTitleOr, format: 'photo', size_label: sizeLabel }
          : { title_en: origName, title_or: finalTitleOr, url: fileUrl, format: extInfo.format, size_label: sizeLabel };

        const extractedPayload = {
          title_en: finalTitleEn,
          title_or: finalTitleOr,
          pillar_slug: finalPillar,
          category_slug: finalCat,
          category_title_en: (canonCat && canonCat.title_en) || humanizeSlug(finalCat),
          category_title_or: (canonCat && canonCat.title_or) || 'ଅଧ୍ୟୟନ ନୋଟ୍ସ',
          subcategory_slug: finalSub,
          subcategory_title_en: (canonSub && canonSub.title_en) || (finalSub ? humanizeSlug(finalSub) : ''),
          subcategory_title_or: (canonSub && canonSub.title_or) || '',
          board_exam: finalBoard,
          subject_name: finalSubject,
          summary_en: finalSummaryEn,
          summary_or: finalSummaryOr,
          body_en: finalBodyEn,
          body_or: finalBodyOr,
          content_en: finalBodyEn,
          content_or: finalBodyOr,
          tags: finalTags,
          key_topics_en_or: finalTopics,
          flashcards: finalFlashcards,
          mcqs: finalMcqs,
          pdf_url: ext === 'pdf' ? fileUrl : '',
          pdf_size_label: sizeLabel,
          attached_files: extInfo.isImage ? [] : [fileAttachment],
          attached_photos: extInfo.isImage ? [fileAttachment] : []
        };

        if (mode === 'extract_only' || mode === 'attach_to_composer') {
          return json({
            ok: true,
            file: { url: fileUrl, r2_key: r2Key, original_name: origName, format: extInfo.format, isImage: extInfo.isImage, size_bytes: buf.byteLength, size_label: sizeLabel },
            extracted: extractedPayload,
            provider,
            textLength: extractedText.length
          });
        }

        // Create live study resource directly in D1
        const gid = `ig_sl_${tsSuffix}_${Math.random().toString(36).slice(2, 6)}`;
        const finalSlug = sanitizeStudySlug(finalTitleEn, `study-${tsSuffix}`);
        const topicsFlat = finalTopics.map((t) => (t && (t.en || t.or)) || '').filter(Boolean);
        await env.DB.prepare(`
          INSERT INTO informative_guides (
            id, slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or,
            study_section, edition_tag, exam_board, subject_tag, file_size_label, pdf_url, topics_json,
            category_slug, category_title_en, category_title_or, subcategory_slug, subcategory_title_en, subcategory_title_or,
            attached_files_json, attached_photos_json, mcqs_json, flashcards_json, reading_minutes,
            status, author_email, updated_at
          ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, '2026–27 Verified', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 6, 'published', ?, ?)
        `).bind(
          gid, finalSlug, finalTitleEn, finalTitleOr, finalSummaryEn, finalSummaryOr, finalBodyEn, finalBodyOr,
          finalPillar, finalBoard, finalSubject, sizeLabel, ext === 'pdf' ? fileUrl : '', JSON.stringify(topicsFlat),
          finalCat, extractedPayload.category_title_en, extractedPayload.category_title_or,
          finalSub, extractedPayload.subcategory_title_en, extractedPayload.subcategory_title_or,
          JSON.stringify(extractedPayload.attached_files), JSON.stringify(extractedPayload.attached_photos),
          JSON.stringify(finalMcqs), JSON.stringify(finalFlashcards),
          actor.email || 'admin', nowIso
        ).run();

        await env.DB.prepare(`
          INSERT INTO study_studio_meta (
            resource_key, pillar_slug, board_exam, medium_lang, subject_name, academic_edition,
            pdf_url, pdf_size_label, key_topics_en_or_json, source_attribution, is_enabled, verified_official, deleted_at, updated_at
          ) VALUES (?, ?, ?, 'bilingual', ?, '2026–27 Verified', ?, ?, ?, 'CSO Editorial', 1, 1, '', ?)
        `).bind(
          gid, finalPillar, finalBoard, finalSubject, ext === 'pdf' ? fileUrl : '', sizeLabel,
          JSON.stringify(finalTopics), nowIso
        ).run();

        await purgeStudyCaches(request, [normalizeNotePath({ slug: finalSlug, category_slug: finalCat, subcategory_slug: finalSub })]);
        return json({
          ok: true,
          resource_key: gid,
          slug: finalSlug,
          file: { url: fileUrl, r2_key: r2Key, original_name: origName, format: extInfo.format, size_bytes: buf.byteLength, size_label: sizeLabel },
          extracted: extractedPayload,
          provider
        });
      } catch (err) {
        return json({ ok: false, error: err?.message || 'Multi-format upload & extraction failed' }, 500);
      }
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    // v549: 1-Click $0 AI Complete Study Pack Generator (Bilingual Notes + Key Takeaways + 6-8 Flashcards + 8-10 MCQs)
    if (action === 'generate_complete_study_pack') {
      const titleEn = String(body.title_en || 'Odisha Competitive Study Note').trim();
      const pillarSlug = STUDY_SECTIONS[body.pillar_slug] ? body.pillar_slug : 'notes';
      const boardExam = String(body.board_exam || 'OPSC / OSSC / OSSSC / BSE Odisha').trim();
      const subjectName = String(body.subject_name || '').trim();
      const existingSummary = String(body.summary_en || '').trim();
      const existingBody = String(body.body_en || body.content_en || '').trim();
      const attachedUrl = String(body.pdf_url || '').trim();

      const fb = buildFallbackStudyPack(titleEn, pillarSlug, boardExam);
      let parsed = null;
      let provider = 'Local Rule Engine';

      try {
        const aiRes = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          systemPrompt: [
            'You are Common Sense Odisha Senior Academic Editor (OPSC OAS, OSSC CGL, OSSSC RI/ARI/Amin, BSE/CHSE Odisha, NCERT).',
            'Generate a COMPLETE bilingual (English + Unicode NFC Odia) exam-ready study pack.',
            'Return STRICT JSON ONLY with exact keys:',
            '{"title_or":"...","summary_en":"...","summary_or":"...","content_en":"Structured Markdown with ## headings, bullet points & a Markdown comparison table","content_or":"Structured Odia Markdown","key_takeaways":[{"en":"...","or":"..."}],"flashcards":[{"front_en":"...","front_or":"...","back_en":"...","back_or":"..."}],"mcqs":[{"q_en":"...","q_or":"...","options_en":["A","B","C","D"],"options_or":["A","B","C","D"],"answer_index":0,"explanation_en":"...","explanation_or":"..."}]}.',
            'Include 6 key_takeaways, 6–8 flashcards, and 8–10 high-yield MCQs with bilingual explanations. Never use bracketed placeholders.'
          ].join(' '),
          userPrompt: JSON.stringify({
            title_en: titleEn,
            pillar_slug: pillarSlug,
            board_exam: boardExam,
            subject_name: subjectName,
            attached_url: attachedUrl,
            existing_summary: existingSummary.slice(0, 600),
            existing_notes_excerpt: existingBody.slice(0, 3500)
          }),
          structuredJson: true,
          maxTokens: 3200,
          temperature: 0.25
        });
        if (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') {
          parsed = aiRes.parsed;
          provider = aiRes.providerLabel || aiRes.provider || '$0 Free AI';
        }
      } catch { /* fallback below */ }

      const titleOr = String(parsed?.title_or || fb.title_or).trim().normalize('NFC');
      const summaryEn = String(parsed?.summary_en || fb.summary_en).trim();
      const summaryOr = String(parsed?.summary_or || fb.summary_or).trim().normalize('NFC');
      const contentEn = String(parsed?.content_en || parsed?.body_en || fb.content_en).trim();
      const contentOr = String(parsed?.content_or || parsed?.body_or || fb.content_or).trim().normalize('NFC');
      const rawTopics = Array.isArray(parsed?.key_takeaways) ? parsed.key_takeaways : (Array.isArray(parsed?.key_topics_en_or) ? parsed.key_topics_en_or : []);
      const keyTopics = rawTopics.length
        ? rawTopics.filter((t) => t && (t.en || t.or)).slice(0, 10).map((t) => ({ en: String(t.en || '').trim(), or: String(t.or || '').trim().normalize('NFC') }))
        : fb.key_topics_en_or;
      const rawFlash = Array.isArray(parsed?.flashcards) ? parsed.flashcards : [];
      const flashcards = rawFlash.length >= 4
        ? rawFlash.slice(0, 12).map((fc) => ({
            front_en: String(fc.front_en || fc.front || fc.q || '').trim(),
            front_or: String(fc.front_or || '').trim().normalize('NFC'),
            back_en: String(fc.back_en || fc.back || fc.a || '').trim(),
            back_or: String(fc.back_or || '').trim().normalize('NFC')
          })).filter((fc) => fc.front_en && fc.back_en)
        : fb.flashcards;
      const rawMcqs = Array.isArray(parsed?.mcqs) ? parsed.mcqs : [];
      const mcqs = rawMcqs.length >= 4
        ? rawMcqs.slice(0, 12).map((q) => ({
            q_en: String(q.q_en || q.question || '').trim(),
            q_or: String(q.q_or || '').trim().normalize('NFC'),
            options_en: Array.isArray(q.options_en) ? q.options_en.slice(0, 4).map(String) : (Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : ['Option A', 'Option B', 'Option C', 'Option D']),
            options_or: Array.isArray(q.options_or) ? q.options_or.slice(0, 4).map((s) => String(s).normalize('NFC')) : [],
            answer_index: Math.max(0, Math.min(3, Number(q.answer_index ?? q.answer ?? 0))),
            explanation_en: String(q.explanation_en || q.explanation || 'Verified exam answer.').trim(),
            explanation_or: String(q.explanation_or || '').trim().normalize('NFC')
          })).filter((q) => q.q_en)
        : fb.mcqs;

      return json({
        ok: true,
        provider,
        pack: {
          title_or: titleOr,
          summary_en: summaryEn,
          summary_or: summaryOr,
          content_en: contentEn,
          content_or: contentOr,
          body_en: contentEn,
          body_or: contentOr,
          key_takeaways_json: keyTopics,
          key_topics_en_or: keyTopics,
          flashcards_json: flashcards,
          flashcards,
          mcqs_json: mcqs,
          mcqs
        }
      });
    }

    // v549: Non-destructive Starter Pack Seeder (ONLY when active Total Resources === 0)
    if (action === 'seed_starter_pack') {
      const { active } = await loadHydratedStudyLibrary(env.DB);
      if (active.length > 0) {
        return json({ ok: true, seeded: 0, skipped: true, message: `Skipped: ${active.length} active study resources already exist.` });
      }
      const seededItems = [];
      for (let i = 0; i < STARTER_STUDY_PACK_SEEDS.length; i += 1) {
        const s = STARTER_STUDY_PACK_SEEDS[i];
        const exists = await safeFirst(env.DB, 'SELECT id FROM informative_guides WHERE slug = ? LIMIT 1', [s.slug]);
        if (exists) continue;
        const pack = buildFallbackStudyPack(s.title_en, s.pillar_slug, s.board_exam);
        const gid = `ig_sl_seed_${Date.now().toString(36)}_${i}`;
        const canonCat = getCanonicalCategory(s.category_slug);
        const canonSub = s.subcategory_slug ? getCanonicalSubcategory(s.category_slug, s.subcategory_slug) : null;
        const topicsFlat = pack.key_topics_en_or.map((t) => t.en).filter(Boolean);
        await env.DB.prepare(`
          INSERT INTO informative_guides (
            id, slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or,
            study_section, school_stage, school_class_label, school_board, school_resource_kind,
            edition_tag, exam_board, subject_tag, paper_year, topics_json,
            category_slug, category_title_en, category_title_or, subcategory_slug, subcategory_title_en, subcategory_title_or,
            attached_files_json, attached_photos_json, mcqs_json, flashcards_json, reading_minutes,
            status, author_email, updated_at
          ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '2026–27 Verified', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?, 6, 'published', ?, ?)
        `).bind(
          gid, s.slug, s.title_en, s.title_or, pack.summary_en, pack.summary_or, pack.content_en, pack.content_or,
          s.pillar_slug, s.school_stage || '', s.class_grade || '', s.school_board || '', s.school_resource_kind || '',
          s.board_exam, s.subject_name, s.pyq_year || '', JSON.stringify(topicsFlat),
          s.category_slug, (canonCat && canonCat.title_en) || humanizeSlug(s.category_slug), (canonCat && canonCat.title_or) || 'ଅଧ୍ୟୟନ ନୋଟ୍ସ',
          s.subcategory_slug || '', (canonSub && canonSub.title_en) || humanizeSlug(s.subcategory_slug || ''), (canonSub && canonSub.title_or) || '',
          JSON.stringify(pack.mcqs), JSON.stringify(pack.flashcards),
          actor.email || 'admin', nowIso
        ).run();

        await env.DB.prepare(`
          INSERT INTO study_studio_meta (
            resource_key, pillar_slug, school_stage, class_grade, board_exam, medium_lang, subject_name,
            academic_edition, pyq_year, key_topics_en_or_json, source_attribution, is_featured, is_enabled, verified_official, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, 'bilingual', ?, '2026–27 Verified', ?, ?, 'CSO Editorial', 1, 1, 1, '', ?)
        `).bind(
          gid, s.pillar_slug, s.school_stage || '', s.class_grade || '', s.board_exam, s.subject_name,
          s.pyq_year || '', JSON.stringify(pack.key_topics_en_or), nowIso
        ).run();
        seededItems.push({ resource_key: gid, slug: s.slug, title_en: s.title_en, pillar_slug: s.pillar_slug });
      }
      await purgeStudyCaches(request);
      return json({ ok: true, seeded: seededItems.length, items: seededItems });
    }

    // 1. SAVE RESOURCE (Create or Update + study_studio_meta + 5-version snapshot)
    if (action === 'save_resource') {
      const r = body.resource || body;
      const titleEn = String(r.title_en || '').trim();
      if (titleEn.length < 3) return json({ ok: false, error: 'Resource English title is required (min 3 characters).' }, 400);

      const pillarSlug = STUDY_SECTIONS[r.pillar_slug || r.study_section] ? (r.pillar_slug || r.study_section) : 'notes';
      const pdfUrl = safeUrl(r.pdf_url || '');
      const sourceAttr = String(r.source_attribution || '').trim() || 'CSO Editorial';
      const verifiedOfficial = computeVerifiedOfficial(pdfUrl, sourceAttr);
      const topicsArr = Array.isArray(r.key_topics_en_or)
        ? r.key_topics_en_or.map((t) => ({ en: String(t?.en || '').trim(), or: String(t?.or || '').trim() })).filter((t) => t.en || t.or)
        : [];
      const topicsFlat = topicsArr.map((t) => t.en || t.or).filter(Boolean);
      const statusVal = r.status === 'draft' ? 'draft' : 'published';
      const isEnabled = statusVal === 'published' ? 1 : 0;

      // v535: Hierarchical category, sub-category, multi-format attachments & photos
      const catSlug = slugifyHierarchy(r.category_slug || 'general-notes', 'general-notes');
      const canonCat = getCanonicalCategory(catSlug);
      const catTitleEn = String(r.category_title_en || (canonCat && canonCat.title_en) || humanizeSlug(catSlug)).trim().slice(0, 140);
      const catTitleOr = String(r.category_title_or || (canonCat && canonCat.title_or) || 'ସାଧାରଣ ଅଧ୍ୟୟନ ନୋଟ୍').trim().slice(0, 180);
      const subSlug = r.subcategory_slug ? slugifyHierarchy(r.subcategory_slug, '') : '';
      const canonSub = subSlug ? getCanonicalSubcategory(catSlug, subSlug) : null;
      const subTitleEn = subSlug ? String(r.subcategory_title_en || (canonSub && canonSub.title_en) || humanizeSlug(subSlug)).trim().slice(0, 140) : '';
      const subTitleOr = subSlug ? String(r.subcategory_title_or || (canonSub && canonSub.title_or) || '').trim().slice(0, 180) : '';
      const attachedFiles = Array.isArray(r.attached_files)
        ? r.attached_files
            .map((f) => ({
              title_en: String(f?.title_en || f?.title || '').trim().slice(0, 180),
              title_or: String(f?.title_or || '').trim().slice(0, 200),
              url: safeUrl(f?.url || ''),
              format: String(f?.format || 'pdf').trim().toLowerCase().slice(0, 20),
              size_label: String(f?.size_label || '').trim().slice(0, 40)
            }))
            .filter((f) => f.url)
            .slice(0, 30)
        : [];
      const attachedPhotos = Array.isArray(r.attached_photos)
        ? r.attached_photos
            .map((p) => ({
              url: safeUrl(p?.url || ''),
              caption_en: String(p?.caption_en || p?.caption || '').trim().slice(0, 220),
              caption_or: String(p?.caption_or || '').trim().slice(0, 240)
            }))
            .filter((p) => p.url)
            .slice(0, 30)
        : [];
      const mcqsArr = Array.isArray(r.mcqs) ? r.mcqs.slice(0, 12) : parseJson(r.mcqs_json, []);
      const flashcardsArr = Array.isArray(r.flashcards) ? r.flashcards.slice(0, 16) : parseJson(r.flashcards_json, []);
      const wordCount = `${r.body_en || ''} ${r.summary_en || ''}`.trim().split(/\s+/).filter(Boolean).length;
      const readingMinutes = Math.max(1, Math.min(120, Number(r.reading_minutes || 0) || Math.max(2, Math.ceil(wordCount / 180))));

      let resourceKey = String(r.resource_key || r.id || '').trim();
      let finalSlug = sanitizeStudySlug(r.slug || titleEn, `study-${Date.now().toString(36)}`);

      if (resourceKey && resourceKey.startsWith('ca_')) {
        const caId = resourceKey.slice(3);
        const prevCa = await safeFirst(env.DB, 'SELECT * FROM cso_current_affairs WHERE id = ?', [caId]);
        if (!prevCa) return json({ ok: false, error: 'Current affairs record not found' }, 404);
        const prevMeta = await safeFirst(env.DB, 'SELECT * FROM study_studio_meta WHERE resource_key = ?', [resourceKey]);
        await saveStudyStudioRevision(env.DB, resourceKey, 'Edited Current Affairs Resource', { source: 'cso_current_affairs', ca: prevCa, meta: prevMeta });

        const hlEn = String(r.body_en || '').split('\n').map((s) => s.replace(/^\d+\.\s*/, '').trim()).filter(Boolean);
        const hlOr = String(r.body_or || '').split('\n').map((s) => s.replace(/^\d+\.\s*/, '').trim()).filter(Boolean);
        await env.DB.prepare(
          `UPDATE cso_current_affairs SET title_en = ?, title_or = ?, highlights_en = ?, highlights_or = ?, status = ?, updated_at = ? WHERE id = ?`
        ).bind(
          titleEn.slice(0, 240),
          String(r.title_or || '').slice(0, 260),
          JSON.stringify(hlEn.length ? hlEn : parseJson(prevCa.highlights_en, [])),
          JSON.stringify(hlOr.length ? hlOr : parseJson(prevCa.highlights_or, [])),
          statusVal,
          nowIso,
          caId
        ).run();
        finalSlug = `ca-${slugify(caId || titleEn, 'capsule')}`;
      } else if (resourceKey) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [resourceKey]);
        if (!prev) return json({ ok: false, error: 'Study resource not found' }, 404);
        const prevMeta = await safeFirst(env.DB, 'SELECT * FROM study_studio_meta WHERE resource_key = ?', [resourceKey]);
        await saveStudyStudioRevision(env.DB, resourceKey, 'Edited Study Resource', { source: 'informative_guides', guide: prev, meta: prevMeta });

        finalSlug = String(r.slug || prev.slug || finalSlug).trim() || prev.slug;
        await env.DB.prepare(`
          UPDATE informative_guides SET
            title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, body_en = ?, body_or = ?,
            study_section = ?, school_stage = ?, school_class_label = ?, school_board = ?, school_resource_kind = ?,
            edition_tag = ?, exam_board = ?, subject_tag = ?, paper_year = ?,
            page_count = ?, file_size_label = ?, pdf_url = ?, topics_json = ?,
            category_slug = ?, category_title_en = ?, category_title_or = ?,
            subcategory_slug = ?, subcategory_title_en = ?, subcategory_title_or = ?,
            attached_files_json = ?, attached_photos_json = ?, mcqs_json = ?, flashcards_json = ?, reading_minutes = ?,
            status = ?, updated_at = ?
          WHERE id = ?
        `).bind(
          titleEn.slice(0, 240),
          String(r.title_or || '').slice(0, 260),
          String(r.summary_en || '').slice(0, 1200),
          String(r.summary_or || '').slice(0, 1200),
          String(r.body_en || '').slice(0, 50000),
          String(r.body_or || '').slice(0, 50000),
          pillarSlug,
          String(r.school_stage || '').slice(0, 40),
          String(r.class_grade || r.school_class_label || '').slice(0, 60),
          String(r.school_board || '').slice(0, 40),
          String(r.school_resource_kind || '').slice(0, 40),
          String(r.academic_edition || '2026–27 Verified').slice(0, 80),
          String(r.board_exam || 'Odisha & Central').slice(0, 80),
          String(r.subject_name || '').slice(0, 100),
          String(r.pyq_year || '').slice(0, 20),
          Number(r.page_count || 0),
          String(r.pdf_size_label || '').slice(0, 40),
          pdfUrl,
          JSON.stringify(topicsFlat),
          catSlug, catTitleEn, catTitleOr,
          subSlug, subTitleEn, subTitleOr,
          JSON.stringify(attachedFiles), JSON.stringify(attachedPhotos), JSON.stringify(mcqsArr), JSON.stringify(flashcardsArr), readingMinutes,
          statusVal,
          nowIso,
          resourceKey
        ).run();
      } else {
        // Check slug uniqueness
        const dupSlug = await safeFirst(env.DB, 'SELECT id FROM informative_guides WHERE slug = ? LIMIT 1', [finalSlug]);
        if (dupSlug) finalSlug = `${finalSlug}-${Date.now().toString(36).slice(-4)}`;
        resourceKey = `ig_sl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        await env.DB.prepare(`
          INSERT INTO informative_guides (
            id, slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or,
            study_section, school_stage, school_class_label, school_board, school_resource_kind,
            edition_tag, exam_board, subject_tag, paper_year, page_count, file_size_label, pdf_url,
            topics_json, category_slug, category_title_en, category_title_or,
            subcategory_slug, subcategory_title_en, subcategory_title_or,
            attached_files_json, attached_photos_json, mcqs_json, flashcards_json, reading_minutes,
            status, author_email, updated_at
          ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          resourceKey, finalSlug,
          titleEn.slice(0, 240), String(r.title_or || '').slice(0, 260),
          String(r.summary_en || '').slice(0, 1200), String(r.summary_or || '').slice(0, 1200),
          String(r.body_en || '').slice(0, 50000), String(r.body_or || '').slice(0, 50000),
          pillarSlug,
          String(r.school_stage || '').slice(0, 40),
          String(r.class_grade || r.school_class_label || '').slice(0, 60),
          String(r.school_board || '').slice(0, 40),
          String(r.school_resource_kind || '').slice(0, 40),
          String(r.academic_edition || '2026–27 Verified').slice(0, 80),
          String(r.board_exam || 'Odisha & Central').slice(0, 80),
          String(r.subject_name || '').slice(0, 100),
          String(r.pyq_year || '').slice(0, 20),
          Number(r.page_count || 0),
          String(r.pdf_size_label || '').slice(0, 40),
          pdfUrl,
          JSON.stringify(topicsFlat),
          catSlug, catTitleEn, catTitleOr,
          subSlug, subTitleEn, subTitleOr,
          JSON.stringify(attachedFiles), JSON.stringify(attachedPhotos), JSON.stringify(mcqsArr), JSON.stringify(flashcardsArr), readingMinutes,
          statusVal,
          actor.email || 'admin',
          nowIso
        ).run();
      }

      await env.DB.prepare(`
        INSERT INTO study_studio_meta (
          resource_key, pillar_slug, school_stage, class_grade, board_exam, medium_lang,
          subject_name, academic_edition, pyq_year, pdf_url, pdf_size_label, page_count,
          key_topics_en_or_json, related_lms_quiz_id, related_job_slug, source_attribution,
          is_pinned, is_featured, is_enabled, publish_at, expire_at, verified_official, deleted_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(resource_key) DO UPDATE SET
          pillar_slug = excluded.pillar_slug,
          school_stage = excluded.school_stage,
          class_grade = excluded.class_grade,
          board_exam = excluded.board_exam,
          medium_lang = excluded.medium_lang,
          subject_name = excluded.subject_name,
          academic_edition = excluded.academic_edition,
          pyq_year = excluded.pyq_year,
          pdf_url = excluded.pdf_url,
          pdf_size_label = excluded.pdf_size_label,
          page_count = excluded.page_count,
          key_topics_en_or_json = excluded.key_topics_en_or_json,
          related_lms_quiz_id = excluded.related_lms_quiz_id,
          related_job_slug = excluded.related_job_slug,
          source_attribution = excluded.source_attribution,
          is_pinned = excluded.is_pinned,
          is_featured = excluded.is_featured,
          is_enabled = excluded.is_enabled,
          publish_at = excluded.publish_at,
          expire_at = excluded.expire_at,
          verified_official = excluded.verified_official,
          updated_at = excluded.updated_at
      `).bind(
        resourceKey,
        pillarSlug,
        String(r.school_stage || '').slice(0, 40),
        String(r.class_grade || r.school_class_label || '').slice(0, 60),
        String(r.board_exam || 'Odisha & Central').slice(0, 80),
        ['bilingual', 'odia', 'english'].includes(String(r.medium_lang || '').toLowerCase()) ? String(r.medium_lang).toLowerCase() : 'bilingual',
        String(r.subject_name || '').slice(0, 100),
        String(r.academic_edition || '2026–27 Verified').slice(0, 80),
        String(r.pyq_year || '').slice(0, 20),
        pdfUrl,
        String(r.pdf_size_label || '').slice(0, 40),
        Number(r.page_count || 0),
        JSON.stringify(topicsArr),
        String(r.related_lms_quiz_id || '').slice(0, 80),
        String(r.related_job_slug || '').slice(0, 120),
        sourceAttr.slice(0, 120),
        r.is_pinned ? 1 : 0,
        r.is_featured ? 1 : 0,
        isEnabled,
        String(r.publish_at || '').slice(0, 40),
        String(r.expire_at || '').slice(0, 40),
        verifiedOfficial,
        nowIso
      ).run();

      // v536: Invalidate public edge caches + Instant non-blocking IndexNow ping on Study Library publish
      const canonicalNotePath = normalizeNotePath({ slug: finalSlug, category_slug: catSlug, subcategory_slug: subSlug });
      const purgePaths = ['/study-library/', canonicalNotePath, '/api/public/study-live', '/api/public/study-library/categories'];
      if (catSlug && catSlug !== 'general-notes') {
        purgePaths.push(`/study-library/${encodeURIComponent(catSlug)}/`);
        if (subSlug) purgePaths.push(`/study-library/${encodeURIComponent(catSlug)}/${encodeURIComponent(subSlug)}/`);
      }
      await invalidateAllPublicCaches(request, purgePaths).catch(() => {});

      let indexnow = null;
      if (statusVal === 'published' && !resourceKey.startsWith('ca_')) {
        const pingUrls = [`https://csodisha.com${canonicalNotePath}`, 'https://csodisha.com/study-library/'];
        if (catSlug && catSlug !== 'general-notes') {
          pingUrls.push(`https://csodisha.com/study-library/${encodeURIComponent(catSlug)}/`);
          if (subSlug) {
            pingUrls.push(`https://csodisha.com/study-library/${encodeURIComponent(catSlug)}/${encodeURIComponent(subSlug)}/`);
          }
        }
        try {
          let effectiveEnv = env;
          if (!env.INDEXNOW_KEY) {
            const keyRow = await safeFirst(env.DB, "SELECT value_json FROM site_settings WHERE key IN ('indexnow_key', 'seo_indexnow_key') LIMIT 1");
            if (keyRow && keyRow.value_json) {
              const parsedKey = String(parseJson(keyRow.value_json, keyRow.value_json) || '').trim();
              if (/^[a-zA-Z0-9-]{8,128}$/.test(parsedKey)) {
                effectiveEnv = { ...env, INDEXNOW_KEY: parsedKey };
              }
            }
          }
          indexnow = pingIndexNowUrls(effectiveEnv, pingUrls, ctx, 'study_studio_publish');
        } catch {}
      }

      return json({ ok: true, resource_key: resourceKey, slug: finalSlug, live_url: canonicalNotePath, verified_official: verifiedOfficial, indexnow });
    }

    // 2. TOGGLE LIVE / PIN / FEATURED
    if ((action === 'toggle_live' || action === 'toggle_pin' || action === 'toggle_featured') && body.resource_key) {
      const rk = String(body.resource_key);
      const isCa = rk.startsWith('ca_');
      const curMeta = await safeFirst(env.DB, 'SELECT * FROM study_studio_meta WHERE resource_key = ?', [rk]);

      if (action === 'toggle_live') {
        let nextEnabled = 1;
        if (isCa) {
          const prev = await safeFirst(env.DB, 'SELECT * FROM cso_current_affairs WHERE id = ?', [rk.slice(3)]);
          if (!prev) return json({ ok: false, error: 'Resource not found' }, 404);
          await saveStudyStudioRevision(env.DB, rk, 'Toggled Live Status', { source: 'cso_current_affairs', ca: prev, meta: curMeta });
          nextEnabled = prev.status === 'published' ? 0 : 1;
          await env.DB.prepare('UPDATE cso_current_affairs SET status = ?, updated_at = ? WHERE id = ?').bind(nextEnabled ? 'published' : 'draft', nowIso, rk.slice(3)).run();
        } else {
          const prev = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rk]);
          if (!prev) return json({ ok: false, error: 'Resource not found' }, 404);
          await saveStudyStudioRevision(env.DB, rk, 'Toggled Live Status', { source: 'informative_guides', guide: prev, meta: curMeta });
          nextEnabled = prev.status === 'published' ? 0 : 1;
          await env.DB.prepare('UPDATE informative_guides SET status = ?, updated_at = ? WHERE id = ?').bind(nextEnabled ? 'published' : 'draft', nowIso, rk).run();
        }
        await env.DB.prepare(`
          INSERT INTO study_studio_meta (resource_key, is_enabled, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(resource_key) DO UPDATE SET is_enabled = excluded.is_enabled, updated_at = excluded.updated_at
        `).bind(rk, nextEnabled, nowIso).run();
        await purgeStudyCaches(request);
        return json({ ok: true, resource_key: rk, is_enabled: nextEnabled });
      }

      if (action === 'toggle_pin') {
        const nextPin = curMeta && Number(curMeta.is_pinned) === 1 ? 0 : 1;
        await env.DB.prepare(`
          INSERT INTO study_studio_meta (resource_key, is_pinned, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(resource_key) DO UPDATE SET is_pinned = excluded.is_pinned, updated_at = excluded.updated_at
        `).bind(rk, nextPin, nowIso).run();
        if (!isCa) {
          await env.DB.prepare('UPDATE informative_guides SET is_pinned = ?, updated_at = ? WHERE id = ?').bind(nextPin, nowIso, rk).run().catch(() => {});
        }
        await purgeStudyCaches(request);
        return json({ ok: true, resource_key: rk, is_pinned: nextPin });
      }

      if (action === 'toggle_featured') {
        const nextFeat = curMeta && Number(curMeta.is_featured) === 1 ? 0 : 1;
        await env.DB.prepare(`
          INSERT INTO study_studio_meta (resource_key, is_featured, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(resource_key) DO UPDATE SET is_featured = excluded.is_featured, updated_at = excluded.updated_at
        `).bind(rk, nextFeat, nowIso).run();
        await purgeStudyCaches(request);
        return json({ ok: true, resource_key: rk, is_featured: nextFeat });
      }
    }

    // Helper: idempotent single misfiled resource -> exam_updates migration + archive
    async function moveSingleResourceToExamUpdates(rk) {
      const isCa = rk.startsWith('ca_');
      const curMeta = await safeFirst(env.DB, 'SELECT * FROM study_studio_meta WHERE resource_key = ?', [rk]);
      let curTitleEn = '';
      let curTitleOr = '';
      let curSlug = '';
      let curBoard = 'Odisha Board';
      let curPdfUrl = (curMeta && curMeta.pdf_url) || '';
      let curOfficialUrl = '';
      let curAdvt = '';

      if (isCa) {
        const ca = await safeFirst(env.DB, 'SELECT * FROM cso_current_affairs WHERE id = ?', [rk.slice(3)]);
        if (!ca) return { found: false };
        await saveStudyStudioRevision(env.DB, rk, 'Moved to Exam Updates', { source: 'cso_current_affairs', ca, meta: curMeta });
        curTitleEn = String(ca.title_en || '');
        curTitleOr = String(ca.title_or || '');
        curSlug = `ca-${slugify(ca.id || ca.title_en, 'exam')}`;
        curBoard = (curMeta && curMeta.board_exam) || 'Odisha / National Board';
      } else {
        const guide = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rk]);
        if (!guide) return { found: false };
        await saveStudyStudioRevision(env.DB, rk, 'Moved to Exam Updates', { source: 'informative_guides', guide, meta: curMeta });
        curTitleEn = String(guide.title_en || '');
        curTitleOr = String(guide.title_or || '');
        curSlug = String(guide.slug || slugify(curTitleEn, 'exam'));
        curBoard = String((curMeta && curMeta.board_exam) || guide.exam_board || 'Odisha Board');
        curPdfUrl = curPdfUrl || String(guide.pdf_url || '');
        curOfficialUrl = String(guide.official_url || '');
        const advtMatch = curTitleEn.match(/(?:Advt\.?\s*No\.?\s*|Notice\s*No\.?\s*)([A-Za-z0-9/\-]+)/i);
        curAdvt = advtMatch ? advtMatch[1] : '';
      }

      const normTitle = curTitleEn.trim().toLowerCase();
      const baseSlug = curSlug.replace(/^(?:ca-)+20\d{2}-\d{2}-\d{2}-/, '').replace(/-exam$/, '');
      const existingExam = await safeFirst(
        env.DB,
        `SELECT id, slug, title_en, title_or, official_url, pdf_url FROM exam_updates
         WHERE deleted_at IS NULL
           AND (
             LOWER(slug) = LOWER(?)
             OR LOWER(slug) = LOWER(?)
             OR LOWER(slug) = LOWER(?)
             OR LOWER(slug) = LOWER(?)
             OR LOWER(TRIM(title_en)) = ?
             OR (? != '' AND LOWER(TRIM(COALESCE(advt_notice_no, ''))) = LOWER(TRIM(?)))
           )
         LIMIT 1`,
        [curSlug, `${curSlug}-exam`, baseSlug, `${baseSlug}-exam`, normTitle, curAdvt, curAdvt]
      );

      let targetExamId = '';
      let deduplicated = false;
      if (existingExam) {
        deduplicated = true;
        targetExamId = String(existingExam.id);
        await env.DB.prepare(`
          UPDATE exam_updates
          SET title_or = CASE WHEN COALESCE(TRIM(title_or), '') = '' THEN ? ELSE title_or END,
              official_url = CASE WHEN COALESCE(TRIM(official_url), '') = '' THEN ? ELSE official_url END,
              pdf_url = CASE WHEN COALESCE(TRIM(pdf_url), '') = '' THEN ? ELSE pdf_url END,
              updated_at = ?
          WHERE id = ?
        `).bind(curTitleOr, curOfficialUrl, curPdfUrl, nowIso, existingExam.id).run().catch(() => {});
      } else {
        const examCat = inferExamCategoryFromTitle(curTitleEn);
        const examSlug = `${slugify(baseSlug || curSlug, 'exam').slice(0, 75)}-exam`;
        const ins = await env.DB.prepare(`
          INSERT INTO exam_updates (slug, category, title_en, title_or, conducting_body, advt_notice_no, official_url, pdf_url, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
        `).bind(
          examSlug, examCat, curTitleEn.slice(0, 240), curTitleOr.slice(0, 260),
          curBoard.slice(0, 100), curAdvt.slice(0, 60), curOfficialUrl, curPdfUrl, nowIso, nowIso
        ).run().catch(() => null);
        targetExamId = String(ins?.meta?.last_row_id || '');
      }

      // Cleanly archive/soft-remove misfiled copy from Study Resources
      if (isCa) {
        await env.DB.prepare("UPDATE cso_current_affairs SET status = 'archived', updated_at = ? WHERE id = ?").bind(nowIso, rk.slice(3)).run();
      } else {
        await env.DB.prepare("UPDATE informative_guides SET status = 'draft', deleted_at = ?, updated_at = ? WHERE id = ?").bind(nowIso, nowIso, rk).run();
      }
      await env.DB.prepare(`
        INSERT INTO study_studio_meta (resource_key, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?)
        ON CONFLICT(resource_key) DO UPDATE SET is_enabled = 0, deleted_at = excluded.deleted_at, updated_at = excluded.updated_at
      `).bind(rk, nowIso, nowIso).run();

      return { found: true, targetExamId, deduplicated };
    }

    // 3. DUPLICATE-SAFE MOVE TO EXAM UPDATES (Single or Bulk Misfiled Sweep)
    if (action === 'move_to_exam_updates' && body.resource_key) {
      const res = await moveSingleResourceToExamUpdates(String(body.resource_key));
      if (!res.found) return json({ ok: false, error: 'Resource not found' }, 404);
      await invalidateAllPublicCaches(request, ['/study-library/', '/exam-updates/', '/api/public/study-live', '/api/public/study-library/list', '/api/public/exam-updates-live']).catch(() => {});
      const [{ active }, examCntRow] = await Promise.all([
        loadHydratedStudyLibrary(env.DB),
        safeFirst(env.DB, `SELECT COUNT(*) AS n FROM exam_updates WHERE deleted_at IS NULL`)
      ]);
      return json({
        ok: true,
        movedToExamId: res.targetExamId,
        deduplicated: res.deduplicated,
        studyCount: active.length,
        examUpdatesCount: Number(examCntRow?.n || 0),
        syncedAt: nowIso,
        message: res.deduplicated
          ? 'Already present in Exam Updates — merged missing fields without duplicating, and cleanly archived misfiled copy from Study Library.'
          : 'Moved cleanly to Exam Updates and archived misfiled copy from Study Library.'
      });
    }

    if (action === 'move_all_misfiled_to_exam_updates') {
      const { active } = await loadHydratedStudyLibrary(env.DB);
      const misfiled = active.filter((it) => it.isMisfiledExam);
      let processed = 0;
      let created = 0;
      let deduplicated = 0;
      for (const item of misfiled) {
        const res = await moveSingleResourceToExamUpdates(String(item.resource_key));
        if (!res.found) continue;
        processed += 1;
        if (res.deduplicated) deduplicated += 1;
        else created += 1;
      }
      await invalidateAllPublicCaches(request, ['/study-library/', '/exam-updates/', '/api/public/study-live', '/api/public/study-library/list', '/api/public/exam-updates-live']).catch(() => {});
      const [{ active: afterActive }, examCntRow] = await Promise.all([
        loadHydratedStudyLibrary(env.DB),
        safeFirst(env.DB, `SELECT COUNT(*) AS n FROM exam_updates WHERE deleted_at IS NULL`)
      ]);
      return json({
        ok: true,
        processed,
        created,
        deduplicated,
        studyCount: afterActive.length,
        examUpdatesCount: Number(examCntRow?.n || 0),
        syncedAt: nowIso
      });
    }

    // 4. DUPLICATE / TRASH / RESTORE / PERMANENT DELETE
    if (action === 'duplicate_resource' && body.resource_key) {
      const rk = String(body.resource_key);
      if (rk.startsWith('ca_')) {
        return json({ ok: false, error: 'Duplicate is supported for Study Library guides. Create a new guide from this capsule instead.' }, 400);
      }
      const prev = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rk]);
      if (!prev) return json({ ok: false, error: 'Resource not found' }, 404);
      const prevMeta = await safeFirst(env.DB, 'SELECT * FROM study_studio_meta WHERE resource_key = ?', [rk]);
      const newId = `ig_sl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const newSlug = sanitizeStudySlug(`${prev.slug}-copy-${Date.now().toString(36).slice(-3)}`);
      await env.DB.prepare(`
        INSERT INTO informative_guides (
          id, slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or,
          study_section, school_stage, school_class_label, school_board, school_resource_kind,
          edition_tag, exam_board, subject_tag, paper_year, page_count, file_size_label, pdf_url,
          topics_json, status, author_email, updated_at
        ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
      `).bind(
        newId, newSlug, `${prev.title_en} (Copy)`.slice(0, 240), prev.title_or || '',
        prev.summary_en || '', prev.summary_or || '', prev.body_en || '', prev.body_or || '',
        prev.study_section || inferStudySection(prev) || 'notes',
        prev.school_stage || '', prev.school_class_label || '', prev.school_board || '', prev.school_resource_kind || '',
        prev.edition_tag || '2026–27 Verified', prev.exam_board || 'Odisha & Central', prev.subject_tag || '', prev.paper_year || '',
        Number(prev.page_count || 0), prev.file_size_label || '', prev.pdf_url || '',
        prev.topics_json || '[]', actor.email || 'admin', nowIso
      ).run();
      if (prevMeta) {
        await env.DB.prepare(`
          INSERT INTO study_studio_meta (
            resource_key, pillar_slug, school_stage, class_grade, board_exam, medium_lang,
            subject_name, academic_edition, pyq_year, pdf_url, pdf_size_label, page_count,
            key_topics_en_or_json, related_lms_quiz_id, related_job_slug, source_attribution,
            is_pinned, is_featured, is_enabled, verified_official, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, '', ?)
        `).bind(
          newId, prevMeta.pillar_slug || 'notes', prevMeta.school_stage || '', prevMeta.class_grade || '',
          prevMeta.board_exam || 'Odisha & Central', prevMeta.medium_lang || 'bilingual',
          prevMeta.subject_name || '', prevMeta.academic_edition || '2026–27 Verified', prevMeta.pyq_year || '',
          prevMeta.pdf_url || '', prevMeta.pdf_size_label || '', Number(prevMeta.page_count || 0),
          prevMeta.key_topics_en_or_json || '[]', prevMeta.related_lms_quiz_id || '', prevMeta.related_job_slug || '',
          prevMeta.source_attribution || 'CSO Editorial', Number(prevMeta.verified_official || 0), nowIso
        ).run();
      }
      return json({ ok: true, resource_key: newId, slug: newSlug });
    }

    if (action === 'trash_resource' && body.resource_key) {
      const rk = String(body.resource_key);
      const isCa = rk.startsWith('ca_');
      const curMeta = await safeFirst(env.DB, 'SELECT * FROM study_studio_meta WHERE resource_key = ?', [rk]);
      if (isCa) {
        const ca = await safeFirst(env.DB, 'SELECT * FROM cso_current_affairs WHERE id = ?', [rk.slice(3)]);
        if (ca) await saveStudyStudioRevision(env.DB, rk, 'Moved to Trash', { source: 'cso_current_affairs', ca, meta: curMeta });
        await env.DB.prepare("UPDATE cso_current_affairs SET status = 'archived', updated_at = ? WHERE id = ?").bind(nowIso, rk.slice(3)).run();
      } else {
        const g = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rk]);
        if (g) await saveStudyStudioRevision(env.DB, rk, 'Moved to Trash', { source: 'informative_guides', guide: g, meta: curMeta });
        await env.DB.prepare("UPDATE informative_guides SET deleted_at = ?, status = 'draft', updated_at = ? WHERE id = ?").bind(nowIso, nowIso, rk).run();
      }
      await env.DB.prepare(`
        INSERT INTO study_studio_meta (resource_key, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?)
        ON CONFLICT(resource_key) DO UPDATE SET is_enabled = 0, deleted_at = excluded.deleted_at, updated_at = excluded.updated_at
      `).bind(rk, nowIso, nowIso).run();
      await purgeStudyCaches(request);
      return json({ ok: true, trashed: true, resource_key: rk });
    }

    if ((action === 'restore_resource' || action === 'restore_item') && (body.resource_key || (Array.isArray(body.keys) && body.keys.length))) {
      const keysToRestore = Array.isArray(body.keys) && body.keys.length
        ? body.keys.map(String).filter(Boolean).slice(0, 60)
        : [String(body.resource_key)];
      let restoredCount = 0;
      for (const rk of keysToRestore) {
        const isCa = rk.startsWith('ca_');
        if (isCa) {
          await env.DB.prepare("UPDATE cso_current_affairs SET status = 'draft', updated_at = ? WHERE id = ?").bind(nowIso, rk.slice(3)).run();
        } else {
          await env.DB.prepare("UPDATE informative_guides SET deleted_at = NULL, status = 'draft', updated_at = ? WHERE id = ?").bind(nowIso, rk).run();
        }
        await env.DB.prepare(`
          INSERT INTO study_studio_meta (resource_key, is_enabled, deleted_at, updated_at) VALUES (?, 0, '', ?)
          ON CONFLICT(resource_key) DO UPDATE SET is_enabled = 0, deleted_at = '', updated_at = excluded.updated_at
        `).bind(rk, nowIso).run();
        restoredCount += 1;
      }
      await purgeStudyCaches(request);
      return json({ ok: true, restored: true, restoredCount, status: 'draft', resource_key: keysToRestore[0] });
    }

    if (action === 'empty_trash') {
      if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required to empty Trash Bin.' }, 400);
      const { trashed } = await loadHydratedStudyLibrary(env.DB);
      let purged = 0;
      for (const item of trashed) {
        const rk = String(item.resource_key || '');
        if (!rk) continue;
        if (rk.startsWith('ca_')) {
          await env.DB.prepare('DELETE FROM cso_current_affairs WHERE id = ?').bind(rk.slice(3)).run();
        } else {
          await env.DB.prepare('DELETE FROM informative_guides WHERE id = ?').bind(rk).run();
        }
        await env.DB.prepare('DELETE FROM study_studio_meta WHERE resource_key = ?').bind(rk).run();
        purged += 1;
      }
      await purgeStudyCaches(request);
      return json({ ok: true, purged });
    }

    if (action === 'delete_permanent' && body.resource_key) {
      if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required for permanent delete.' }, 400);
      const rk = String(body.resource_key);
      if (rk.startsWith('ca_')) {
        await env.DB.prepare('DELETE FROM cso_current_affairs WHERE id = ?').bind(rk.slice(3)).run();
      } else {
        await env.DB.prepare('DELETE FROM informative_guides WHERE id = ?').bind(rk).run();
      }
      await env.DB.prepare('DELETE FROM study_studio_meta WHERE resource_key = ?').bind(rk).run();
      await purgeStudyCaches(request);
      return json({ ok: true, deleted: true, resource_key: rk });
    }

    // 5. BULK ACTIONS
    if (action === 'bulk_action') {
      const op = String(body.bulkOp || body.op || '');
      const keys = Array.isArray(body.keys) ? body.keys.map(String).filter(Boolean).slice(0, 60) : [];
      if (!keys.length) return json({ ok: false, error: 'No resources selected' }, 400);

      let affected = 0;
      for (const rk of keys) {
        const isCa = rk.startsWith('ca_');
        if (op === 'publish' || op === 'draft') {
          const st = op === 'publish' ? 'published' : 'draft';
          const en = op === 'publish' ? 1 : 0;
          if (isCa) {
            await env.DB.prepare('UPDATE cso_current_affairs SET status = ?, updated_at = ? WHERE id = ?').bind(st, nowIso, rk.slice(3)).run();
          } else {
            await env.DB.prepare('UPDATE informative_guides SET status = ?, updated_at = ? WHERE id = ?').bind(st, nowIso, rk).run();
          }
          await env.DB.prepare(`
            INSERT INTO study_studio_meta (resource_key, is_enabled, updated_at) VALUES (?, ?, ?)
            ON CONFLICT(resource_key) DO UPDATE SET is_enabled = excluded.is_enabled, updated_at = excluded.updated_at
          `).bind(rk, en, nowIso).run();
          affected++;
        } else if (op === 'assign_pillar' && STUDY_SECTIONS[body.pillar_slug]) {
          if (!isCa) {
            await env.DB.prepare('UPDATE informative_guides SET study_section = ?, updated_at = ? WHERE id = ?').bind(body.pillar_slug, nowIso, rk).run();
          }
          await env.DB.prepare(`
            INSERT INTO study_studio_meta (resource_key, pillar_slug, updated_at) VALUES (?, ?, ?)
            ON CONFLICT(resource_key) DO UPDATE SET pillar_slug = excluded.pillar_slug, updated_at = excluded.updated_at
          `).bind(rk, body.pillar_slug, nowIso).run();
          affected++;
        } else if (op === 'mark_edition_2026_27') {
          const ed = '2026–27 Verified';
          if (!isCa) {
            await env.DB.prepare('UPDATE informative_guides SET edition_tag = ?, updated_at = ? WHERE id = ?').bind(ed, nowIso, rk).run();
          }
          await env.DB.prepare(`
            INSERT INTO study_studio_meta (resource_key, academic_edition, updated_at) VALUES (?, ?, ?)
            ON CONFLICT(resource_key) DO UPDATE SET academic_edition = excluded.academic_edition, updated_at = excluded.updated_at
          `).bind(rk, ed, nowIso).run();
          affected++;
        } else if (op === 'trash') {
          if (isCa) {
            await env.DB.prepare("UPDATE cso_current_affairs SET status = 'archived', updated_at = ? WHERE id = ?").bind(nowIso, rk.slice(3)).run();
          } else {
            await env.DB.prepare("UPDATE informative_guides SET deleted_at = ?, status = 'draft', updated_at = ? WHERE id = ?").bind(nowIso, nowIso, rk).run();
          }
          await env.DB.prepare(`
            INSERT INTO study_studio_meta (resource_key, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?)
            ON CONFLICT(resource_key) DO UPDATE SET is_enabled = 0, deleted_at = excluded.deleted_at, updated_at = excluded.updated_at
          `).bind(rk, nowIso, nowIso).run();
          affected++;
        }
      }
      await purgeStudyCaches(request);
      return json({ ok: true, bulkOp: op, affected });
    }

    // 6. BULK R2 PDF IMPORTER (Preserved + Upgraded inside Study Library Studio)
    if (action === 'bulk_import_pdfs') {
      const items = Array.isArray(body.items) ? body.items.slice(0, 40) : [];
      if (!items.length) return json({ ok: false, error: 'Provide at least 1 PDF entry to import.' }, 400);
      const created = [];
      for (const raw of items) {
        const titleEn = String(raw.title_en || '').trim();
        if (!titleEn) continue;
        const sec = STUDY_SECTIONS[raw.pillar_slug || raw.study_section] ? (raw.pillar_slug || raw.study_section) : 'notes';
        const slug = sanitizeStudySlug(raw.slug || titleEn, `study-${Date.now().toString(36)}-${created.length}`);
        const gid = `ig_sl_${Date.now().toString(36)}_${created.length}_${Math.random().toString(36).slice(2, 5)}`;
        const pdfUrl = safeUrl(raw.pdf_url || '');
        const edition = String(raw.academic_edition || raw.edition_tag || '2026–27 Verified').slice(0, 80);
        const board = String(raw.board_exam || raw.exam_board || 'Odisha & Central').slice(0, 80);
        const classGrade = String(raw.class_grade || raw.school_class_label || '').slice(0, 60);
        const verified = computeVerifiedOfficial(pdfUrl, board);

        await env.DB.prepare(`
          INSERT INTO informative_guides (
            id, slug, category, title_en, title_or, summary_en, study_section,
            school_class_label, edition_tag, exam_board, pdf_url, status, author_email, updated_at
          ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
        `).bind(
          gid, slug, titleEn.slice(0, 240), String(raw.title_or || '').slice(0, 260),
          String(raw.summary_en || `Verified study PDF for ${board}.`).slice(0, 1000),
          sec, classGrade, edition, board, pdfUrl, actor.email || 'admin', nowIso
        ).run();

        await env.DB.prepare(`
          INSERT INTO study_studio_meta (
            resource_key, pillar_slug, class_grade, board_exam, academic_edition,
            pdf_url, source_attribution, is_enabled, verified_official, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'CSO Editorial', 1, ?, '', ?)
        `).bind(gid, sec, classGrade, board, edition, pdfUrl, verified, nowIso).run();
        created.push({ resource_key: gid, slug, title_en: titleEn });
      }
      await purgeStudyCaches(request);
      return json({ ok: true, imported: created.length, items: created });
    }

    // 7. QUICK EXAM & SCHOOL PRESETS CRUD
    if (action === 'save_preset') {
      const p = body.preset || body;
      const titleEn = String(p.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Preset title is required.' }, 400);
      if (p.id) {
        await env.DB.prepare(`
          UPDATE study_presets SET
            title_en = ?, title_or = ?, subtitle_en = ?, subtitle_or = ?,
            badge_label = ?, target_url = ?, filter_section = ?, filter_query = ?,
            sort_order = ?, status = ?, updated_at = ?
          WHERE id = ?
        `).bind(
          titleEn.slice(0, 140), String(p.title_or || '').slice(0, 160),
          String(p.subtitle_en || '').slice(0, 320), String(p.subtitle_or || '').slice(0, 320),
          String(p.badge_label || 'Starter Kit').slice(0, 40),
          safeUrl(p.target_url || '/study-library/') || '/study-library/',
          String(p.filter_section || '').slice(0, 40),
          String(p.filter_query || '').slice(0, 80),
          Number(p.sort_order || 0),
          p.status === 'draft' ? 'draft' : 'published',
          nowIso,
          Number(p.id)
        ).run();
        return json({ ok: true, id: Number(p.id) });
      }
      const key = slugify(p.preset_key || titleEn, `kit-${Date.now().toString(36)}`);
      const ins = await env.DB.prepare(`
        INSERT INTO study_presets (preset_key, title_en, title_or, subtitle_en, subtitle_or, badge_label, target_url, filter_section, filter_query, sort_order, status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        key, titleEn.slice(0, 140), String(p.title_or || '').slice(0, 160),
        String(p.subtitle_en || '').slice(0, 320), String(p.subtitle_or || '').slice(0, 320),
        String(p.badge_label || 'Starter Kit').slice(0, 40),
        safeUrl(p.target_url || '/study-library/') || '/study-library/',
        String(p.filter_section || '').slice(0, 40),
        String(p.filter_query || '').slice(0, 80),
        Number(p.sort_order || 10),
        p.status === 'draft' ? 'draft' : 'published',
        nowIso
      ).run();
      return json({ ok: true, id: ins?.meta?.last_row_id || 0 });
    }

    if (action === 'toggle_preset' && body.id) {
      const prev = await safeFirst(env.DB, 'SELECT status FROM study_presets WHERE id = ?', [Number(body.id)]);
      if (!prev) return json({ ok: false, error: 'Preset not found' }, 404);
      const next = prev.status === 'published' ? 'draft' : 'published';
      await env.DB.prepare('UPDATE study_presets SET status = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, Number(body.id)).run();
      return json({ ok: true, id: Number(body.id), status: next });
    }

    if (action === 'delete_preset' && body.id) {
      await env.DB.prepare("UPDATE study_presets SET deleted_at = ?, status = 'draft', updated_at = ? WHERE id = ?").bind(nowIso, nowIso, Number(body.id)).run();
      return json({ ok: true, deleted: true, id: Number(body.id) });
    }

    // 8. CSO VIDYA DAAN MODERATION (Shared Notes Submissions + Student Requests)
    if (action === 'moderate_vidya_daan' && body.id) {
      const subId = Number(body.id);
      const modOp = String(body.modAction || body.op || '');
      const sub = await safeFirst(env.DB, 'SELECT * FROM study_submissions WHERE id = ?', [subId]);
      if (!sub) return json({ ok: false, error: 'Vidya Daan submission not found' }, 404);

      if (modOp === 'approve_and_publish') {
        if (!body.copyright_verified) {
          return json({ ok: false, error: 'Please confirm copyright & authenticity verification before publishing.' }, 400);
        }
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
        const sec = STUDY_SECTIONS[body.pillar_slug || sub.study_section] ? (body.pillar_slug || sub.study_section) : 'notes';
        const sizeLbl = sub.pdf_size_bytes ? `${(sub.pdf_size_bytes / (1024 * 1024)).toFixed(2)} MB PDF` : 'Structured Notes';
        const contribName = sub.contributor_name || 'Odisha Contributor';
        const contribDist = sub.contributor_district || 'Odisha';
        const sourceAttr = `Vidya Daan Contributor: ${contribName} (${contribDist})`;

        await env.DB.prepare(`
          INSERT INTO informative_guides (
            id, slug, category, title_en, title_or, summary_en, body_en,
            study_section, school_stage, school_class_label, school_board,
            exam_board, subject_tag, paper_year, edition_tag, file_size_label, pdf_url,
            contributor_name, contributor_district, contributor_role, status, author_email, updated_at
          ) VALUES (?, ?, 'study-library', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Community Verified · 2026–27', ?, ?, ?, ?, ?, 'published', ?, ?)
        `).bind(
          guideId, slug,
          String(body.title_en || sub.title_en).slice(0, 240),
          String(body.title_or || sub.title_or || '').slice(0, 260),
          String(body.summary_en || sub.summary_en || `Community verified resource shared by ${contribName} (${contribDist}).`).slice(0, 1000),
          String(body.notes_body || sub.notes_body || '').slice(0, 40000),
          sec, sub.school_stage || '', sub.school_class_label || '', sub.school_board || '',
          sub.exam_board || 'Odisha & Central', sub.subject_tag || 'General Studies', sub.paper_year || '',
          sizeLbl, publicPdfUrl, contribName, contribDist, sub.contributor_role || 'Student',
          actor.email || 'admin', nowIso
        ).run();

        await env.DB.prepare(`
          INSERT INTO study_studio_meta (
            resource_key, pillar_slug, school_stage, class_grade, board_exam, medium_lang,
            subject_name, academic_edition, pyq_year, pdf_url, pdf_size_label, source_attribution,
            is_enabled, verified_official, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Community Verified · 2026–27', ?, ?, ?, ?, 1, ?, '', ?)
        `).bind(
          guideId, sec, sub.school_stage || '', sub.school_class_label || '',
          sub.exam_board || 'Odisha & Central', sub.title_or ? 'bilingual' : 'english',
          sub.subject_tag || 'General Studies', sub.paper_year || '',
          publicPdfUrl, sizeLbl, sourceAttr, publicPdfUrl ? 1 : 0, nowIso
        ).run();

        await env.DB.prepare(`UPDATE study_submissions SET status = 'approved', published_slug = ?, reviewed_at = ? WHERE id = ?`)
          .bind(slug, nowIso, subId).run();
        if (sub.fulfills_request_id) {
          await env.DB.prepare(`UPDATE study_submissions SET status = 'fulfilled', published_slug = ?, reviewed_at = ? WHERE id = ?`)
            .bind(slug, nowIso, Number(sub.fulfills_request_id)).run();
        }
        return json({ ok: true, approved: true, slug, resource_key: guideId });
      }

      if (modOp === 'mark_request_fulfilled') {
        const targetSlug = String(body.published_slug || '').trim();
        if (!targetSlug) return json({ ok: false, error: 'Select or enter the published resource slug that fulfills this request.' }, 400);
        await env.DB.prepare(`UPDATE study_submissions SET status = 'fulfilled', published_slug = ?, reviewer_note = ?, reviewed_at = ? WHERE id = ?`)
          .bind(targetSlug, String(body.reviewer_note || 'Fulfilled by editorial team').slice(0, 300), nowIso, subId).run();
        return json({ ok: true, fulfilled: true, published_slug: targetSlug });
      }

      if (modOp === 'request_revision') {
        await env.DB.prepare(`UPDATE study_submissions SET status = 'revision_requested', reviewer_note = ?, reviewed_at = ? WHERE id = ?`)
          .bind(String(body.reviewer_note || 'Please clarify source or attach clearer PDF scan.').slice(0, 400), nowIso, subId).run();
        return json({ ok: true, status: 'revision_requested' });
      }

      if (modOp === 'reject_spam') {
        if (sub.pdf_r2_key) {
          const bucket = getBucket(env);
          if (bucket) await bucket.delete(sub.pdf_r2_key).catch(() => {});
        }
        await env.DB.prepare(`UPDATE study_submissions SET status = 'rejected', reviewer_note = ?, pdf_r2_key = '', reviewed_at = ? WHERE id = ?`)
          .bind(String(body.reviewer_note || 'Rejected as spam / copyright policy violation').slice(0, 300), nowIso, subId).run();
        return json({ ok: true, rejected: true });
      }

      if (modOp === 'delete_submission') {
        if (sub.pdf_r2_key) {
          const bucket = getBucket(env);
          if (bucket) await bucket.delete(sub.pdf_r2_key).catch(() => {});
        }
        await env.DB.prepare('DELETE FROM study_submissions WHERE id = ?').bind(subId).run();
        return json({ ok: true, deleted: true });
      }

      return json({ ok: false, error: 'Unknown Vidya Daan moderation action' }, 400);
    }

    // 9. ROLLBACK REVISION (5-version snapshot restore)
    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM study_revisions WHERE id = ?', [String(body.revision_id)]);
      if (!rev) return json({ ok: false, error: 'Revision snapshot not found' }, 404);
      const snap = parseJson(rev.snapshot_json, {});
      const rk = String(rev.resource_key);

      if (snap.source === 'cso_current_affairs' && snap.ca) {
        const ca = snap.ca;
        await env.DB.prepare(`UPDATE cso_current_affairs SET title_en = ?, title_or = ?, highlights_en = ?, highlights_or = ?, status = ?, updated_at = ? WHERE id = ?`)
          .bind(ca.title_en || '', ca.title_or || '', ca.highlights_en || '[]', ca.highlights_or || '[]', ca.status || 'published', nowIso, ca.id).run();
      } else if (snap.guide) {
        const g = snap.guide;
        await env.DB.prepare(`
          UPDATE informative_guides SET
            title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, body_en = ?, body_or = ?,
            study_section = ?, school_stage = ?, school_class_label = ?, edition_tag = ?, exam_board = ?,
            subject_tag = ?, paper_year = ?, pdf_url = ?, file_size_label = ?, page_count = ?,
            topics_json = ?, status = ?, deleted_at = NULL, updated_at = ?
          WHERE id = ?
        `).bind(
          g.title_en || '', g.title_or || '', g.summary_en || '', g.summary_or || '', g.body_en || '', g.body_or || '',
          g.study_section || 'notes', g.school_stage || '', g.school_class_label || '', g.edition_tag || '',
          g.exam_board || '', g.subject_tag || '', g.paper_year || '', g.pdf_url || '', g.file_size_label || '',
          Number(g.page_count || 0), g.topics_json || '[]', g.status || 'draft', nowIso, rk
        ).run();
      }

      if (snap.meta) {
        const m = snap.meta;
        await env.DB.prepare(`
          INSERT INTO study_studio_meta (
            resource_key, pillar_slug, school_stage, class_grade, board_exam, medium_lang,
            subject_name, academic_edition, pyq_year, pdf_url, pdf_size_label, page_count,
            key_topics_en_or_json, related_lms_quiz_id, related_job_slug, source_attribution,
            is_pinned, is_featured, is_enabled, publish_at, expire_at, verified_official, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
          ON CONFLICT(resource_key) DO UPDATE SET
            pillar_slug = excluded.pillar_slug, school_stage = excluded.school_stage, class_grade = excluded.class_grade,
            board_exam = excluded.board_exam, medium_lang = excluded.medium_lang, subject_name = excluded.subject_name,
            academic_edition = excluded.academic_edition, pyq_year = excluded.pyq_year, pdf_url = excluded.pdf_url,
            pdf_size_label = excluded.pdf_size_label, page_count = excluded.page_count,
            key_topics_en_or_json = excluded.key_topics_en_or_json, related_lms_quiz_id = excluded.related_lms_quiz_id,
            related_job_slug = excluded.related_job_slug, source_attribution = excluded.source_attribution,
            is_pinned = excluded.is_pinned, is_featured = excluded.is_featured, is_enabled = excluded.is_enabled,
            publish_at = excluded.publish_at, expire_at = excluded.expire_at, verified_official = excluded.verified_official,
            deleted_at = '', updated_at = excluded.updated_at
        `).bind(
          rk, m.pillar_slug || 'notes', m.school_stage || '', m.class_grade || '', m.board_exam || 'Odisha & Central',
          m.medium_lang || 'bilingual', m.subject_name || '', m.academic_edition || '2026–27 Verified', m.pyq_year || '',
          m.pdf_url || '', m.pdf_size_label || '', Number(m.page_count || 0), m.key_topics_en_or_json || '[]',
          m.related_lms_quiz_id || '', m.related_job_slug || '', m.source_attribution || '',
          Number(m.is_pinned || 0), Number(m.is_featured || 0), Number(m.is_enabled ?? 1),
          m.publish_at || '', m.expire_at || '', Number(m.verified_official || 0), nowIso
        ).run();
      }
      await purgeStudyCaches(request);
      return json({ ok: true, restored: true, resource_key: rk });
    }

    // 10. VERIFY PDFS & LINKS (v549: 4s AbortController timeout + HEAD -> GET fallback + R2 head)
    if (action === 'verify_links') {
      const { active } = await loadHydratedStudyLibrary(env.DB);
      const origin = new URL(request.url).origin;
      const bucket = getBucket(env);
      const targets = active.slice(0, 40);
      const results = {};
      let okCount = 0;
      let brokenCount = 0;

      await Promise.all(targets.map(async (it) => {
        const firstAttUrl = Array.isArray(it.attached_files) && it.attached_files[0] && it.attached_files[0].url ? String(it.attached_files[0].url) : '';
        const u = String(it.pdf_url || firstAttUrl || '').trim();
        if (!u) {
          okCount += 1;
          results[it.resource_key] = { id: it.resource_key, hasUrl: false, status: 200, ok: true, note: 'Web Study Guide (No PDF attached)', latencyMs: 1, ms: 1, official: Boolean(it.verified_official) };
          return;
        }
        const t0 = Date.now();
        // Direct R2 check for /files/...
        if (u.startsWith('/files/') && bucket && typeof bucket.head === 'function') {
          try {
            const key = decodeURIComponent(u.slice('/files/'.length));
            const head = await bucket.head(key);
            const latencyMs = Math.max(1, Date.now() - t0);
            if (head) {
              const ct = (head.httpMetadata && head.httpMetadata.contentType) || 'application/pdf';
              const sizeLabel = fmtFileSize(head.size || 0);
              okCount += 1;
              results[it.resource_key] = { id: it.resource_key, hasUrl: true, url: u, status: 200, ok: true, contentType: ct, sizeLabel, latencyMs, ms: latencyMs, official: true };
              return;
            }
          } catch {}
        }
        const checkUrl = u.startsWith('/') ? `${origin}${u}` : u;
        if (!/^https?:\/\//i.test(checkUrl)) {
          brokenCount += 1;
          results[it.resource_key] = { id: it.resource_key, hasUrl: true, url: u, status: 0, ok: false, contentType: '', sizeLabel: '', latencyMs: 0, ms: 0, official: false };
          return;
        }
        const probe = async (method) => {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4000);
          try {
            return await fetch(checkUrl, {
              method,
              redirect: 'follow',
              signal: ctrl.signal,
              headers: { 'User-Agent': 'CSOdisha-StudyLinkVerifier/1.0 (+https://csodisha.com)' }
            });
          } finally {
            clearTimeout(timer);
          }
        };
        let resp = null;
        try {
          resp = await probe('HEAD');
          if (resp.status === 405 || resp.status === 403 || resp.status === 400 || resp.status >= 500) {
            resp = await probe('GET');
          }
        } catch {
          try {
            resp = await probe('GET');
          } catch {
            resp = null;
          }
        }
        const latencyMs = Math.max(1, Date.now() - t0);
        if (resp) {
          const ok = resp.status >= 200 && resp.status < 400;
          if (ok) okCount += 1;
          else brokenCount += 1;
          const ct = resp.headers.get('Content-Type') || '';
          const cl = Number(resp.headers.get('Content-Length') || 0);
          results[it.resource_key] = {
            id: it.resource_key,
            hasUrl: true,
            url: u,
            status: resp.status,
            ok,
            contentType: ct.split(';')[0],
            sizeLabel: cl > 0 ? fmtFileSize(cl) : '',
            latencyMs,
            ms: latencyMs,
            official: VERIFIED_OFFICIAL_RE.test(u)
          };
        } else {
          brokenCount += 1;
          results[it.resource_key] = {
            id: it.resource_key,
            hasUrl: true,
            url: u,
            status: 0,
            ok: false,
            contentType: '',
            sizeLabel: '',
            latencyMs,
            ms: latencyMs,
            official: VERIFIED_OFFICIAL_RE.test(u)
          };
        }
      }));
      return json({ ok: true, checked: targets.length, okCount, brokenCount, results, checkedAt: nowIso });
    }

    // 11. PORTAL CONFIG SAVE / EXPORT / IMPORT
    if (action === 'save_portal_config' || action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare(`
        INSERT INTO study_portal_config (config_key, config_json, updated_at)
        VALUES ('portal_settings', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at
      `).bind(JSON.stringify(cfg), nowIso).run();
      await purgeStudyCaches(request);
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (action === 'export_config') {
      const [portalConfig, presets] = await Promise.all([
        loadPortalConfig(env.DB),
        safeAll(env.DB, `SELECT * FROM study_presets WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC LIMIT 80`)
      ]);
      return json({ ok: true, portalConfig, presets, exportedAt: nowIso });
    }

    // 12. INDEXNOW PING FOR ACTIVE /study-library/ URLs
    if (action === 'ping_indexing') {
      const origin = new URL(request.url).origin;
      const { active } = await loadHydratedStudyLibrary(env.DB);
      const urls = [
        `${origin}/study-library/`,
        `${origin}/study-library/school/`,
        `${origin}/study-library/notes/`,
        `${origin}/study-library/gk/`,
        `${origin}/study-library/current-affairs/`,
        `${origin}/study-library/syllabus/`,
        `${origin}/study-library/pyqs/`,
        `${origin}/study-library/share/`,
        ...active.filter((x) => x.status === 'published').slice(0, 30).map((x) => `${origin}/study-library/${encodeURIComponent(x.slug)}`)
      ];
      let dispatched = false;
      const key = env && env.INDEXNOW_KEY ? String(env.INDEXNOW_KEY).trim() : '';
      if (key) {
        try {
          const r = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({ host: new URL(origin).host, key, urlList: urls })
          });
          dispatched = r.ok;
        } catch {}
      }
      return json({
        ok: true,
        urlCount: urls.length,
        urls: urls.slice(0, 12),
        indexNow: {
          configured: Boolean(key),
          status: dispatched ? 'dispatched' : 'queued',
          pingedAt: nowIso
        }
      });
    }

    return json({ ok: false, error: `Unsupported action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

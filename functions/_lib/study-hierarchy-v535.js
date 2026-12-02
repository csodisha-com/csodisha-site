/**
 * Common Sense Odisha — Hierarchical Study Library SSR Engine (v535)
 * Routes:
 *   GET /study-library/:category/
 *   GET /study-library/:category/:segment/        (Sub-Category Sub-Page OR Direct Note Page)
 *   GET /study-library/:category/:subcategory/:slug/ (Individual Written Note Page)
 *   GET /api/public/study-library/categories      (Live bilingual categories + counts)
 *
 * Non-destructive D1 columns checked via PRAGMA table_info(informative_guides) before ALTER TABLE.
 * Strict CSP: canonical ssr-shell.js, zero inline style=, zero on*=, zero <style>, zero inline <script>.
 */
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER } from './ssr-shell.js';
import { RESERVED_STUDY_SLUGS } from './study-library-v477.js';
import { buildStudyNoteJsonLdBlocks } from './rich-results-jsonld.js';

const V535 = '20261202v572';
const SITE_ORIGIN = 'https://csodisha.com';

const PUBLIC_HTML_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

const PUBLIC_JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

export const STUDY_CATEGORIES_V535 = [
  {
    slug: 'odisha-history-culture',
    icon: '🏛️',
    title_en: 'Odisha History & Culture',
    title_or: 'ଓଡ଼ିଶା ଇତିହାସ ଓ ସଂସ୍କୃତି',
    desc_en: 'Ancient Kalinga to Modern Odisha, Freedom Movement, Kalingan Temple Architecture, and Tribal Heritage notes, slides & PDFs.',
    desc_or: 'ପ୍ରାଚୀନ କଳିଙ୍ଗରୁ ଆଧୁନିକ ଓଡ଼ିଶା, ସ୍ୱାଧୀନତା ସଂଗ୍ରାମ, ମନ୍ଦିର ସ୍ଥାପତ୍ୟ ଓ ଜନଜାତି ଐତିହ୍ୟ ନୋଟ୍ସ ଓ PDF।',
    subcategories: [
      { slug: 'ancient-medieval-odisha', title_en: 'Ancient & Medieval Odisha', title_or: 'ପ୍ରାଚୀନ ଓ ମଧ୍ୟଯୁଗୀୟ ଓଡ଼ିଶା' },
      { slug: 'freedom-movement-odisha', title_en: 'Freedom Movement in Odisha', title_or: 'ଓଡ଼ିଶାରେ ସ୍ୱାଧୀନତା ସଂଗ୍ରାମ' },
      { slug: 'art-architecture-temples', title_en: 'Art, Architecture & Temples', title_or: 'କଳା, ସ୍ଥାପତ୍ୟ ଓ ମନ୍ଦିର' },
      { slug: 'tribal-heritage-festivals', title_en: 'Tribal Heritage & Festivals', title_or: 'ଜନଜାତି ଐତିହ୍ୟ ଓ ପର୍ବପର୍ବାଣୀ' }
    ]
  },
  {
    slug: 'odisha-geography-economy',
    icon: '🗺️',
    title_en: 'Odisha Geography & Economy',
    title_or: 'ଓଡ଼ିଶା ଭୂଗୋଳ ଓ ଅର୍ଥନୀତି',
    desc_en: 'Rivers, dams, mineral belts, agriculture, forests, and Odisha Budget & Economic Survey study packs.',
    desc_or: 'ନଦୀ, ବନ୍ଧ, ଖଣିଜ, ଶିଳ୍ପ, କୃଷି, ଜଙ୍ଗଲ ଏବଂ ଓଡ଼ିଶା ବଜେଟ୍ ଓ ଅର୍ଥନୈତିକ ସର୍ବେକ୍ଷଣ ନୋଟ୍ସ।',
    subcategories: [
      { slug: 'rivers-dams-irrigation', title_en: 'Rivers, Dams & Irrigation', title_or: 'ନଦୀ, ବନ୍ଧ ଓ ଜଳସେଚନ' },
      { slug: 'minerals-industries', title_en: 'Minerals & Industries', title_or: 'ଖଣିଜ ଓ ଶିଳ୍ପ' },
      { slug: 'agriculture-forests', title_en: 'Agriculture & Forests', title_or: 'କୃଷି ଓ ଜଙ୍ଗଲ' },
      { slug: 'budget-economic-survey', title_en: 'Budget & Economic Survey', title_or: 'ବଜେଟ୍ ଓ ଅର୍ଥନୈତିକ ସର୍ବେକ୍ଷଣ' }
    ]
  },
  {
    slug: 'indian-polity-governance',
    icon: '⚖️',
    title_en: 'Indian Polity & Governance',
    title_or: 'ଭାରତୀୟ ରାଜନୀତି ଓ ଶାସନ',
    desc_en: 'Indian Constitution, Fundamental Rights, Panchayati Raj & Odisha Administration, Parliament and Judiciary.',
    desc_or: 'ଭାରତୀୟ ସମ୍ବିଧାନ, ମୌଳିକ ଅଧିକାର, ପଞ୍ଚାୟତି ରାଜ, ଓଡ଼ିଶା ପ୍ରଶାସନ, ସଂସଦ ଓ ନ୍ୟାୟପାଳିକା।',
    subcategories: [
      { slug: 'constitution-fundamental-rights', title_en: 'Constitution & Fundamental Rights', title_or: 'ସମ୍ବିଧାନ ଓ ମୌଳିକ ଅଧିକାର' },
      { slug: 'panchayati-raj-odisha-admin', title_en: 'Panchayati Raj & Odisha Admin', title_or: 'ପଞ୍ଚାୟତି ରାଜ ଓ ଓଡ଼ିଶା ପ୍ରଶାସନ' },
      { slug: 'parliament-judiciary', title_en: 'Parliament & Judiciary', title_or: 'ସଂସଦ ଓ ନ୍ୟାୟପାଳିକା' }
    ]
  },
  {
    slug: 'general-science-environment',
    icon: '🔬',
    title_en: 'General Science & Environment',
    title_or: 'ସାଧାରଣ ବିଜ୍ଞାନ ଓ ପରିବେଶ',
    desc_en: 'Physics, Chemistry, Biology, Human Health, and Odisha Ecology, Wetlands, National Parks & Biodiversity.',
    desc_or: 'ପଦାର୍ଥ, ରସାୟନ, ଜୀବବିଜ୍ଞାନ, ମାନବ ସ୍ୱାସ୍ଥ୍ୟ ଏବଂ ଓଡ଼ିଶାର ପରିବେଶ ଓ ଜୈବ ବିବିଧତା।',
    subcategories: [
      { slug: 'physics-chemistry-basics', title_en: 'Physics & Chemistry Basics', title_or: 'ପଦାର୍ଥ ଓ ରସାୟନ ବିଜ୍ଞାନ ମୌଳିକ' },
      { slug: 'biology-human-health', title_en: 'Biology & Human Health', title_or: 'ଜୀବବିଜ୍ଞାନ ଓ ମାନବ ସ୍ୱାସ୍ଥ୍ୟ' },
      { slug: 'ecology-biodiversity-odisha', title_en: 'Ecology & Biodiversity of Odisha', title_or: 'ଓଡ଼ିଶାର ପରିବେଶ ଓ ଜୈବ ବିବିଧତା' }
    ]
  },
  {
    slug: 'arithmetic-reasoning',
    icon: '🧮',
    title_en: 'Arithmetic & Reasoning',
    title_or: 'ଗଣିତ ଓ ଯୁକ୍ତି',
    desc_en: 'Number system, percentages, Data Interpretation (DI), and logical & analytical reasoning shortcuts and worksheets.',
    desc_or: 'ସଂଖ୍ୟା ପ୍ରଣାଳୀ, ଶତକଡ଼ା, ତଥ୍ୟ ବିଶ୍ଳେଷଣ (DI) ଓ ତାର୍କିକ ଯୁକ୍ତି ଅଭ୍ୟାସ ନୋଟ୍ସ।',
    subcategories: [
      { slug: 'number-system-percentage', title_en: 'Number System & Percentage', title_or: 'ସଂଖ୍ୟା ପ୍ରଣାଳୀ ଓ ଶତକଡ଼ା' },
      { slug: 'data-interpretation', title_en: 'Data Interpretation', title_or: 'ତଥ୍ୟ ବିଶ୍ଳେଷଣ (DI)' },
      { slug: 'logical-analytical-reasoning', title_en: 'Logical & Analytical Reasoning', title_or: 'ତାର୍କିକ ଓ ବିଶ୍ଳେଷଣାତ୍ମକ ଯୁକ୍ତି' }
    ]
  },
  {
    slug: 'odia-english-grammar',
    icon: '✍️',
    title_en: 'Odia & English Grammar',
    title_or: 'ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ବ୍ୟାକରଣ',
    desc_en: 'Odia Byakarana, English grammar & comprehension, and Precis, Translation & Essay writing guides.',
    desc_or: 'ଓଡ଼ିଆ ବ୍ୟାକରଣ, ଇଂରାଜୀ ବ୍ୟାକରଣ ଓ ବୋଧଗମ୍ୟତା, ସାରାଂଶ ଓ ରଚନା ଲେଖନ।',
    subcategories: [
      { slug: 'odia-byakarana', title_en: 'Odia Byakarana', title_or: 'ଓଡ଼ିଆ ବ୍ୟାକରଣ' },
      { slug: 'english-grammar-comprehension', title_en: 'English Grammar & Comprehension', title_or: 'ଇଂରାଜୀ ବ୍ୟାକରଣ ଓ ବୋଧଗମ୍ୟତା' },
      { slug: 'precis-essay-writing', title_en: 'Precis & Essay Writing', title_or: 'ସାରାଂଶ ଓ ରଚନା ଲେଖନ' }
    ]
  },
  {
    slug: 'computer-digital-literacy',
    icon: '💻',
    title_en: 'Computer & Digital Literacy',
    title_or: 'କମ୍ପ୍ୟୁଟର ଓ ଡିଜିଟାଲ ସାକ୍ଷରତା',
    desc_en: 'MS Office & Excel shortcuts, Internet & Cyber Security, and Computer Fundamentals for OSSSC/OSSC skill tests.',
    desc_or: 'MS Office ଓ Excel ସର୍ଟକଟ୍, ଇଣ୍ଟରନେଟ୍, ସାଇବର ସୁରକ୍ଷା ଓ କମ୍ପ୍ୟୁଟର ମୌଳିକ ଜ୍ଞାନ।',
    subcategories: [
      { slug: 'ms-office-shortcuts', title_en: 'MS Office & Shortcuts', title_or: 'MS Office ଓ ସର୍ଟକଟ୍' },
      { slug: 'internet-cyber-security', title_en: 'Internet & Cyber Security', title_or: 'ଇଣ୍ଟରନେଟ୍ ଓ ସାଇବର ସୁରକ୍ଷା' },
      { slug: 'computer-fundamentals', title_en: 'Computer Fundamentals', title_or: 'କମ୍ପ୍ୟୁଟର ମୌଳିକ ଜ୍ଞାନ' }
    ]
  },
  {
    slug: 'current-affairs-notes',
    icon: '🗞️',
    title_en: 'Current Affairs & Notes',
    title_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ଓ ନୋଟ୍ସ',
    desc_en: 'Odisha Monthly Digests, National & International Events, and verified Government Schemes & Reports.',
    desc_or: 'ଓଡ଼ିଶା ମାସିକ ସଂକଳନ, ଜାତୀୟ ଓ ଆନ୍ତର୍ଜାତୀୟ ଘଟଣାବଳୀ ଏବଂ ସରକାରୀ ଯୋଜନା ରିପୋର୍ଟ।',
    subcategories: [
      { slug: 'odisha-monthly-digest', title_en: 'Odisha Monthly Digest', title_or: 'ଓଡ଼ିଶା ମାସିକ ସଂକଳନ' },
      { slug: 'national-international-events', title_en: 'National & International Events', title_or: 'ଜାତୀୟ ଓ ଆନ୍ତର୍ଜାତୀୟ ଘଟଣାବଳୀ' },
      { slug: 'govt-schemes-reports', title_en: 'Govt Schemes & Reports', title_or: 'ସରକାରୀ ଯୋଜନା ଓ ରିପୋର୍ଟ' }
    ]
  }
];

const CANONICAL_CAT_MAP = new Map(STUDY_CATEGORIES_V535.map((c) => [c.slug, c]));

let _hierarchySchemaDone = null;

async function safeAll(db, sql, params = []) {
  try {
    const st = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await st.all();
    return Array.isArray(res?.results) ? res.results : [];
  } catch {
    return [];
  }
}

async function safeFirst(db, sql, params = []) {
  try {
    const st = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    return await st.first();
  } catch {
    return null;
  }
}

export function slugifyHierarchy(raw, fallback = 'general-notes') {
  const s = String(raw || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
  return s || fallback;
}

export function humanizeSlug(slug) {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || 'General Study Notes';
}

export function getCanonicalCategory(slug) {
  return CANONICAL_CAT_MAP.get(String(slug || '').toLowerCase()) || null;
}

export function getCanonicalSubcategory(catSlug, subSlug) {
  const cat = getCanonicalCategory(catSlug);
  if (!cat) return null;
  const s = String(subSlug || '').toLowerCase();
  return (cat.subcategories || []).find((x) => x.slug === s) || null;
}

export function normalizeNotePath(note) {
  const slug = String(note?.slug || '').trim();
  const cat = slugifyHierarchy(note?.category_slug || '', '');
  const sub = slugifyHierarchy(note?.subcategory_slug || '', '');
  if (!slug) return '/study-library/';
  if (cat && cat !== 'general-notes' && sub) {
    return `/study-library/${encodeURIComponent(cat)}/${encodeURIComponent(sub)}/${encodeURIComponent(slug)}/`;
  }
  if (cat && cat !== 'general-notes') {
    return `/study-library/${encodeURIComponent(cat)}/${encodeURIComponent(slug)}/`;
  }
  return `/study-library/${encodeURIComponent(slug)}`;
}

/**
 * Non-destructive additive schema check using PRAGMA table_info(informative_guides) before ALTER TABLE.
 */
export async function ensureStudyHierarchySchema(db) {
  if (!db) return;
  if (_hierarchySchemaDone && _hierarchySchemaDone.db === db) return _hierarchySchemaDone.promise;
  const promise = (async () => {
    const info = await safeAll(db, 'PRAGMA table_info(informative_guides)');
    const cols = new Set(info.map((c) => String(c.name || '').toLowerCase()));
    if (!cols.size) return; // Table not present in mock DB
    const additive = [
      ['category_slug', "TEXT DEFAULT 'general-notes'"],
      ['category_title_en', "TEXT DEFAULT 'General Study Notes'"],
      ['category_title_or', "TEXT DEFAULT 'ସାଧାରଣ ଅଧ୍ୟୟନ ନୋଟ୍'"],
      ['subcategory_slug', "TEXT DEFAULT ''"],
      ['subcategory_title_en', "TEXT DEFAULT ''"],
      ['subcategory_title_or', "TEXT DEFAULT ''"],
      ['attached_files_json', "TEXT DEFAULT '[]'"],
      ['attached_photos_json', "TEXT DEFAULT '[]'"],
      ['reading_minutes', 'INTEGER DEFAULT 3'],
      ['mcqs_json', "TEXT DEFAULT '[]'"],
      ['flashcards_json', "TEXT DEFAULT '[]'"],
      ['helpful_yes', 'INTEGER DEFAULT 0'],
      ['helpful_no', 'INTEGER DEFAULT 0'],
      ['view_count', 'INTEGER DEFAULT 0']
    ];
    for (const [col, def] of additive) {
      if (!cols.has(col)) {
        await db.prepare(`ALTER TABLE informative_guides ADD COLUMN ${col} ${def}`).run().catch(() => {});
        cols.add(col);
      }
    }
    await db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_ig_v535_cat_sub ON informative_guides (category_slug, subcategory_slug, status, deleted_at)'
    ).run().catch(() => {});
    await db.prepare(`CREATE TABLE IF NOT EXISTS study_topic_requests (
      id TEXT PRIMARY KEY,
      category_slug TEXT DEFAULT '',
      note_slug TEXT DEFAULT '',
      topic_text TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`).run().catch(() => {});
  })();
  _hierarchySchemaDone = { db, promise };
  return promise;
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

function esc(raw) {
  return String(raw == null ? '' : raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript)\s*:/i.test(s)) return '';
  if (s.startsWith('/')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
  } catch {}
  return '';
}

export function classifyAttachmentFormat(fileObj) {
  const url = String(fileObj?.url || '').toLowerCase();
  const explicit = String(fileObj?.format || fileObj?.type || '').toLowerCase();
  if (url.startsWith('/go/cloud/') || explicit === 'cloud' || explicit === 'folder') {
    return { key: 'cloud', badge: 'Cloud Folder', filterKey: 'pdf' };
  }
  if (explicit === 'ppt' || explicit === 'pptx' || /\.(?:pptx?|odp)(?:[?#]|$)/.test(url)) {
    return { key: 'ppt', badge: 'PPT', filterKey: 'ppt' };
  }
  if (explicit === 'doc' || explicit === 'docx' || /\.(?:docx?|rtf)(?:[?#]|$)/.test(url)) {
    return { key: 'doc', badge: 'DOC', filterKey: 'doc' };
  }
  if (explicit === 'xls' || explicit === 'xlsx' || explicit === 'csv' || explicit === 'excel' || /\.(?:xlsx?|csv)(?:[?#]|$)/.test(url)) {
    return { key: 'excel', badge: 'Excel', filterKey: 'excel' };
  }
  if (explicit === 'photo' || explicit === 'image' || /\.(?:webp|png|jpe?g)(?:[?#]|$)/.test(url)) {
    return { key: 'photo', badge: 'Photo', filterKey: 'photo' };
  }
  return { key: 'pdf', badge: 'PDF', filterKey: 'pdf' };
}

function extractR2KeyFromUrl(url) {
  const s = String(url || '').trim();
  if (s.startsWith('/files/')) return s.slice('/files/'.length).split('?')[0];
  return '';
}

function normalizeAttachments(note) {
  const rawArr = parseJson(note?.attached_files_json, []);
  const out = [];
  const seen = new Set();
  if (Array.isArray(rawArr)) {
    for (const item of rawArr) {
      if (!item || typeof item !== 'object') continue;
      const u = safeHref(item.url || item.href || '');
      if (!u || seen.has(u)) continue;
      seen.add(u);
      const fmt = classifyAttachmentFormat({ url: u, format: item.format || item.type });
      out.push({
        title_en: String(item.title_en || item.title || item.label || u.split('/').pop() || 'Study Attachment').trim().slice(0, 180),
        title_or: String(item.title_or || '').trim().slice(0, 200),
        url: u,
        format: fmt.key,
        badge: fmt.badge,
        filterKey: fmt.filterKey,
        size_label: String(item.size_label || item.size || '').trim().slice(0, 40),
        r2_key: extractR2KeyFromUrl(u)
      });
    }
  }
  const legacyPdf = safeHref(note?.pdf_url || '');
  if (legacyPdf && !seen.has(legacyPdf)) {
    const fmt = classifyAttachmentFormat({ url: legacyPdf });
    out.unshift({
      title_en: `${String(note?.title_en || 'Study Document').slice(0, 120)} (${fmt.badge})`,
      title_or: String(note?.title_or || '').slice(0, 140),
      url: legacyPdf,
      format: fmt.key,
      badge: fmt.badge,
      filterKey: fmt.filterKey,
      size_label: String(note?.file_size_label || '').trim(),
      r2_key: extractR2KeyFromUrl(legacyPdf)
    });
  }
  return out;
}

function normalizePhotos(note) {
  const rawArr = parseJson(note?.attached_photos_json, []);
  const out = [];
  const seen = new Set();
  if (Array.isArray(rawArr)) {
    for (const p of rawArr) {
      if (!p || typeof p !== 'object') continue;
      const u = safeHref(p.url || p.src || '');
      if (!u || seen.has(u)) continue;
      seen.add(u);
      out.push({
        url: u,
        caption_en: String(p.caption_en || p.caption || p.alt || 'Study Diagram').trim().slice(0, 220),
        caption_or: String(p.caption_or || '').trim().slice(0, 240)
      });
    }
  }
  return out;
}

/**
 * Sanitizes article text/Markdown into strictly CSP-safe HTML (no <script>, <iframe>, on*, style=)
 * and extracts <h2>/<h3> Table of Contents anchors.
 */
function renderSafeArticleBody(rawText) {
  const src = String(rawText || '').trim();
  if (!src) return { html: '<p class="sn-empty-prose">Detailed bilingual notes are being curated by the CSOdisha Editorial Desk.</p>', toc: [] };

  // Strip any raw HTML tags (script, iframe, style, event attrs) cleanly first, preserving semantic headings, lists, and tables
  const stripped = src
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (_, inner) => {
      const cells = [];
      const cellRe = /<t([hd])\b[^>]*>([\s\S]*?)<\/t[hd]>/gi;
      let m;
      while ((m = cellRe.exec(inner)) !== null) {
        cells.push(m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
      }
      if (!cells.length) return '\n';
      return `\n| ${cells.join(' | ')} |\n`;
    })
    .replace(/<\/?(?:h2|h3)\b[^>]*>/gi, (m) => {
      if (/^<h2/i.test(m)) return '\n## ';
      if (/^<h3/i.test(m)) return '\n### ';
      return '\n';
    })
    .replace(/<\/?li\b[^>]*>/gi, (m) => (/^<li/i.test(m) ? '\n- ' : '\n'))
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?p\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  const lines = stripped.split(/\r?\n/);
  const htmlParts = [];
  const toc = [];
  let inList = false;
  let tableRows = [];
  let tocIdx = 0;

  const closeList = () => {
    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }
  };

  const flushTable = () => {
    if (!tableRows.length) return;
    const cleanRows = tableRows.filter((cells) => !cells.every((c) => /^[-:]+$/.test(c)));
    if (cleanRows.length) {
      const [headRow, ...bodyRows] = cleanRows;
      const thead = `<thead><tr>${headRow.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>`;
      const tbody = bodyRows.length
        ? `<tbody>${bodyRows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`
        : '';
      htmlParts.push(`<div class="sn-table-wrap"><table class="sn-table">${thead}${tbody}</table></div>`);
    }
    tableRows = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      flushTable();
      continue;
    }
    if (/^\|.+\|$/.test(line)) {
      closeList();
      const cells = line.slice(1, -1).split('|').map((c) => c.trim());
      if (cells.length >= 2) {
        tableRows.push(cells);
        continue;
      }
    } else {
      flushTable();
    }
    const h2m = line.match(/^##\s+(.+)$/);
    const h3m = line.match(/^###\s+(.+)$/);
    if (h2m || h3m) {
      closeList();
      const level = h2m ? 2 : 3;
      const text = (h2m ? h2m[1] : h3m[1]).trim();
      tocIdx += 1;
      const id = `sec-${tocIdx}-${slugifyHierarchy(text, 'section').slice(0, 40)}`;
      toc.push({ id, level, text });
      htmlParts.push(`<h${level} id="${esc(id)}" class="sn-h${level}"><span>${esc(text)}</span><button type="button" class="sn-anchor-btn" data-sn-copy-anchor="${esc(id)}" aria-label="Copy link to ${esc(text)}">#</button></h${level}>`);
      continue;
    }
    const lim = line.match(/^[-*•]\s+(.+)$/) || line.match(/^\d+\.\s+(.+)$/);
    if (lim) {
      if (!inList) {
        htmlParts.push('<ul class="sn-prose-list">');
        inList = true;
      }
      htmlParts.push(`<li>${esc(lim[1].trim())}</li>`);
      continue;
    }
    closeList();
    htmlParts.push(`<p>${esc(line)}</p>`);
  }
  closeList();
  flushTable();

  return { html: htmlParts.join('\n'), toc };
}

function estimateReadingMinutes(note) {
  const stored = Number(note?.reading_minutes || 0);
  if (stored > 0 && stored <= 120) return stored;
  const words = `${note?.body_en || ''} ${note?.summary_en || ''}`.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.min(45, Math.ceil(words / 180)));
}

/**
 * Loads all 8 canonical Study Library categories + any custom D1 category_slug / subcategory_slug
 * with live note, file, and photo counts.
 */
export async function getStudyCategoriesCatalog(db) {
  const catMap = new Map();
  for (const c of STUDY_CATEGORIES_V535) {
    catMap.set(c.slug, {
      slug: c.slug,
      icon: c.icon,
      title_en: c.title_en,
      title_or: c.title_or,
      desc_en: c.desc_en,
      desc_or: c.desc_or,
      isCanonical: true,
      notesCount: 0,
      filesCount: 0,
      photosCount: 0,
      subcategories: new Map(
        c.subcategories.map((s) => [s.slug, { ...s, isCanonical: true, notesCount: 0, filesCount: 0, photosCount: 0 }])
      )
    });
  }

  if (db) {
    await ensureStudyHierarchySchema(db);
    const guides = await safeAll(
      db,
      `SELECT slug, category_slug, category_title_en, category_title_or,
              subcategory_slug, subcategory_title_en, subcategory_title_or,
              pdf_url, attached_files_json, attached_photos_json, updated_at
       FROM informative_guides
       WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')
       LIMIT 1000`
    );

    for (const g of guides) {
      const catSlug = slugifyHierarchy(g.category_slug || '', '');
      if (!catSlug || catSlug === 'general-notes' || RESERVED_STUDY_SLUGS.includes(catSlug)) continue;
      if (!catMap.has(catSlug)) {
        catMap.set(catSlug, {
          slug: catSlug,
          icon: '📚',
          title_en: String(g.category_title_en || humanizeSlug(catSlug)).trim(),
          title_or: String(g.category_title_or || '').trim(),
          desc_en: `Verified bilingual study notes, multi-format downloads, and practice material for ${String(g.category_title_en || humanizeSlug(catSlug)).trim()}.`,
          desc_or: String(g.category_title_or || '').trim(),
          isCanonical: false,
          notesCount: 0,
          filesCount: 0,
          photosCount: 0,
          subcategories: new Map()
        });
      }
      const cat = catMap.get(catSlug);
      const files = normalizeAttachments(g);
      const photos = normalizePhotos(g);
      cat.notesCount += 1;
      cat.filesCount += files.length;
      cat.photosCount += photos.length;

      const subSlug = slugifyHierarchy(g.subcategory_slug || '', '');
      if (subSlug) {
        if (!cat.subcategories.has(subSlug)) {
          cat.subcategories.set(subSlug, {
            slug: subSlug,
            title_en: String(g.subcategory_title_en || humanizeSlug(subSlug)).trim(),
            title_or: String(g.subcategory_title_or || '').trim(),
            isCanonical: false,
            notesCount: 0,
            filesCount: 0,
            photosCount: 0
          });
        }
        const sub = cat.subcategories.get(subSlug);
        sub.notesCount += 1;
        sub.filesCount += files.length;
        sub.photosCount += photos.length;
      }
    }
  }

  return Array.from(catMap.values()).map((c) => {
    const subs = Array.from(c.subcategories.values());
    return {
      slug: c.slug,
      href: `/study-library/${c.slug}/`,
      icon: c.icon,
      title_en: c.title_en,
      title_or: c.title_or,
      desc_en: c.desc_en,
      desc_or: c.desc_or,
      isCanonical: c.isCanonical,
      subcategoriesCount: subs.length,
      notesCount: c.notesCount,
      filesCount: c.filesCount,
      photosCount: c.photosCount,
      subcategories: subs.map((s) => ({
        ...s,
        href: `/study-library/${c.slug}/${s.slug}/`
      }))
    };
  });
}

export async function handlePublicStudyCategoriesApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_JSON_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), { status: 405, headers: PUBLIC_JSON_HEADERS });
  }
  const categories = await getStudyCategoriesCatalog(env?.DB);
  return new Response(
    JSON.stringify({ ok: true, total: categories.length, categories, syncedAt: new Date().toISOString() }),
    { status: 200, headers: PUBLIC_JSON_HEADERS }
  );
}

function buildSsrDocument({ title, description, canonicalUrl, jsonLdObjects = [], bodyHtml, status = 200 }) {
  const ldTags = jsonLdObjects
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/<\/script/gi, '<\\/script')}</script>`)
    .join('\n  ');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)} | Common Sense Odisha</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)} | Common Sense Odisha">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <link rel="icon" href="/assets/img/favicon-32x32.png?v=20261126v330" type="image/png" sizes="32x32">
  ${CSO_SHELL_HEAD_LINKS}
  <link rel="stylesheet" href="/assets/css/public-study-notes-v535.css?v=${V535}">
  <script src="/assets/js/public-study-notes-v535.js?v=${V535}" defer></script>
  ${ldTags}
</head>
<body class="cso-portal-page" data-cso-portal="study-library" data-sn-lang="en">
${CSO_SHELL_HEADER}
<main id="main-content" class="sn-main">
${bodyHtml}
</main>
${CSO_SHELL_FOOTER}
</body>
</html>`;
  return new Response(html, {
    status,
    headers: status === 200 ? PUBLIC_HTML_HEADERS : { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

function renderBreadcrumbHtml(crumbs) {
  const items = crumbs.map((c, idx) => {
    const isLast = idx === crumbs.length - 1;
    if (isLast || !c.href) {
      return `<li class="sn-bc-item" aria-current="page"><span>${esc(c.label)}</span></li>`;
    }
    return `<li class="sn-bc-item"><a href="${esc(c.href)}">${esc(c.label)}</a></li>`;
  }).join('');
  return `<nav class="sn-breadcrumb" aria-label="Breadcrumb"><ol class="sn-bc-list">${items}</ol></nav>`;
}

function buildBreadcrumbJsonLd(crumbs, origin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: c.label,
      item: c.href ? `${origin}${c.href}` : undefined
    }))
  };
}

function renderAttachmentCardHtml(att, liteKeysSet, pagePath) {
  const hasLite = Boolean(att.r2_key && liteKeysSet.has(att.r2_key));
  const liteBtn = hasLite
    ? `<button type="button" class="sn-btn sn-btn--lite" data-sn-lite-key="${esc(att.r2_key)}" data-sn-lite-title="${esc(att.title_en)}" data-sn-lite-format="${esc(att.format)}">📖 Lite Reader</button>`
    : '';
  const cloudSlug = att.url.startsWith('/go/cloud/') ? att.url.slice('/go/cloud/'.length).replace(/\/+$/, '') : '';
  return `<article class="sn-att-card" data-sn-format="${esc(att.filterKey)}" data-sn-search="${esc((att.title_en + ' ' + att.title_or + ' ' + att.badge).toLowerCase())}">
    <div class="sn-att-top">
      <span class="sn-fmt-badge sn-fmt-badge--${esc(att.format)}">${esc(att.badge)}</span>
      ${att.size_label ? `<span class="sn-meta-pill">${esc(att.size_label)}</span>` : ''}
    </div>
    <h3 class="sn-att-title">
      <span class="sn-lang-en">${esc(att.title_en)}</span>
      ${att.title_or ? `<span class="sn-lang-or">${esc(att.title_or)}</span>` : ''}
    </h3>
    <div class="sn-att-actions">
      <a class="sn-btn sn-btn--primary" href="${esc(att.url)}" target="_blank" rel="noopener noreferrer">Open / Download ↗</a>
      ${liteBtn}
      <button type="button" class="sn-btn sn-btn--ghost" data-sn-report-url="${esc(att.url)}" data-sn-report-slug="${esc(cloudSlug)}" data-sn-report-page="${esc(pagePath)}">⚑ Report Broken Link</button>
    </div>
  </article>`;
}

function renderPhotoGalleryHtml(photos, idxOffset = 0) {
  if (!photos.length) return '';
  const cards = photos.map((p, i) => `
    <figure class="sn-photo-card" data-sn-format="photo" data-sn-search="${esc((p.caption_en + ' ' + p.caption_or).toLowerCase())}">
      <button type="button" class="sn-photo-trigger" data-sn-lightbox-idx="${idxOffset + i}" data-sn-src="${esc(p.url)}" data-sn-cap-en="${esc(p.caption_en)}" data-sn-cap-or="${esc(p.caption_or)}">
        <img src="${esc(p.url)}" alt="${esc(p.caption_en)}" loading="lazy" decoding="async" class="sn-photo-img">
      </button>
      <figcaption class="sn-photo-cap">
        <span class="sn-lang-en">${esc(p.caption_en)}</span>
        ${p.caption_or ? `<span class="sn-lang-or">${esc(p.caption_or)}</span>` : ''}
      </figcaption>
    </figure>`).join('');
  return `<div class="sn-photo-grid">${cards}</div>`;
}

function renderDisclaimerHtml() {
  return `<aside class="sn-disclaimer" aria-label="Editorial disclaimer">
    <strong>Independent Educational Resource:</strong> Common Sense Odisha (csodisha.com) is an independent public-interest educational platform and is not affiliated with OPSC, OSSC, OSSSC, BSE, CHSE, or any Government body. Always verify official notifications on respective <code>.gov.in</code> portals.
  </aside>`;
}

async function loadLiteKeySet(db, keys) {
  const cleanKeys = [...new Set(keys.filter(Boolean))].slice(0, 100);
  if (!db || !cleanKeys.length) return new Set();
  const rows = await safeAll(db, 'SELECT asset_key FROM media_extracted_text WHERE byte_length > 0 LIMIT 500');
  return new Set(rows.map((r) => String(r.asset_key || '').trim()).filter(Boolean));
}

function renderCollectionView({ origin, pagePath, canonicalUrl, breadcrumbs, headingEn, headingOr, descEn, descOr, subcatsHtml, siblingStripHtml, notes, attachments, photos, liteKeysSet, cloudLinks = [] }) {
  const allAttachments = [...attachments];
  for (const cl of cloudLinks) {
    allAttachments.push({
      title_en: cl.title_en || cl.slug,
      title_or: cl.title_or || '',
      url: `/go/cloud/${encodeURIComponent(cl.slug)}`,
      format: 'cloud',
      badge: 'Cloud Folder',
      filterKey: 'pdf',
      size_label: cl.size_label || cl.items_count_label || '',
      r2_key: ''
    });
  }

  const notesHtml = notes.length
    ? `<div class="sn-notes-grid">${notes.map((n) => {
        const href = normalizeNotePath(n);
        const mins = estimateReadingMinutes(n);
        const fCount = normalizeAttachments(n).length;
        const pCount = normalizePhotos(n).length;
        return `<article class="sn-note-card" data-sn-format="notes" data-sn-search="${esc((n.title_en + ' ' + (n.title_or || '') + ' ' + (n.summary_en || '')).toLowerCase())}">
          <div class="sn-note-meta">
            <span class="sn-fmt-badge sn-fmt-badge--notes">Written Note</span>
            <span class="sn-meta-pill">⏱ ${mins} min read</span>
            ${fCount ? `<span class="sn-meta-pill">📎 ${fCount} file${fCount > 1 ? 's' : ''}</span>` : ''}
            ${pCount ? `<span class="sn-meta-pill">🖼️ ${pCount} photo${pCount > 1 ? 's' : ''}</span>` : ''}
          </div>
          <h3 class="sn-note-title"><a href="${esc(href)}"><span class="sn-lang-en">${esc(n.title_en)}</span>${n.title_or ? `<span class="sn-lang-or">${esc(n.title_or)}</span>` : ''}</a></h3>
          ${n.summary_en ? `<p class="sn-note-sum"><span class="sn-lang-en">${esc(n.summary_en)}</span>${n.summary_or ? `<span class="sn-lang-or">${esc(n.summary_or)}</span>` : ''}</p>` : ''}
          <div class="sn-note-foot"><a class="sn-btn sn-btn--primary" href="${esc(href)}">Read Note →</a></div>
        </article>`;
      }).join('')}</div>`
    : `<div class="sn-empty-box"><p>No published written notes in this section yet. Explore sub-categories above or check back soon as CSOdisha publishes verified 2026–27 notes.</p><p><a class="sn-btn sn-btn--primary" href="/study-library/">← Browse All Study Library Categories</a></p></div>`;

  const attachmentsHtml = allAttachments.length
    ? `<section class="sn-section" data-sn-section="files">
        <h2 class="sn-sec-title">Multi-Format Study Downloads &amp; Cloud Packs (${allAttachments.length})</h2>
        <div class="sn-att-grid">${allAttachments.map((a) => renderAttachmentCardHtml(a, liteKeysSet, pagePath)).join('')}</div>
      </section>`
    : '';

  const photosHtml = photos.length
    ? `<section class="sn-section" data-sn-section="photos">
        <h2 class="sn-sec-title">Study Photos, Maps &amp; Diagrams (${photos.length})</h2>
        ${renderPhotoGalleryHtml(photos, 0)}
      </section>`
    : '';

  const bodyHtml = `
    <div class="sn-shell" data-sn-view="collection">
      ${renderBreadcrumbHtml(breadcrumbs)}
      <header class="sn-hero">
        <div class="sn-hero-top">
          <div>
            <h1 class="sn-h1">
              <span class="sn-lang-en">${esc(headingEn)}</span>
              ${headingOr ? `<span class="sn-lang-or">${esc(headingOr)}</span>` : ''}
            </h1>
            <p class="sn-hero-desc">
              <span class="sn-lang-en">${esc(descEn)}</span>
              ${descOr ? `<span class="sn-lang-or">${esc(descOr)}</span>` : ''}
            </p>
          </div>
          <div class="sn-lang-toggle" role="group" aria-label="Language switch">
            <button type="button" class="sn-lang-btn is-active" data-sn-set-lang="en">English</button>
            <button type="button" class="sn-lang-btn" data-sn-set-lang="or">ଓଡ଼ିଆ</button>
          </div>
        </div>
        <div class="sn-kpi-row">
          <span class="sn-kpi-pill">📝 ${notes.length} Written Note${notes.length === 1 ? '' : 's'}</span>
          <span class="sn-kpi-pill">📎 ${allAttachments.length} Study File${allAttachments.length === 1 ? '' : 's'}</span>
          <span class="sn-kpi-pill">🖼️ ${photos.length} Photo${photos.length === 1 ? '' : 's'} &amp; Diagram${photos.length === 1 ? '' : 's'}</span>
        </div>
      </header>
      ${siblingStripHtml || ''}
      ${subcatsHtml || ''}
      <section class="sn-toolbar" aria-label="Filter study items">
        <div class="sn-filter-pills" role="tablist">
          <button type="button" class="sn-pill is-active" data-sn-filter="all">All</button>
          <button type="button" class="sn-pill" data-sn-filter="notes">Written Notes</button>
          <button type="button" class="sn-pill" data-sn-filter="pdf">PDFs</button>
          <button type="button" class="sn-pill" data-sn-filter="ppt">PPT Slides</button>
          <button type="button" class="sn-pill" data-sn-filter="doc">Word Docs</button>
          <button type="button" class="sn-pill" data-sn-filter="excel">Excel Sheets</button>
          <button type="button" class="sn-pill" data-sn-filter="photo">Photos &amp; Diagrams</button>
        </div>
        <label class="sn-search-wrap">
          <span class="sn-sr-only">Search study notes and files</span>
          <input type="search" class="sn-search-input" data-sn-search-input="1" placeholder="Search notes, PDFs, slides or topics…">
        </label>
      </section>
      <section class="sn-section" data-sn-section="notes">
        <h2 class="sn-sec-title">Written Study Notes (${notes.length})</h2>
        ${notesHtml}
      </section>
      ${attachmentsHtml}
      ${photosHtml}
      ${renderDisclaimerHtml()}
    </div>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: headingEn,
      description: descEn,
      url: canonicalUrl,
      dateModified: new Date().toISOString(),
      inLanguage: ['en', 'or'],
      isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: `${origin}/` }
    },
    buildBreadcrumbJsonLd(breadcrumbs, origin)
  ];

  return buildSsrDocument({
    title: headingEn,
    description: descEn,
    canonicalUrl,
    jsonLdObjects: jsonLd,
    bodyHtml,
    status: 200
  });
}

async function renderStandaloneNoteView(db, origin, note, catInfo, subInfo) {
  const canonicalPath = normalizeNotePath(note);
  const canonicalUrl = `${origin}${canonicalPath}`;
  const mins = estimateReadingMinutes(note);
  const attachments = normalizeAttachments(note);
  const photos = normalizePhotos(note);
  const liteKeysSet = await loadLiteKeySet(db, attachments.map((a) => a.r2_key));

  const bodyEn = renderSafeArticleBody(note.body_en || note.summary_en || '');
  const bodyOr = renderSafeArticleBody(note.body_or || note.summary_or || '');

  // Load Previous / Next Note in same subcategory (or same category if no subcategory)
  let siblings = [];
  if (db) {
    siblings = subInfo
      ? await safeAll(
          db,
          `SELECT slug, title_en, category_slug, subcategory_slug FROM informative_guides
           WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')
             AND category_slug = ? AND subcategory_slug = ?
           ORDER BY updated_at DESC, id DESC LIMIT 100`,
          [catInfo.slug, subInfo.slug]
        )
      : await safeAll(
          db,
          `SELECT slug, title_en, category_slug, subcategory_slug FROM informative_guides
           WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')
             AND category_slug = ?
           ORDER BY updated_at DESC, id DESC LIMIT 100`,
          [catInfo.slug]
        );
  }
  const curIdx = siblings.findIndex((s) => s.slug === note.slug);
  const prevNote = curIdx > 0 ? siblings[curIdx - 1] : null;
  const nextNote = curIdx >= 0 && curIdx < siblings.length - 1 ? siblings[curIdx + 1] : null;

  const crumbs = [
    { label: 'Home', href: '/' },
    { label: 'Study Library', href: '/study-library/' },
    { label: catInfo.title_en, href: `/study-library/${catInfo.slug}/` }
  ];
  if (subInfo) {
    crumbs.push({ label: subInfo.title_en, href: `/study-library/${catInfo.slug}/${subInfo.slug}/` });
  }
  crumbs.push({ label: note.title_en || note.slug, href: '' });

  const tocHtml = bodyEn.toc.length
    ? `<aside class="sn-toc" aria-label="Table of Contents">
        <div class="sn-toc-title">On This Page</div>
        <ol class="sn-toc-list">${bodyEn.toc.map((t) => `<li class="sn-toc-l${t.level}"><a href="#${esc(t.id)}" data-sn-toc-link="${esc(t.id)}">${esc(t.text)}</a></li>`).join('')}</ol>
      </aside>`
    : '';

  const attSection = attachments.length
    ? `<section class="sn-section">
        <h2 class="sn-sec-title">Multi-Format Study Attachments (${attachments.length})</h2>
        <div class="sn-att-grid">${attachments.map((a) => renderAttachmentCardHtml(a, liteKeysSet, canonicalPath)).join('')}</div>
      </section>`
    : '';

  const photoSection = photos.length
    ? `<section class="sn-section">
        <h2 class="sn-sec-title">Embedded Photos &amp; Diagrams (${photos.length})</h2>
        ${renderPhotoGalleryHtml(photos, 0)}
      </section>`
    : '';

  const prevNextHtml = (prevNote || nextNote)
    ? `<nav class="sn-prevnext" aria-label="Adjacent notes">
        ${prevNote ? `<a class="sn-pn-card" href="${esc(normalizeNotePath(prevNote))}"><span>← Previous Note</span><strong>${esc(prevNote.title_en)}</strong></a>` : '<span></span>'}
        ${nextNote ? `<a class="sn-pn-card sn-pn-card--next" href="${esc(normalizeNotePath(nextNote))}"><span>Next Note →</span><strong>${esc(nextNote.title_en)}</strong></a>` : ''}
      </nav>`
    : '';

  // v549: Interactive Self-Scoring Practice Quiz (with Retry Incorrect Only) & 3D-Flip Flashcards (Know It / Review Again)
  const mcqs = parseJson(note.mcqs_json, []);
  const mcqSection = Array.isArray(mcqs) && mcqs.length
    ? `<section class="sn-section sn-drills-section" data-sn-quiz-root="1" data-sn-note-slug="${esc(note.slug || '')}" aria-label="Practice MCQ Self-Test">
        <div class="sn-drill-head">
          <h2 class="sn-sec-title">🧠 Quick Exam Practice (${mcqs.length} Bilingual MCQs)</h2>
          <div class="sn-quiz-controls">
            <span class="sn-mcq-score" data-sn-quiz-score="1">Score: 0 / ${mcqs.length}</span>
            <button type="button" class="sn-btn sn-btn--sm sn-is-hidden" data-sn-retry-wrong="1">↺ Retry Incorrect Only</button>
            <button type="button" class="sn-btn sn-btn--sm sn-is-hidden" data-sn-quiz-reset="1">↻ Restart Quiz</button>
          </div>
        </div>
        <div class="sn-quiz-summary sn-is-hidden" data-sn-quiz-summary="1" role="status" aria-live="polite"></div>
        <div class="sn-mcq-list">${mcqs.slice(0, 12).map((q, qi) => {
          const optsEn = Array.isArray(q.options_en) ? q.options_en : (Array.isArray(q.options) ? q.options : []);
          const optsOr = Array.isArray(q.options_or) ? q.options_or : [];
          const ansIdx = Number(q.answer_index ?? q.answer ?? 0);
          return `<article class="sn-mcq-card" data-sn-mcq-card="${qi}" data-sn-answer="${ansIdx}">
            <div class="sn-mcq-q">
              <strong>Q${qi + 1}.</strong>
              <span class="sn-lang-en">${esc(q.q_en || q.question || '')}</span>
              ${q.q_or ? `<span class="sn-lang-or">${esc(q.q_or)}</span>` : ''}
            </div>
            <div class="sn-mcq-opts">${optsEn.slice(0, 4).map((opt, oi) => `
              <button type="button" class="sn-mcq-opt" data-sn-mcq-opt="${oi}">
                <span class="sn-mcq-letter">${String.fromCharCode(65 + oi)}</span>
                <span class="sn-lang-en">${esc(opt)}</span>
                ${optsOr[oi] ? `<span class="sn-lang-or">${esc(optsOr[oi])}</span>` : ''}
              </button>`).join('')}</div>
            <div class="sn-mcq-exp sn-is-hidden" data-sn-mcq-exp="1">
              <span class="sn-lang-en">${esc(q.explanation_en || q.explanation || 'Correct answer verified.')}</span>
              ${q.explanation_or ? `<span class="sn-lang-or">${esc(q.explanation_or)}</span>` : ''}
            </div>
          </article>`;
        }).join('')}</div>
      </section>`
    : '';

  const flashcards = parseJson(note.flashcards_json, []);
  const flashSection = Array.isArray(flashcards) && flashcards.length
    ? `<section class="sn-section sn-drills-section" data-sn-flash-root="1" data-sn-note-slug="${esc(note.slug || '')}" aria-label="Key-Fact Revision Flip Cards">
        <div class="sn-drill-head">
          <h2 class="sn-sec-title">⚡ Rapid Revision Flip Cards (${flashcards.length})</h2>
          <div class="sn-flash-bar">
            <span class="sn-mcq-score" data-sn-flash-progress="1">Mastered 0 / ${flashcards.length}</span>
            <button type="button" class="sn-btn sn-btn--sm" data-sn-flash-filter="review">Review Again Only</button>
            <button type="button" class="sn-btn sn-btn--sm" data-sn-flash-reset="1">↻ Reset Deck</button>
          </div>
        </div>
        <div class="sn-flash-grid">${flashcards.slice(0, 16).map((fc, fi) => `
          <div class="sn-flash-item" data-sn-flash-item="${fi}">
            <button type="button" class="sn-flash-card" data-sn-flip-card="${fi}" aria-pressed="false">
              <span class="sn-flash-side sn-flash-front">
                <span class="sn-meta-pill">Tap to flip · Card ${fi + 1}</span>
                <strong class="sn-lang-en">${esc(fc.front_en || fc.front || fc.q || '')}</strong>
                ${fc.front_or ? `<strong class="sn-lang-or">${esc(fc.front_or)}</strong>` : ''}
              </span>
              <span class="sn-flash-side sn-flash-back">
                <span class="sn-meta-pill">Key Fact · Answer</span>
                <span class="sn-lang-en">${esc(fc.back_en || fc.back || fc.a || '')}</span>
                ${fc.back_or ? `<span class="sn-lang-or">${esc(fc.back_or)}</span>` : ''}
              </span>
            </button>
            <div class="sn-flash-actions">
              <button type="button" class="sn-btn sn-btn--sm sn-flash-mark-know" data-sn-flash-mark="known" data-sn-flash-idx="${fi}">✓ Know It</button>
              <button type="button" class="sn-btn sn-btn--sm sn-flash-mark-rev" data-sn-flash-mark="review" data-sn-flash-idx="${fi}">↺ Review Again</button>
            </div>
          </div>`).join('')}</div>
      </section>`
    : '';

  const feedbackHtml = `<section class="sn-feedback-bar" data-sn-feedback-root="1" data-sn-note-slug="${esc(note.slug || '')}" data-sn-cat-slug="${esc(catInfo.slug || '')}" aria-label="Reader helpfulness and topic suggestions">
    <div class="sn-fb-row">
      <span class="sn-fb-q">Was this note helpful?</span>
      <button type="button" class="sn-btn" data-sn-helpful="yes">👍 Yes (${Number(note.helpful_yes || 0)})</button>
      <button type="button" class="sn-btn" data-sn-helpful="no">👎 Needs Improvement (${Number(note.helpful_no || 0)})</button>
    </div>
    <form class="sn-fb-form" data-sn-topic-form="1">
      <label class="sn-sr-only" for="snTopicReqInput">Suggest next study topic</label>
      <input id="snTopicReqInput" type="text" class="sn-search-input" maxlength="200" placeholder="Suggest next Odisha exam topic or missing chapter…">
      <button type="submit" class="sn-btn sn-btn--primary">Suggest Next Topic</button>
    </form>
  </section>`;

  const offlineUrlsAttr = esc(JSON.stringify([
    canonicalPath,
    '/assets/css/cso-themes.css?v=20261130v502',
    '/assets/style.css?v=20261130v502',
    '/assets/css/portal-shell.css?v=20261130v502',
    '/assets/css/cso-v466.css?v=20261130v502',
    `/assets/css/public-study-notes-v535.css?v=${V535}`,
    `/assets/js/public-study-notes-v535.js?v=${V535}`,
    ...photos.map((p) => p.url).filter((u) => u.startsWith('/'))
  ]));

  const bodyHtml = `
    <div class="sn-shell" data-sn-view="note" data-sn-note-slug="${esc(note.slug || '')}">
      ${renderBreadcrumbHtml(crumbs)}
      <header class="sn-hero">
        <div class="sn-hero-top">
          <div>
            <div class="sn-note-meta">
              <span class="sn-fmt-badge sn-fmt-badge--notes">${esc(catInfo.title_en)}</span>
              ${subInfo ? `<span class="sn-meta-pill">${esc(subInfo.title_en)}</span>` : ''}
              <span class="sn-meta-pill">⏱ ${mins} min read</span>
              ${note.updated_at ? `<span class="sn-meta-pill">Updated ${esc(String(note.updated_at).slice(0, 10))}</span>` : ''}
            </div>
            <h1 class="sn-h1">
              <span class="sn-lang-en">${esc(note.title_en || note.slug)}</span>
              ${note.title_or ? `<span class="sn-lang-or">${esc(note.title_or)}</span>` : ''}
            </h1>
            ${note.summary_en ? `<p class="sn-hero-desc"><span class="sn-lang-en">${esc(note.summary_en)}</span>${note.summary_or ? `<span class="sn-lang-or">${esc(note.summary_or)}</span>` : ''}</p>` : ''}
          </div>
          <div class="sn-hero-actions">
            <div class="sn-lang-toggle" role="group" aria-label="Language switch">
              <button type="button" class="sn-lang-btn is-active" data-sn-set-lang="en">English</button>
              <button type="button" class="sn-lang-btn" data-sn-set-lang="or">ଓଡ଼ିଆ</button>
            </div>
            <div class="sn-tool-btns">
              <button type="button" class="sn-btn sn-btn--primary" data-sn-save-offline="1" data-sn-offline-urls="${offlineUrlsAttr}">📥 Save Note Offline</button>
              <button type="button" class="sn-btn" data-sn-print-note="1">🖨️ Print / Save PDF</button>
            </div>
          </div>
        </div>
      </header>
      <div class="sn-reader-bar" role="toolbar" aria-label="Student reader comfort controls">
        <div class="sn-reader-group">
          <span class="sn-meta-pill">Font</span>
          <button type="button" class="sn-btn sn-btn--sm" data-sn-font-step="-1" aria-label="Decrease font size">A-</button>
          <button type="button" class="sn-btn sn-btn--sm" data-sn-font-step="0" aria-label="Reset font size">A</button>
          <button type="button" class="sn-btn sn-btn--sm" data-sn-font-step="1" aria-label="Increase font size">A+</button>
        </div>
        <button type="button" class="sn-btn sn-btn--sm" data-sn-sepia-toggle="1" aria-pressed="false">📜 Sepia Paper</button>
        <div class="sn-reader-group">
          <button type="button" class="sn-btn sn-btn--sm" data-sn-tts="play">🔊 Listen (TTS)</button>
          <button type="button" class="sn-btn sn-btn--sm sn-is-hidden" data-sn-tts="pause">⏸ Pause</button>
          <button type="button" class="sn-btn sn-btn--sm sn-is-hidden" data-sn-tts="stop">⏹ Stop</button>
        </div>
      </div>
      <div class="sn-article-layout">
        <article class="sn-prose sn-font-md">
          <div class="sn-lang-en">${bodyEn.html}</div>
          <div class="sn-lang-or">${note.body_or || note.summary_or ? bodyOr.html : bodyEn.html}</div>
        </article>
        ${tocHtml}
      </div>
      ${photoSection}
      ${attSection}
      ${mcqSection}
      ${flashSection}
      ${feedbackHtml}
      ${prevNextHtml}
      ${renderDisclaimerHtml()}
    </div>`;

  // v549: Emit valid LearningResource + Quiz + BreadcrumbList (+ FAQPage) JSON-LD
  const jsonLd = buildStudyNoteJsonLdBlocks(
    { ...note, reading_minutes: mins, mcqs },
    crumbs,
    origin
  );
  if (!jsonLd.some((b) => b && b['@type'] === 'FAQPage') && bodyEn.toc.length) {
    const rawBody = String(note.body_en || '');
    const faqEntities = [];
    for (const h of bodyEn.toc) {
      if (!h.text.includes('?')) continue;
      const idxPos = rawBody.indexOf(h.text);
      if (idxPos >= 0) {
        const after = rawBody.slice(idxPos + h.text.length).split(/\n##/)[0].replace(/[#*`]/g, '').trim().slice(0, 320);
        if (after.length >= 12) {
          faqEntities.push({
            '@type': 'Question',
            name: h.text,
            acceptedAnswer: { '@type': 'Answer', text: after }
          });
        }
      }
      if (faqEntities.length >= 6) break;
    }
    if (faqEntities.length) {
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqEntities
      });
    }
  }

  return buildSsrDocument({
    title: note.title_en || note.slug,
    description: note.summary_en || `Verified study note in ${catInfo.title_en} on Common Sense Odisha.`,
    canonicalUrl,
    jsonLdObjects: jsonLd,
    bodyHtml,
    status: 200
  });
}

function renderNotFoundPage(origin, reqPath, message) {
  const crumbs = [
    { label: 'Home', href: '/' },
    { label: 'Study Library', href: '/study-library/' },
    { label: 'Not Found', href: '' }
  ];
  return buildSsrDocument({
    title: 'Study Page Not Found',
    description: message,
    canonicalUrl: `${origin}/study-library/`,
    jsonLdObjects: [buildBreadcrumbJsonLd(crumbs, origin)],
    status: 404,
    bodyHtml: `
      <div class="sn-shell">
        ${renderBreadcrumbHtml(crumbs)}
        <section class="sn-empty-box">
          <h1 class="sn-h1">Study Resource Not Found</h1>
          <p>${esc(message)}</p>
          <p><a class="sn-btn sn-btn--primary" href="/study-library/">← Return to Study Library</a></p>
        </section>
      </div>`
  });
}

/**
 * Main Worker Router for hierarchical /study-library/:category/[...] routes.
 * Returns a Response if matched/handled, or null if the path should fall through to legacy single-slug note handler.
 */
export async function handleStudyHierarchyRoute(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const pathname = url.pathname || '';
  if (!pathname.startsWith('/study-library/') || pathname.startsWith('/study-library/assets/')) return null;

  const trimmed = pathname.replace(/^\/study-library\//, '').replace(/\/+$/, '');
  if (!trimmed || trimmed === 'index.html' || /\.[a-z0-9]{2,5}$/i.test(trimmed)) return null;

  const rawParts = trimmed.split('/').filter(Boolean);
  if (!rawParts.length || rawParts.length > 3) return null;

  const parts = rawParts.map((p) => {
    try { return decodeURIComponent(p).toLowerCase().trim(); } catch { return p.toLowerCase().trim(); }
  });
  const [catSlug, seg2, seg3] = parts;

  // Preserve all existing reserved static sub-hubs (school, notes, gk, current-affairs, syllabus, pyqs, share, pyq)
  if (RESERVED_STUDY_SLUGS.includes(catSlug) || catSlug === 'pyq') return null;

  const origin = url.origin || SITE_ORIGIN;
  const db = env?.DB || null;
  if (db) await ensureStudyHierarchySchema(db);

  const catalog = await getStudyCategoriesCatalog(db);
  const catObj = catalog.find((c) => c.slug === catSlug) || null;

  // Case 1: /study-library/:category/ (1 segment)
  if (parts.length === 1) {
    if (!catObj) return null; // Not a category — fall through to legacy single-slug note reader
    if (!pathname.endsWith('/')) {
      return Response.redirect(`${origin}/study-library/${encodeURIComponent(catObj.slug)}/${url.search || ''}`, 301);
    }

    const notes = db ? await safeAll(
      db,
      `SELECT * FROM informative_guides
       WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '') AND category_slug = ?
       ORDER BY is_pinned DESC, updated_at DESC LIMIT 200`,
      [catObj.slug]
    ) : [];

    const cloudLinks = db ? await safeAll(
      db,
      `SELECT * FROM media_cloud_links
       WHERE is_enabled = 1 AND COALESCE(deleted_at, '') = '' AND access_gate = 'public'
         AND (LOWER(exam_track) LIKE ? OR LOWER(folder_slug) LIKE ?)
       ORDER BY is_pinned DESC, updated_at DESC LIMIT 40`,
      [`%${catObj.slug.replace(/-/g, ' ')}%`, `%${catObj.slug}%`]
    ) : [];

    const allAttachments = notes.flatMap(normalizeAttachments);
    const allPhotos = notes.flatMap(normalizePhotos);
    const liteKeysSet = await loadLiteKeySet(db, allAttachments.map((a) => a.r2_key));

    const subcatsHtml = catObj.subcategories.length
      ? `<section class="sn-section">
          <h2 class="sn-sec-title">Sub-Categories in ${esc(catObj.title_en)} (${catObj.subcategories.length})</h2>
          <div class="sn-subcat-grid">${catObj.subcategories.map((sc) => `
            <a class="sn-subcat-card" href="${esc(sc.href)}">
              <strong class="sn-lang-en">${esc(sc.title_en)}</strong>
              ${sc.title_or ? `<span class="sn-subcat-or sn-lang-or">${esc(sc.title_or)}</span>` : ''}
              <span class="sn-subcat-counts">${sc.notesCount} note${sc.notesCount === 1 ? '' : 's'} · ${sc.filesCount} file${sc.filesCount === 1 ? '' : 's'}</span>
            </a>`).join('')}</div>
        </section>`
      : '';

    const crumbs = [
      { label: 'Home', href: '/' },
      { label: 'Study Library', href: '/study-library/' },
      { label: catObj.title_en, href: '' }
    ];

    return renderCollectionView({
      origin,
      pagePath: `/study-library/${catObj.slug}/`,
      canonicalUrl: `${origin}/study-library/${encodeURIComponent(catObj.slug)}/`,
      breadcrumbs: crumbs,
      headingEn: `${catObj.icon} ${catObj.title_en}`,
      headingOr: catObj.title_or ? `${catObj.icon} ${catObj.title_or}` : '',
      descEn: catObj.desc_en,
      descOr: catObj.desc_or,
      subcatsHtml,
      siblingStripHtml: '',
      notes,
      attachments: allAttachments,
      photos: allPhotos,
      liteKeysSet,
      cloudLinks
    });
  }

  // Enforce 301 trailing slash on all 2-segment & 3-segment paths
  if (!pathname.endsWith('/')) {
    const canon = parts.map((p) => encodeURIComponent(p)).join('/');
    return Response.redirect(`${origin}/study-library/${canon}/${url.search || ''}`, 301);
  }

  // Case 2: /study-library/:category/:segment/ (Smart Disambiguation: Sub-Category vs Direct Note)
  if (parts.length === 2) {
    if (catObj) {
      const subObj = catObj.subcategories.find((s) => s.slug === seg2) || null;
      if (subObj) {
        const notes = db ? await safeAll(
          db,
          `SELECT * FROM informative_guides
           WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')
             AND category_slug = ? AND subcategory_slug = ?
           ORDER BY is_pinned DESC, updated_at DESC LIMIT 200`,
          [catObj.slug, subObj.slug]
        ) : [];

        const allAttachments = notes.flatMap(normalizeAttachments);
        const allPhotos = notes.flatMap(normalizePhotos);
        const liteKeysSet = await loadLiteKeySet(db, allAttachments.map((a) => a.r2_key));

        const siblingStripHtml = `<nav class="sn-sibling-strip" aria-label="Sibling sub-categories">
          ${catObj.subcategories.map((sc) => `<a class="sn-sib-pill${sc.slug === subObj.slug ? ' is-active' : ''}" href="${esc(sc.href)}">${esc(sc.title_en)} (${sc.notesCount})</a>`).join('')}
        </nav>`;

        const crumbs = [
          { label: 'Home', href: '/' },
          { label: 'Study Library', href: '/study-library/' },
          { label: catObj.title_en, href: `/study-library/${catObj.slug}/` },
          { label: subObj.title_en, href: '' }
        ];

        return renderCollectionView({
          origin,
          pagePath: `/study-library/${catObj.slug}/${subObj.slug}/`,
          canonicalUrl: `${origin}/study-library/${encodeURIComponent(catObj.slug)}/${encodeURIComponent(subObj.slug)}/`,
          breadcrumbs: crumbs,
          headingEn: subObj.title_en,
          headingOr: subObj.title_or,
          descEn: `Dedicated bilingual study notes, PDFs, slides, spreadsheets, and diagrams for ${subObj.title_en} under ${catObj.title_en}.`,
          descOr: subObj.title_or ? `${subObj.title_or} — ${catObj.title_or || catObj.title_en}` : '',
          subcatsHtml: '',
          siblingStripHtml,
          notes,
          attachments: allAttachments,
          photos: allPhotos,
          liteKeysSet
        });
      }
    }

    // Not a sub-category -> check informative_guides by slug = seg2
    const note = db ? await safeFirst(
      db,
      `SELECT * FROM informative_guides
       WHERE slug = ? AND status = 'published' AND (deleted_at IS NULL OR deleted_at = '')
       LIMIT 1`,
      [seg2]
    ) : null;

    if (note) {
      const storedCat = slugifyHierarchy(note.category_slug || catSlug, catSlug);
      const storedSub = slugifyHierarchy(note.subcategory_slug || '', '');
      if (storedSub) {
        return Response.redirect(`${origin}/study-library/${encodeURIComponent(storedCat)}/${encodeURIComponent(storedSub)}/${encodeURIComponent(note.slug)}/`, 301);
      }
      if (storedCat !== catSlug) {
        return Response.redirect(`${origin}/study-library/${encodeURIComponent(storedCat)}/${encodeURIComponent(note.slug)}/`, 301);
      }
      const resolvedCat = catObj || { slug: storedCat, title_en: note.category_title_en || humanizeSlug(storedCat), title_or: note.category_title_or || '' };
      return renderStandaloneNoteView(db, origin, note, resolvedCat, null);
    }

    return renderNotFoundPage(origin, pathname, `No study sub-category or published note was found at /study-library/${catSlug}/${seg2}/.`);
  }

  // Case 3: /study-library/:category/:subcategory/:slug/ (Standalone Written Note Page)
  if (parts.length === 3) {
    const note = db ? await safeFirst(
      db,
      `SELECT * FROM informative_guides
       WHERE slug = ? AND status = 'published' AND (deleted_at IS NULL OR deleted_at = '')
       LIMIT 1`,
      [seg3]
    ) : null;

    if (!note) {
      return renderNotFoundPage(origin, pathname, `No published study note found for "${seg3}".`);
    }

    const storedCat = slugifyHierarchy(note.category_slug || '', '');
    const storedSub = slugifyHierarchy(note.subcategory_slug || '', '');
    if (storedCat && storedCat !== 'general-notes') {
      if (storedSub && (storedCat !== catSlug || storedSub !== seg2)) {
        return Response.redirect(`${origin}/study-library/${encodeURIComponent(storedCat)}/${encodeURIComponent(storedSub)}/${encodeURIComponent(note.slug)}/`, 301);
      }
      if (!storedSub) {
        return Response.redirect(`${origin}/study-library/${encodeURIComponent(storedCat)}/${encodeURIComponent(note.slug)}/`, 301);
      }
    }

    const resolvedCat = catObj || { slug: storedCat || catSlug, title_en: note.category_title_en || humanizeSlug(storedCat || catSlug), title_or: note.category_title_or || '' };
    const resolvedSub = (catObj && catObj.subcategories.find((s) => s.slug === seg2)) || {
      slug: storedSub || seg2,
      title_en: note.subcategory_title_en || humanizeSlug(storedSub || seg2),
      title_or: note.subcategory_title_or || ''
    };
    return renderStandaloneNoteView(db, origin, note, resolvedCat, resolvedSub);
  }

  return null;
}

/**
 * Emits all canonical & custom Study Library Category, Sub-Category, and Published Note URLs for /sitemap.xml.
 */
export async function getStudyHierarchySitemapEntries(db, origin = SITE_ORIGIN, nowIso = new Date().toISOString()) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const entries = [];
  const catalog = await getStudyCategoriesCatalog(db);

  for (const cat of catalog) {
    entries.push({ loc: `${cleanOrigin}/study-library/${encodeURIComponent(cat.slug)}/`, lastmod: nowIso, changefreq: 'daily', priority: '0.88' });
    for (const sub of cat.subcategories) {
      entries.push({ loc: `${cleanOrigin}/study-library/${encodeURIComponent(cat.slug)}/${encodeURIComponent(sub.slug)}/`, lastmod: nowIso, changefreq: 'weekly', priority: '0.84' });
    }
  }

  if (db) {
    await ensureStudyHierarchySchema(db);
    const notes = await safeAll(
      db,
      `SELECT slug, category_slug, subcategory_slug, updated_at, created_at
       FROM informative_guides
       WHERE status = 'published' AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY updated_at DESC LIMIT 2000`
    );
    for (const n of notes) {
      if (!n || !n.slug) continue;
      const cat = slugifyHierarchy(n.category_slug || '', '');
      if (!cat || cat === 'general-notes' || RESERVED_STUDY_SLUGS.includes(cat)) continue;
      const loc = `${cleanOrigin}${normalizeNotePath(n)}`;
      entries.push({ loc, lastmod: n.updated_at || n.created_at || nowIso, changefreq: 'weekly', priority: '0.82' });
    }
  }

  return entries;
}

// ============================================================================
// PUBLIC FEEDBACK, VIEW & TOPIC REQUEST API: POST /api/public/study-feedback
// ============================================================================
const FEEDBACK_IP_RATE = new Map();

export async function handlePublicStudyFeedbackApi(request, env) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store, max-age=0' };
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return reply({ ok: false, error: 'Method not allowed' }, 405);
  if (!env || !env.DB) return reply({ ok: false, error: 'Database unavailable' }, 500);

  const ip = String(request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown').split(',')[0].trim().slice(0, 64);
  const nowMs = Date.now();
  const bucket = FEEDBACK_IP_RATE.get(ip) || { count: 0, resetAt: nowMs + 600000 };
  if (nowMs > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = nowMs + 600000;
  }
  if (bucket.count >= 25) {
    return reply({ ok: false, error: 'Rate limit reached. Please try again shortly.' }, 429);
  }
  bucket.count += 1;
  FEEDBACK_IP_RATE.set(ip, bucket);

  let body;
  try { body = await request.json(); } catch { return reply({ ok: false, error: 'Invalid JSON payload' }, 400); }

  const action = String(body.action || '').trim().toLowerCase();
  const noteSlug = String(body.slug || body.note_slug || '').trim().slice(0, 120);
  const catSlug = slugifyHierarchy(body.category_slug || '', '');
  await ensureStudyHierarchySchema(env.DB);

  if (action === 'view') {
    if (!noteSlug) return reply({ ok: false, error: 'Missing slug' }, 400);
    await env.DB.prepare('UPDATE informative_guides SET view_count = COALESCE(view_count, 0) + 1 WHERE slug = ?')
      .bind(noteSlug).run().catch(() => {});
    return reply({ ok: true, action: 'view', slug: noteSlug });
  }

  if (action === 'helpful') {
    if (!noteSlug) return reply({ ok: false, error: 'Missing slug' }, 400);
    const vote = String(body.vote || '').trim().toLowerCase();
    if (vote !== 'yes' && vote !== 'no') return reply({ ok: false, error: 'vote must be yes or no' }, 400);
    const col = vote === 'yes' ? 'helpful_yes' : 'helpful_no';
    await env.DB.prepare(`UPDATE informative_guides SET ${col} = COALESCE(${col}, 0) + 1 WHERE slug = ?`)
      .bind(noteSlug).run().catch(() => {});
    const row = await safeFirst(env.DB, 'SELECT helpful_yes, helpful_no FROM informative_guides WHERE slug = ?', [noteSlug]);
    return reply({
      ok: true,
      action: 'helpful',
      vote,
      helpful_yes: Number(row?.helpful_yes || 0),
      helpful_no: Number(row?.helpful_no || 0)
    });
  }

  if (action === 'request_topic') {
    const rawTopic = String(body.topic_text || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (rawTopic.length < 3) return reply({ ok: false, error: 'Please enter a topic (at least 3 characters).' }, 400);
    const id = `str_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO study_topic_requests (id, category_slug, note_slug, topic_text, created_at) VALUES (?, ?, ?, ?, ?)'
    ).bind(id, catSlug, noteSlug, rawTopic, nowIso).run();
    return reply({ ok: true, action: 'request_topic', id, message: 'Thank you! Your topic request has been added to CSOdisha Editorial Studio.' });
  }

  return reply({ ok: false, error: `Unknown feedback action: ${action}` }, 400);
}

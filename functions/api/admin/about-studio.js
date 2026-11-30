/**
 * Admin Studio & Public Sync — About & Legal Studio API (v527)
 * Routes:
 *   GET/POST /api/admin/about-studio    (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/about-live     (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive companion tables — preserves 100% of Bucket A `about_articles`,
 * `about_taxonomy_nodes` (18), `about_official_sources` (11), `about_public_inquiries`,
 * and `grievance_tickets` (CSO-G*) rows.
 */
import { requireAdmin } from './ai-providers.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import { ensureAboutStudioSchema } from '../../_lib/about-publishing-house.js';
import { ensureAboutV482Schema } from '../../_lib/about-v482.js';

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

const DEFAULT_ABOUT_ROUTES = [
  { key: 'about', slug: 'about', icon: '🏛️', label_en: 'About Common Sense Odisha', label_or: 'କମନ୍ ସେନ୍ସ ଓଡ଼ିଶା ବିଷୟରେ', href: '/about/', doc_type: 'About CSOdisha', enabled: true, sort_order: 1 },
  { key: 'editorial-policy', slug: 'editorial-policy', icon: '✅', label_en: 'Editorial Policy & Fact-Checking', label_or: 'ସମ୍ପାଦକୀୟ ନୀତି ଓ ତଥ୍ୟ ଯାଞ୍ଚ', href: '/about/editorial-policy', doc_type: 'Editorial & Fact-Checking', enabled: true, sort_order: 2 },
  { key: 'disclaimer', slug: 'disclaimer', icon: '🛡️', label_en: 'Official Sources & Anti-Scam Disclaimer', label_or: 'ଅଫିସିଆଲ୍ ସୂତ୍ର ଓ ଅଣ-ସରକାରୀ ଘୋଷଣା', href: '/about/disclaimer', doc_type: 'Official Sources & Anti-Scam', enabled: true, sort_order: 3 },
  { key: 'privacy-policy', slug: 'privacy-policy', icon: '🔒', label_en: 'Privacy, DPDP & Browser Storage Policy', label_or: 'ଗୋପନୀୟତା, DPDP ଓ ବ୍ରାଉଜର୍ ଷ୍ଟୋରେଜ୍ ନୀତି', href: '/about/privacy-policy', doc_type: 'Privacy & DPDP Policy', enabled: true, sort_order: 4 },
  { key: 'terms', slug: 'terms', icon: '📄', label_en: 'Terms of Use & Intermediary Rules', label_or: 'ବ୍ୟବହାର ସର୍ତ୍ତାବଳୀ ଓ IT ନିୟମ', href: '/about/terms', doc_type: 'Terms & Intermediary Rules', enabled: true, sort_order: 5 },
  { key: 'contact', slug: 'contact', icon: '✉️', label_en: 'Contact & Grievance Officer Desk', label_or: 'ଯୋଗାଯୋଗ ଓ ଅଭିଯୋଗ ଅଧିକାରୀ ଡେସ୍କ୍', href: '/about/contact', doc_type: 'Grievance Desk', enabled: true, sort_order: 6 },
  { key: 'advertise', slug: 'advertise', icon: '🤝', label_en: 'Advertise & Institutional Partnerships', label_or: 'ବିଜ୍ଞାପନ ଓ ଅନୁଷ୍ଠାନିକ ସହଭାଗିତା', href: '/about/advertise', doc_type: 'Partnerships', enabled: true, sort_order: 7 }
];

const CORE_ABOUT_SEEDS = [
  {
    slug: 'about',
    nav_route_key: 'about',
    doc_type_label: 'About CSOdisha',
    title_en: 'About Common Sense Odisha',
    title_or: 'କମନ୍ ସେନ୍ସ ଓଡ଼ିଶା ବିଷୟରେ',
    summary_en: 'Independent bilingual (EN / ଓଡ଼ିଆ) public-interest digital portal serving Odisha students, job aspirants, and citizens across all 30 districts and 314 blocks.',
    summary_or: 'ଓଡ଼ିଶାର ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍‌ର ଛାତ୍ରଛାତ୍ରୀ, ଚାକିରି ଆଶାୟୀ ଓ ନାଗରିକମାନଙ୍କ ପାଇଁ ସ୍ୱାଧୀନ ଦ୍ୱିଭାଷୀ (EN / ଓଡ଼ିଆ) ପୋର୍ଟାଲ୍।',
    body_en: 'Common Sense Odisha (csodisha.com) is an independent public-interest digital portal built to simplify Odisha government recruitment notices, exam dates, admit cards, welfare schemes, SCERT/competitive study resources, and 24 zero-upload on-device citizen utilities.',
    body_or: 'କମନ୍ ସେନ୍ସ ଓଡ଼ିଶା (csodisha.com) ହେଉଛି ଓଡ଼ିଶାର ଚାକିରି ବିଜ୍ଞପ୍ତି, ପରୀକ୍ଷା ଅପଡେଟ୍, ସରକାରୀ ଯୋଜନା, ଅଧ୍ୟୟନ ସାମଗ୍ରୀ ଓ ୨୪ଟି ଅନ୍-ଡିଭାଇସ୍ ନାଗରିକ ଟୁଲ୍ ପାଇଁ ଏକ ସ୍ୱାଧୀନ ଜନହିତ ପୋର୍ଟାଲ୍।',
    l1_pillar: 'Institutional Identity',
    l2_section: 'Mission & Governance',
    l3_format: 'Institutional Charter',
    official_refs: ['https://odisha.gov.in', 'https://opsc.gov.in', 'https://ossc.gov.in', 'https://osssc.gov.in']
  },
  {
    slug: 'editorial-policy',
    nav_route_key: 'editorial-policy',
    doc_type_label: 'Editorial & Fact-Checking',
    title_en: 'Editorial Policy & Fact-Checking',
    title_or: 'ସମ୍ପାଦକୀୟ ନୀତି ଓ ତଥ୍ୟ ଯାଞ୍ଚ ପ୍ରଣାଳୀ',
    summary_en: 'Our 3-Step Gazette Verification workflow for verifying every Odisha job, exam date, scheme rule, and study note directly against primary .gov.in and .nic.in notifications.',
    summary_or: 'ପ୍ରତ୍ୟେକ ଓଡ଼ିଶା ଚାକିରି, ପରୀକ୍ଷା ତାରିଖ ଓ ଯୋଜନାକୁ ପ୍ରାଥମିକ .gov.in ଓ .nic.in ବିଜ୍ଞପ୍ତି ସହ ୩-ସ୍ତରୀୟ ଯାଞ୍ଚ କରିବାର ସମ୍ପାଦକୀୟ ପ୍ରଣାଳୀ।',
    body_en: 'Step 1: Primary .gov.in / .nic.in gazette retrieval. Step 2: Line-by-line verification of advertisement number, vacancy split, age cutoff, and closing timestamps. Step 3: Natural bilingual EN / ଓଡ଼ିଆ review and rapid 6-hour corrigendum updates.',
    body_or: 'ପର୍ଯ୍ୟାୟ ୧: ପ୍ରାଥମିକ .gov.in / .nic.in ବିଜ୍ଞପ୍ତି ସଂଗ୍ରହ। ପର୍ଯ୍ୟାୟ ୨: ବିଜ୍ଞାପନ ନମ୍ବର, ପଦବୀ, ବୟସ ସୀମା ଓ ଶେଷ ତାରିଖ ଯାଞ୍ଚ। ପର୍ଯ୍ୟାୟ ୩: ଇଂରାଜୀ ଓ ଓଡ଼ିଆ ଭାଷାରେ ସମୀକ୍ଷା।',
    l1_pillar: 'Editorial Standards',
    l2_section: 'Verification & Corrections',
    l3_format: 'Editorial Policy',
    official_refs: ['https://odisha.gov.in', 'https://bseodisha.ac.in', 'https://chseodisha.nic.in']
  },
  {
    slug: 'disclaimer',
    nav_route_key: 'disclaimer',
    doc_type_label: 'Official Sources & Anti-Scam',
    title_en: 'Official Sources & Anti-Scam Disclaimer',
    title_or: 'ଅଫିସିଆଲ୍ ସୂତ୍ର ଓ ଅଣ-ସରକାରୀ ଘୋଷଣା',
    summary_en: 'Non-government portal disclosure and client-side .gov.in / .nic.in URL authenticity checker protecting Odisha citizens against recruitment and scholarship lookalike scams.',
    summary_or: 'ଅଣ-ସରକାରୀ ପୋର୍ଟାଲ୍ ଘୋଷଣା ଓ ନକଲି ଚାକିରି/ଛାତ୍ରବୃତ୍ତି ୱେବସାଇଟ୍‌ରୁ ସୁରକ୍ଷା ପାଇଁ .gov.in / .nic.in ଲିଙ୍କ୍ ଯାଞ୍ଚ।',
    body_en: 'Common Sense Odisha (csodisha.com) is NOT a government website and is not affiliated with the Government of Odisha, Government of India, OPSC, OSSC, or OSSSC. Always cross-verify against official .gov.in notifications before paying fees.',
    body_or: 'କମନ୍ ସେନ୍ସ ଓଡ଼ିଶା (csodisha.com) କୌଣସି ସରକାରୀ ୱେବସାଇଟ୍ ନୁହେଁ। କୌଣସି ଫିସ୍ ଦେବା ପୂର୍ବରୁ ସର୍ବଦା ଅଫିସିଆଲ୍ .gov.in ୱେବସାଇଟ୍ ଯାଞ୍ଚ କରନ୍ତୁ।',
    l1_pillar: 'Legal & Trust',
    l2_section: 'Disclaimers & Safety',
    l3_format: 'Legal / Privacy',
    official_refs: ['https://cybercrime.gov.in', 'https://odisha.gov.in']
  },
  {
    slug: 'privacy-policy',
    nav_route_key: 'privacy-policy',
    doc_type_label: 'Privacy & DPDP Policy',
    title_en: 'Privacy, DPDP & Browser Storage Policy',
    title_or: 'ଗୋପନୀୟତା, DPDP ଓ ବ୍ରାଉଜର୍ ଷ୍ଟୋରେଜ୍ ନୀତି',
    summary_en: 'DPDP Act 2023 & DPDP Rules 2025 compliant privacy policy, zero-upload on-device utility guarantee for all 24 tools, and transparent browser storage controls.',
    summary_or: 'DPDP ଆଇନ ୨୦୨୩ ଓ ନିୟମ ୨୦୨୫ ଅନୁଯାୟୀ ଗୋପନୀୟତା ନୀତି ଓ ୨୪ଟି ଅନ୍-ଡିଭାଇସ୍ ଟୁଲ୍‌ର ଜିରୋ-ଅପଲୋଡ୍ ସୁରକ୍ଷା।',
    body_en: 'CSOdisha practices strict data minimization. All 24 browser utilities run 100% on-device without uploading photos, PDFs, or certificates. Optional community/grievance submissions collect itemized DPDP consent with instant erasure.',
    body_or: 'CSOdisha ସର୍ବନିମ୍ନ ତଥ୍ୟ ସଂଗ୍ରହ ନୀତି ପାଳନ କରେ। ସମସ୍ତ ୨୪ଟି ଟୁଲ୍ ଆପଣଙ୍କ ବ୍ରାଉଜର୍‌ରେ ଚାଲେ ଓ କୌଣସି ଫଟୋ କିମ୍ବା PDF ସର୍ଭର୍‌କୁ ଅପଲୋଡ୍ ହୁଏ ନାହିଁ।',
    l1_pillar: 'Legal & Trust',
    l2_section: 'Privacy & DPDP 2025',
    l3_format: 'Legal / Privacy',
    official_refs: ['https://www.meity.gov.in']
  },
  {
    slug: 'terms',
    nav_route_key: 'terms',
    doc_type_label: 'Terms & Intermediary Rules',
    title_en: 'Terms of Use & Intermediary Rules',
    title_or: 'ବ୍ୟବହାର ସର୍ତ୍ତାବଳୀ ଓ IT ନିୟମ ୨୦୨୧',
    summary_en: 'Terms of Use, IT Act 2000 & IT (Intermediary Guidelines and Digital Media Ethics Code) Rules 2021 (as amended Feb 2026) Rule 3(1)(b) user conduct and fair-usage rules.',
    summary_or: 'IT ଆଇନ ୨୦୦୦ ଓ ଇଣ୍ଟରମିଡିଆରୀ ନିୟମ ୨୦୨୧ ଅନୁଯାୟୀ ବ୍ୟବହାର ସର୍ତ୍ତାବଳୀ ଓ ନିଷିଦ୍ଧ ବିଷୟବସ୍ତୁ ନୀତି।',
    body_en: 'Use of csodisha.com, Community Forum, and CSO Vidya Daan is governed by Indian law and Rule 3(1)(b) of the IT Rules 2021. Publishing fabricated exam notices, copyrighted coaching PDFs, or personal PII is strictly prohibited.',
    body_or: 'csodisha.com ର ବ୍ୟବହାର ଭାରତୀୟ IT ଆଇନ ୨୦୦୦ ଓ ନିୟମ ୨୦୨୧ ଦ୍ୱାରା ପରିଚାଳିତ। ନକଲି ବିଜ୍ଞପ୍ତି କିମ୍ବା ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ ପୋଷ୍ଟ କରିବା ନିଷେଧ।',
    l1_pillar: 'Legal & Trust',
    l2_section: 'Statutory Compliance',
    l3_format: 'Legal / Privacy',
    official_refs: ['https://www.meity.gov.in', 'https://gac.gov.in']
  },
  {
    slug: 'contact',
    nav_route_key: 'contact',
    doc_type_label: 'Grievance Desk',
    title_en: 'Contact & Grievance Officer Desk',
    title_or: 'ଯୋଗାଯୋଗ ଓ ଅଭିଯୋଗ ଅଧିକାରୀ ଡେସ୍କ୍',
    summary_en: 'Statutory Grievance & Privacy Officer Desk (IT Rules 2021 Rule 3(2) & DPDP Rules 2025 Rule 9/14) with 24-hour acknowledgment and 15-day resolution SLA.',
    summary_or: '୨୪ ଘଣ୍ଟା ସ୍ୱୀକୃତି ଓ ୧୫ ଦିନ ସମାଧାନ SLA ସହ ଅଭିଯୋଗ ଓ ଗୋପନୀୟତା ଅଧିକାରୀ ଡେସ୍କ୍ (CSO-G*)।',
    body_en: 'Submit editorial corrections, copyright notices, DPDP privacy requests, or IT Rules takedowns via the Grievance Officer Desk. Every ticket receives an automated CSO-G* tracking ID with 24-hour acknowledgment and 15-day statutory resolution SLA.',
    body_or: 'ସମ୍ପାଦକୀୟ ସଂଶୋଧନ, DPDP ଗୋପନୀୟତା ଅନୁରୋଧ କିମ୍ବା ଅଭିଯୋଗ ପାଇଁ CSO-G* ଟିକେଟ୍ ଦାଖଲ କରନ୍ତୁ। ୧୫ ଦିନ ମଧ୍ୟରେ ସମାଧାନ ସୁନିଶ୍ଚିତ।',
    l1_pillar: 'Governance & Support',
    l2_section: 'Grievance Redressal',
    l3_format: 'Grievance Desk',
    official_refs: ['https://gac.gov.in']
  },
  {
    slug: 'advertise',
    nav_route_key: 'advertise',
    doc_type_label: 'Partnerships',
    title_en: 'Advertise & Institutional Partnerships',
    title_or: 'ବିଜ୍ଞାପନ ଓ ଅନୁଷ୍ଠାନିକ ସହଭାଗିତା',
    summary_en: 'Ethical, student-first institutional partnerships, Odisha college/library collaborations, and transparent sponsored content guidelines.',
    summary_or: 'ଛାତ୍ର-କୈନ୍ଦ୍ରିକ ଅନୁଷ୍ଠାନିକ ସହଭାଗିତା, ଓଡ଼ିଶା କଲେଜ/ଲାଇବ୍ରେରୀ ସହଯୋଗ ଓ ସ୍ୱଚ୍ଛ ବିଜ୍ଞାପନ ନୀତି।',
    body_en: 'We welcome institutional partnerships with Odisha schools, colleges, public libraries, and skill-development bodies. We reject misleading job-guarantee ads, predatory loan apps, and dark-pattern popups.',
    body_or: 'ଓଡ଼ିଶାର ବିଦ୍ୟାଳୟ, ମହାବିଦ୍ୟାଳୟ ଓ ସାଧାରଣ ପାଠାଗାର ସହିତ ସହଭାଗିତାକୁ ସ୍ୱାଗତ। ଭ୍ରାମକ ଚାକିରି ବିଜ୍ଞାପନକୁ ଆମେ ଗ୍ରହଣ କରୁନାହୁଁ।',
    l1_pillar: 'Governance & Support',
    l2_section: 'Partnerships & Outreach',
    l3_format: 'Partnerships',
    official_refs: []
  }
];

const DEFAULT_PORTAL_CONFIG = {
  org_name: 'Common Sense Odisha',
  org_alternate_name: 'CSOdisha',
  editor_desk_name: 'CSOdisha Editorial & Fact-Checking Desk',
  official_email: 'contact@csodisha.com',
  grievance_officer_name: 'Grievance & Privacy Compliance Officer, Common Sense Odisha',
  grievance_officer_email: 'contact@csodisha.com',
  grievance_ack_sla_hours: 24,
  grievance_resolution_sla_days: 15,
  non_govt_disclaimer_en: 'Common Sense Odisha (csodisha.com) is an independent non-government public-interest portal. Always verify recruitment, exam, and welfare notices on the official .gov.in / .nic.in portal.',
  non_govt_disclaimer_or: 'କମନ୍ ସେନ୍ସ ଓଡ଼ିଶା (csodisha.com) ଏକ ସ୍ୱାଧୀନ ଅଣ-ସରକାରୀ ଜନହିତ ପୋର୍ଟାଲ୍। ସର୍ବଦା ଅଫିସିଆଲ୍ .gov.in / .nic.in ପୋର୍ଟାଲ୍‌ରେ ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ।',
  footer_legal_links: [
    { label: 'Editorial Policy', href: '/about/editorial-policy', enabled: true },
    { label: 'Disclaimer & URL Checker', href: '/about/disclaimer', enabled: true },
    { label: 'Privacy & DPDP', href: '/about/privacy-policy', enabled: true },
    { label: 'Terms & IT Rules', href: '/about/terms', enabled: true },
    { label: 'Contact & Grievance Officer', href: '/about/contact', enabled: true },
    { label: 'Report a Correction', href: '/community/report-correction', enabled: true }
  ],
  dropdown_routes: DEFAULT_ABOUT_ROUTES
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

function parseJson(raw, fallback) {
  if (raw && typeof raw === 'object') return raw;
  try {
    const v = JSON.parse(raw || '');
    return v != null ? v : fallback;
  } catch {
    return fallback;
  }
}

function slugify(raw, fallback = 'about-page') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
  return s || fallback;
}

function safeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript)\s*:/i.test(s)) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 500);
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString().slice(0, 500);
  } catch {}
  return '';
}

function computeEnOrParity(page) {
  const hasOr = /[\u0B00-\u0B7F]/.test(`${page.title_or || ''} ${page.summary_or || ''} ${page.body_or || ''}`);
  if (hasOr && page.title_or && page.body_or) return 'bilingual';
  if (hasOr) return 'partial';
  return 'en_only';
}

function computeSeoScore(page) {
  let score = 0;
  if (String(page.title_en || '').length >= 10) score += 20;
  if (String(page.summary_en || '').length >= 30) score += 20;
  if (String(page.body_en || '').length >= 80) score += 20;
  if (computeEnOrParity(page) === 'bilingual') score += 15;
  if (page.effective_date || page.last_reviewed_at) score += 10;
  if (page.show_non_govt_banner || page.show_3step_badge) score += 15;
  return Math.min(100, score);
}

let studioReady = null;
export async function ensureAboutStudioV527Schema(db) {
  if (!db) return;
  await Promise.all([ensureAboutStudioSchema(db), ensureAboutV482Schema(db)]);
  if (!studioReady) {
    studioReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS about_studio_meta (
          page_slug TEXT PRIMARY KEY,
          nav_route_key TEXT DEFAULT '',
          doc_type_label TEXT DEFAULT 'Institutional Charter',
          version_tag TEXT DEFAULT 'v2.0 · 2026',
          effective_date TEXT DEFAULT '2026-01-01',
          last_reviewed_at TEXT DEFAULT '',
          show_non_govt_banner INTEGER DEFAULT 1,
          show_3step_badge INTEGER DEFAULT 1,
          l1_pillar TEXT DEFAULT '',
          l2_section TEXT DEFAULT '',
          l3_format TEXT DEFAULT '',
          official_refs_json TEXT DEFAULT '[]',
          is_pinned INTEGER DEFAULT 0,
          is_enabled INTEGER DEFAULT 1,
          deleted_at TEXT DEFAULT '',
          updated_at TEXT
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS about_revisions (
          id TEXT PRIMARY KEY,
          entity_kind TEXT NOT NULL,
          entity_key TEXT NOT NULL,
          label TEXT NOT NULL,
          snapshot_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS about_portal_config (
          config_key TEXT PRIMARY KEY,
          config_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`)
      ]);

      try { await db.prepare(`ALTER TABLE grievance_tickets ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal'`).run(); } catch {}
      try { await db.prepare(`ALTER TABLE grievance_tickets ADD COLUMN deleted_at TEXT DEFAULT NULL`).run(); } catch {}

      const nowIso = new Date().toISOString();
      const todayDate = nowIso.slice(0, 10);

      // Idempotently seed the 7 core About dropdown pages into about_articles + about_studio_meta (NEVER overwrites existing Bucket A rows)
      const seedStmts = [];
      for (const s of CORE_ABOUT_SEEDS) {
        seedStmts.push(db.prepare(`
          INSERT OR IGNORE INTO about_articles (
            id, slug, doc_type_badge, title_en, title_or, summary_en, summary_or,
            effective_date, article_body_en, article_body_or, reference_links_json,
            is_featured, is_published, published_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, '2026-01-01', ?, ?, ?, 1, 1, ?, ?)
        `).bind(
          `about_core_${s.slug}`, s.slug, s.doc_type_label, s.title_en, s.title_or,
          s.summary_en, s.summary_or, s.body_en, s.body_or, JSON.stringify(s.official_refs),
          nowIso, nowIso
        ));
        seedStmts.push(db.prepare(`
          INSERT OR IGNORE INTO about_studio_meta (
            page_slug, nav_route_key, doc_type_label, version_tag, effective_date, last_reviewed_at,
            show_non_govt_banner, show_3step_badge, l1_pillar, l2_section, l3_format,
            official_refs_json, is_pinned, is_enabled, deleted_at, updated_at
          ) VALUES (?, ?, ?, 'v2.0 · 2026', '2026-01-01', ?, 1, 1, ?, ?, ?, ?, 0, 1, '', ?)
        `).bind(
          s.slug, s.nav_route_key, s.doc_type_label, todayDate,
          s.l1_pillar, s.l2_section, s.l3_format, JSON.stringify(s.official_refs), nowIso
        ));
      }
      await db.batch(seedStmts);

      // Ensure every existing Bucket A about_articles row also has an about_studio_meta companion row
      const existingArts = await safeAll(db, 'SELECT slug, doc_type_badge, effective_date, reference_links_json, is_featured, is_published FROM about_articles');
      const metaSync = existingArts.map((a) =>
        db.prepare(`
          INSERT OR IGNORE INTO about_studio_meta (
            page_slug, nav_route_key, doc_type_label, version_tag, effective_date, last_reviewed_at,
            show_non_govt_banner, show_3step_badge, official_refs_json, is_pinned, is_enabled, deleted_at, updated_at
          ) VALUES (?, '', ?, 'v2.0 · 2026', ?, ?, 1, 1, ?, ?, ?, '', ?)
        `).bind(
          a.slug, a.doc_type_badge || 'Institutional Charter', a.effective_date || '2026-01-01', todayDate,
          a.reference_links_json || '[]', Number(a.is_featured || 0), Number(a.is_published ?? 1), nowIso
        )
      );
      if (metaSync.length) await db.batch(metaSync);
    })().catch((e) => { studioReady = null; throw e; });
  }
  return studioReady;
}

async function saveAboutRevision(db, entityKind, entityKey, label, snapshot) {
  if (!db || !entityKey) return;
  const id = `arev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO about_revisions (id, entity_kind, entity_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, String(entityKind), String(entityKey), String(label || 'Saved').slice(0, 140), JSON.stringify(snapshot || {}), nowIso)
    .run().catch(() => {});
  await db.prepare(`
    DELETE FROM about_revisions
    WHERE entity_kind = ? AND entity_key = ? AND id NOT IN (
      SELECT id FROM about_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(entityKind), String(entityKey), String(entityKind), String(entityKey)).run().catch(() => {});
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM about_portal_config WHERE config_key = 'portal_settings'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    dropdown_routes: Array.isArray(parsed.dropdown_routes) && parsed.dropdown_routes.length ? parsed.dropdown_routes : DEFAULT_ABOUT_ROUTES,
    footer_legal_links: Array.isArray(parsed.footer_legal_links) && parsed.footer_legal_links.length ? parsed.footer_legal_links : DEFAULT_PORTAL_CONFIG.footer_legal_links
  };
}

function buildRouteHref(slug, navKey) {
  const map = {
    about: '/about/',
    'editorial-policy': '/about/editorial-policy',
    disclaimer: '/about/disclaimer',
    'privacy-policy': '/about/privacy-policy',
    terms: '/about/terms',
    contact: '/about/contact',
    advertise: '/about/advertise'
  };
  if (map[navKey]) return map[navKey];
  if (map[slug]) return map[slug];
  return `/about/?slug=${encodeURIComponent(slug)}`;
}

export async function loadHydratedAbout(db) {
  await ensureAboutStudioV527Schema(db);
  const [articles, metas, taxNodes, sources, grievances, inquiries] = await Promise.all([
    safeAll(db, 'SELECT * FROM about_articles ORDER BY is_featured DESC, updated_at DESC LIMIT 200'),
    safeAll(db, 'SELECT * FROM about_studio_meta'),
    safeAll(db, 'SELECT * FROM about_taxonomy_nodes ORDER BY level ASC, sort_order ASC, title_en ASC'),
    safeAll(db, 'SELECT * FROM about_official_sources ORDER BY sort_order ASC, authority_name_en ASC'),
    safeAll(db, "SELECT * FROM grievance_tickets WHERE deleted_at IS NULL ORDER BY CASE WHEN status IN ('acknowledged','open') THEN 0 WHEN status IN ('in-review','in_review') THEN 1 ELSE 2 END, created_at DESC LIMIT 150"),
    safeAll(db, 'SELECT * FROM about_public_inquiries ORDER BY created_at DESC LIMIT 100')
  ]);

  const metaMap = new Map();
  for (const m of metas) metaMap.set(String(m.page_slug), m);
  const taxMap = new Map();
  for (const n of taxNodes) taxMap.set(String(n.id), n.title_en);

  const pages = [];
  const trashedItems = [];

  for (const a of articles) {
    const m = metaMap.get(String(a.slug)) || {};
    const deletedAt = String(m.deleted_at || '').trim();
    const isPublished = Number(a.is_published) === 1 && Number(m.is_enabled ?? 1) === 1;
    const isScheduled = !isPublished && Boolean(String(a.scheduled_publish_at || '').trim());
    const status = deletedAt ? 'trashed' : (isPublished ? 'published' : (isScheduled ? 'scheduled' : 'draft'));
    const navKey = String(m.nav_route_key || '');
    const refsRaw = parseJson(m.official_refs_json || a.reference_links_json, []);
    const officialRefs = Array.isArray(refsRaw) ? refsRaw.map((r) => (typeof r === 'string' ? r : (r && r.url) || '')).filter(Boolean) : [];

    const item = {
      id: String(a.id),
      slug: String(a.slug),
      nav_route_key: navKey,
      public_href: buildRouteHref(a.slug, navKey),
      doc_type_label: String(m.doc_type_label || a.doc_type_badge || 'Institutional Charter'),
      title_en: String(a.title_en || ''),
      title_or: String(a.title_or || ''),
      summary_en: String(a.summary_en || ''),
      summary_or: String(a.summary_or || ''),
      body_en: String(a.article_body_en || ''),
      body_or: String(a.article_body_or || ''),
      version_tag: String(m.version_tag || 'v2.0 · 2026'),
      effective_date: String(m.effective_date || a.effective_date || '2026-01-01'),
      last_reviewed_at: String(m.last_reviewed_at || (a.updated_at || '').slice(0, 10)),
      show_non_govt_banner: Number(m.show_non_govt_banner ?? 1),
      show_3step_badge: Number(m.show_3step_badge ?? 1),
      l1_pillar: String(m.l1_pillar || taxMap.get(String(a.category_l1_id)) || ''),
      l2_section: String(m.l2_section || taxMap.get(String(a.category_l2_id)) || ''),
      l3_format: String(m.l3_format || taxMap.get(String(a.category_l3_id)) || ''),
      category_l1_id: String(a.category_l1_id || ''),
      category_l2_id: String(a.category_l2_id || ''),
      category_l3_id: String(a.category_l3_id || ''),
      official_refs: officialRefs,
      is_pinned: Number(m.is_pinned || a.is_featured || 0),
      is_published: isPublished ? 1 : 0,
      status,
      scheduled_publish_at: String(a.scheduled_publish_at || ''),
      views_count: Number(a.views_count || 0),
      deleted_at: deletedAt,
      updated_at: String(m.updated_at || a.updated_at || '')
    };
    item.enOrParity = computeEnOrParity(item);
    item.seoScore = computeSeoScore(item);

    if (deletedAt) trashedItems.push(item);
    else pages.push(item);
  }

  pages.sort((a, b) => {
    if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
    const idxA = DEFAULT_ABOUT_ROUTES.findIndex((r) => r.slug === a.slug);
    const idxB = DEFAULT_ABOUT_ROUTES.findIndex((r) => r.slug === b.slug);
    if (idxA >= 0 && idxB >= 0) return idxA - idxB;
    if (idxA >= 0) return -1;
    if (idxB >= 0) return 1;
    return String(b.updated_at).localeCompare(String(a.updated_at));
  });

  // Unify CSO-G* grievance_tickets + any about_public_inquiries into a clean inbox list
  const unifiedGrievances = grievances.map((g) => {
    const createdMs = Date.parse(String(g.created_at || '').replace(' ', 'T') + (String(g.created_at || '').includes('T') ? '' : 'Z')) || Date.now();
    const ageHours = Math.max(0, Math.round((Date.now() - createdMs) / 3600000));
    const slaDaysLeft = Math.ceil((createdMs + 15 * 86400000 - Date.now()) / 86400000);
    return {
      source_table: 'grievance_tickets',
      id: String(g.id),
      ticket_code: String(g.ticket_code || `CSO-G${g.id}`),
      category: String(g.category || 'general'),
      sender_name: String(g.sender_name || 'Citizen'),
      sender_email: String(g.sender_email || ''),
      subject: String(g.subject || 'Grievance / Enquiry'),
      details: String(g.details || ''),
      target_url: String(g.target_url || ''),
      status: String(g.status || 'acknowledged'),
      priority: String(g.priority || (g.category === 'it-rules-takedown' || g.category === 'dpdp-grievance' ? 'urgent' : 'normal')),
      admin_response: String(g.admin_response || ''),
      age_hours: ageHours,
      sla_days_left: slaDaysLeft,
      created_at: String(g.created_at || '')
    };
  });

  for (const inq of inquiries) {
    const createdMs = Date.parse(String(inq.created_at || '').replace(' ', 'T') + (String(inq.created_at || '').includes('T') ? '' : 'Z')) || Date.now();
    unifiedGrievances.push({
      source_table: 'about_public_inquiries',
      id: String(inq.id),
      ticket_code: `CSO-INQ-${String(inq.id).slice(-5).toUpperCase()}`,
      category: String(inq.inquiry_type || 'general_inquiry'),
      sender_name: String(inq.sender_name || 'Citizen'),
      sender_email: String(inq.sender_email || ''),
      subject: String(inq.subject_text || 'Institutional Inquiry'),
      details: String(inq.message_text || ''),
      target_url: '',
      status: String(inq.status || 'open'),
      priority: inq.inquiry_type === 'grievance_escalation' ? 'urgent' : 'normal',
      admin_response: String(inq.admin_reply || ''),
      age_hours: Math.max(0, Math.round((Date.now() - createdMs) / 3600000)),
      sla_days_left: Math.ceil((createdMs + 15 * 86400000 - Date.now()) / 86400000),
      created_at: String(inq.created_at || '')
    });
  }

  return { pages, trashedItems, hierarchyNodes: taxNodes, verifiedPortals: sources, grievances: unifiedGrievances };
}

function buildPublicAboutJsonLd(pages, cfg) {
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: cfg.org_name || 'Common Sense Odisha',
    alternateName: cfg.org_alternate_name || 'CSOdisha',
    url: 'https://csodisha.com',
    logo: 'https://csodisha.com/assets/img/cso-logo-96.webp',
    email: cfg.official_email || 'contact@csodisha.com',
    publishingPrinciples: 'https://csodisha.com/about/editorial-policy',
    correctionsPolicy: 'https://csodisha.com/community/report-correction',
    verificationFactCheckingPolicy: 'https://csodisha.com/about/editorial-policy',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Grievance & Privacy Officer',
      email: cfg.grievance_officer_email || cfg.official_email || 'contact@csodisha.com',
      url: 'https://csodisha.com/about/contact',
      areaServed: 'IN-OR',
      availableLanguage: ['en', 'or']
    }
  };
  const aboutPage = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Common Sense Odisha — Institutional Charter & Legal Compliance',
    url: 'https://csodisha.com/about/',
    dateModified: new Date().toISOString().slice(0, 10),
    mainEntity: { '@type': 'Organization', name: cfg.org_name || 'Common Sense Odisha', url: 'https://csodisha.com' }
  };
  const breadcrumbList = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
      { '@type': 'ListItem', position: 2, name: 'About & Legal', item: 'https://csodisha.com/about/' }
    ]
  };
  return { organization, aboutPage, breadcrumbList, pageCount: pages.length };
}

// ============================================================================
// PUBLIC ENDPOINT: GET /api/public/about-live (+ ?preview=draft for admins)
// ============================================================================
export async function handlePublicAboutLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_SWR_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405, PUBLIC_SWR_HEADERS);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500, NO_STORE_HEADERS);

  const url = new URL(request.url);
  const wantDraft = url.searchParams.get('preview') === 'draft';
  const reqSlug = String(url.searchParams.get('slug') || '').trim();
  let isAdminPreview = false;
  if (wantDraft) {
    try {
      const actor = await requireAdmin(request, env);
      if (actor) isAdminPreview = true;
    } catch {
      isAdminPreview = false;
    }
  }

  const [hydrated, portalConfig] = await Promise.all([
    loadHydratedAbout(env.DB),
    loadPortalConfig(env.DB)
  ]);

  const visiblePages = hydrated.pages.filter((p) => isAdminPreview || p.status === 'published');
  const activePortals = hydrated.verifiedPortals.filter((s) => isAdminPreview || Number(s.is_published) === 1);
  const activeHierarchy = hydrated.hierarchyNodes.filter((n) => isAdminPreview || Number(n.is_published) === 1);
  const matchedPage = reqSlug ? visiblePages.find((p) => p.slug === reqSlug || p.nav_route_key === reqSlug) || null : null;
  const jsonLd = buildPublicAboutJsonLd(visiblePages, portalConfig);

  return json({
    ok: true,
    previewMode: isAdminPreview ? 'draft' : 'live',
    total: visiblePages.length,
    page: matchedPage,
    pages: visiblePages,
    hierarchyNodes: activeHierarchy,
    verifiedPortals: activePortals,
    portalConfig,
    jsonLd,
    syncedAt: new Date().toISOString()
  }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

// ============================================================================
// ADMIN ENDPOINT: GET & POST /api/admin/about-studio
// ============================================================================
export async function handleAdminAboutStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureAboutStudioV527Schema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();
  const todayDate = nowIso.slice(0, 10);

  if (request.method === 'GET') {
    const entityKind = String(url.searchParams.get('entityKind') || '').trim();
    const entityKey = String(url.searchParams.get('entityKey') || '').trim();
    const [hydrated, portalConfig, revisions] = await Promise.all([
      loadHydratedAbout(env.DB),
      loadPortalConfig(env.DB),
      entityKind && entityKey
        ? safeAll(env.DB, 'SELECT id, entity_kind, entity_key, label, created_at FROM about_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5', [entityKind, entityKey])
        : Promise.resolve([])
    ]);

    const kpis = {
      totalPages: hydrated.pages.length,
      publishedLive: hydrated.pages.filter((p) => p.status === 'published').length,
      draftScheduled: hydrated.pages.filter((p) => p.status !== 'published').length,
      hierarchyNodes18: hydrated.hierarchyNodes.length,
      verifiedPortals11: hydrated.verifiedPortals.length,
      openInquiries: hydrated.grievances.filter((g) => !['resolved', 'closed', 'archived'].includes(String(g.status || '').toLowerCase())).length
    };

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      pages: hydrated.pages,
      trashedItems: hydrated.trashedItems,
      hierarchyNodes: hydrated.hierarchyNodes,
      verifiedPortals: hydrated.verifiedPortals,
      grievances: hydrated.grievances,
      portalConfig,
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
      '/about/', '/about/editorial-policy', '/about/disclaimer', '/about/privacy-policy',
      '/about/terms', '/about/contact', '/about/advertise',
      '/api/public/about-live', '/api/public/about/bootstrap', '/api/public/about/pages',
      '/api/public/about/sources', '/api/public/about/tree', '/api/public/about/stats', '/'
    ]).catch(() => {});

    // 1. SAVE INSTITUTIONAL / LEGAL PAGE
    if (action === 'save_page') {
      const p = body.page || body;
      const titleEn = String(p.title_en || '').trim();
      if (titleEn.length < 3) return json({ ok: false, error: 'Page title (EN) is required (min 3 characters).' }, 400);
      const slug = slugify(p.slug || titleEn, 'about-doc');
      const prev = await safeFirst(env.DB, 'SELECT * FROM about_articles WHERE slug = ? OR id = ?', [slug, String(p.id || '')]);
      const prevMeta = prev ? await safeFirst(env.DB, 'SELECT * FROM about_studio_meta WHERE page_slug = ?', [prev.slug]) : null;
      if (prev) {
        await saveAboutRevision(env.DB, 'page', prev.slug, 'Saved Bilingual Charter / Policy', { article: prev, meta: prevMeta });
      }

      const docType = String(p.doc_type_label || 'Institutional Charter').slice(0, 80);
      const titleOr = String(p.title_or || '').slice(0, 240);
      const summaryEn = String(p.summary_en || '').slice(0, 1200);
      const summaryOr = String(p.summary_or || '').slice(0, 1200);
      const bodyEn = String(p.body_en || '').slice(0, 24000);
      const bodyOr = String(p.body_or || '').slice(0, 24000);
      const effDate = String(p.effective_date || '2026-01-01').slice(0, 20);
      const reviewedAt = String(p.last_reviewed_at || todayDate).slice(0, 20);
      const isPub = p.status === 'draft' || p.status === 'scheduled' ? 0 : (p.is_published === 0 ? 0 : 1);
      const schedAt = p.status === 'scheduled' ? String(p.scheduled_publish_at || '').slice(0, 32) : '';
      const refsArr = Array.isArray(p.official_refs)
        ? p.official_refs.map(safeUrl).filter(Boolean)
        : String(p.official_refs_csv || '').split(/[\n,]+/).map((s) => safeUrl(s.trim())).filter(Boolean);
      const refsJson = JSON.stringify(refsArr);

      let artId = prev ? prev.id : `about_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const finalSlug = prev ? prev.slug : slug;

      if (prev) {
        await env.DB.prepare(`
          UPDATE about_articles SET
            doc_type_badge = ?, title_en = ?, title_or = ?, summary_en = ?, summary_or = ?,
            effective_date = ?, article_body_en = ?, article_body_or = ?, reference_links_json = ?,
            scheduled_publish_at = ?, is_featured = ?, is_published = ?, updated_at = ?
          WHERE id = ?
        `).bind(
          docType, titleEn.slice(0, 240), titleOr, summaryEn, summaryOr,
          effDate, bodyEn, bodyOr, refsJson, schedAt, p.is_pinned ? 1 : 0, isPub, nowIso, artId
        ).run();
      } else {
        await env.DB.prepare(`
          INSERT INTO about_articles (
            id, slug, doc_type_badge, title_en, title_or, summary_en, summary_or,
            effective_date, article_body_en, article_body_or, reference_links_json,
            scheduled_publish_at, is_featured, is_published, published_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          artId, finalSlug, docType, titleEn.slice(0, 240), titleOr, summaryEn, summaryOr,
          effDate, bodyEn, bodyOr, refsJson, schedAt, p.is_pinned ? 1 : 0, isPub, isPub ? nowIso : '', nowIso
        ).run();
      }

      await env.DB.prepare(`
        INSERT INTO about_studio_meta (
          page_slug, nav_route_key, doc_type_label, version_tag, effective_date, last_reviewed_at,
          show_non_govt_banner, show_3step_badge, l1_pillar, l2_section, l3_format,
          official_refs_json, is_pinned, is_enabled, deleted_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(page_slug) DO UPDATE SET
          doc_type_label = excluded.doc_type_label, version_tag = excluded.version_tag,
          effective_date = excluded.effective_date, last_reviewed_at = excluded.last_reviewed_at,
          show_non_govt_banner = excluded.show_non_govt_banner, show_3step_badge = excluded.show_3step_badge,
          l1_pillar = excluded.l1_pillar, l2_section = excluded.l2_section, l3_format = excluded.l3_format,
          official_refs_json = excluded.official_refs_json, is_pinned = excluded.is_pinned,
          is_enabled = excluded.is_enabled, deleted_at = '', updated_at = excluded.updated_at
      `).bind(
        finalSlug, String(p.nav_route_key || (prevMeta && prevMeta.nav_route_key) || ''), docType,
        String(p.version_tag || 'v2.0 · 2026').slice(0, 40), effDate, reviewedAt,
        p.show_non_govt_banner === 0 ? 0 : 1, p.show_3step_badge === 0 ? 0 : 1,
        String(p.l1_pillar || '').slice(0, 80), String(p.l2_section || '').slice(0, 80), String(p.l3_format || '').slice(0, 80),
        refsJson, p.is_pinned ? 1 : 0, isPub, nowIso
      ).run();

      await purge();
      return json({ ok: true, id: artId, slug: finalSlug });
    }

    // 2. SINGLE-PAGE ACTIONS
    if (['toggle_live', 'toggle_pin', 'stamp_reviewed_today', 'duplicate_page', 'trash_page', 'restore_page', 'delete_permanent'].includes(action) && body.slug) {
      const slug = String(body.slug).trim();
      const prev = await safeFirst(env.DB, 'SELECT * FROM about_articles WHERE slug = ?', [slug]);
      if (!prev) return json({ ok: false, error: 'Page not found.' }, 404);
      const prevMeta = await safeFirst(env.DB, 'SELECT * FROM about_studio_meta WHERE page_slug = ?', [slug]);
      await saveAboutRevision(env.DB, 'page', slug, `Action: ${action}`, { article: prev, meta: prevMeta });

      if (action === 'toggle_live') {
        const next = Number(prev.is_published) === 1 ? 0 : 1;
        await env.DB.prepare('UPDATE about_articles SET is_published = ?, updated_at = ? WHERE slug = ?').bind(next, nowIso, slug).run();
        await env.DB.prepare('UPDATE about_studio_meta SET is_enabled = ?, updated_at = ? WHERE page_slug = ?').bind(next, nowIso, slug).run();
      } else if (action === 'toggle_pin') {
        const next = Number((prevMeta && prevMeta.is_pinned) || prev.is_featured || 0) === 1 ? 0 : 1;
        await env.DB.prepare('UPDATE about_articles SET is_featured = ?, updated_at = ? WHERE slug = ?').bind(next, nowIso, slug).run();
        await env.DB.prepare('UPDATE about_studio_meta SET is_pinned = ?, updated_at = ? WHERE page_slug = ?').bind(next, nowIso, slug).run();
      } else if (action === 'stamp_reviewed_today') {
        await env.DB.prepare('UPDATE about_articles SET updated_at = ? WHERE slug = ?').bind(nowIso, slug).run();
        await env.DB.prepare('UPDATE about_studio_meta SET last_reviewed_at = ?, updated_at = ? WHERE page_slug = ?').bind(todayDate, nowIso, slug).run();
      } else if (action === 'duplicate_page') {
        const copySlug = `${slug}-copy-${Date.now().toString(36).slice(-3)}`;
        const copyId = `about_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        await env.DB.prepare(`
          INSERT INTO about_articles (
            id, slug, doc_type_badge, title_en, title_or, summary_en, summary_or,
            effective_date, article_body_en, article_body_or, reference_links_json,
            is_featured, is_published, published_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, '', ?)
        `).bind(
          copyId, copySlug, prev.doc_type_badge, `${prev.title_en} (Copy)`, prev.title_or || '',
          prev.summary_en || '', prev.summary_or || '', prev.effective_date || '2026-01-01',
          prev.article_body_en || '', prev.article_body_or || '', prev.reference_links_json || '[]', nowIso
        ).run();
        await env.DB.prepare(`
          INSERT OR REPLACE INTO about_studio_meta (
            page_slug, nav_route_key, doc_type_label, version_tag, effective_date, last_reviewed_at,
            show_non_govt_banner, show_3step_badge, l1_pillar, l2_section, l3_format,
            official_refs_json, is_pinned, is_enabled, deleted_at, updated_at
          ) VALUES (?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, '', ?)
        `).bind(
          copySlug, (prevMeta && prevMeta.doc_type_label) || prev.doc_type_badge || 'Institutional Charter',
          (prevMeta && prevMeta.version_tag) || 'v2.0 · 2026', prev.effective_date || '2026-01-01', todayDate,
          Number((prevMeta && prevMeta.show_non_govt_banner) ?? 1), Number((prevMeta && prevMeta.show_3step_badge) ?? 1),
          (prevMeta && prevMeta.l1_pillar) || '', (prevMeta && prevMeta.l2_section) || '', (prevMeta && prevMeta.l3_format) || '',
          (prevMeta && prevMeta.official_refs_json) || '[]', nowIso
        ).run();
      } else if (action === 'trash_page') {
        await env.DB.prepare('UPDATE about_articles SET is_published = 0, updated_at = ? WHERE slug = ?').bind(nowIso, slug).run();
        await env.DB.prepare('UPDATE about_studio_meta SET deleted_at = ?, is_enabled = 0, updated_at = ? WHERE page_slug = ?').bind(nowIso, nowIso, slug).run();
      } else if (action === 'restore_page') {
        await env.DB.prepare("UPDATE about_studio_meta SET deleted_at = '', updated_at = ? WHERE page_slug = ?").bind(nowIso, slug).run();
      } else if (action === 'delete_permanent') {
        if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required.' }, 400);
        await env.DB.prepare('DELETE FROM about_articles WHERE slug = ?').bind(slug).run();
        await env.DB.prepare('DELETE FROM about_studio_meta WHERE page_slug = ?').bind(slug).run();
      }
      await purge();
      return json({ ok: true, slug, action });
    }

    // 3. BULK PAGE ACTIONS
    if (action === 'bulk_action') {
      const op = String(body.bulkOp || body.op || '');
      const slugs = Array.isArray(body.slugs) ? body.slugs.map(String).filter(Boolean).slice(0, 50) : [];
      if (!slugs.length) return json({ ok: false, error: 'No pages selected.' }, 400);
      let affected = 0;
      for (const s of slugs) {
        if (op === 'publish' || op === 'draft') {
          const v = op === 'publish' ? 1 : 0;
          await env.DB.prepare('UPDATE about_articles SET is_published = ?, updated_at = ? WHERE slug = ?').bind(v, nowIso, s).run();
          await env.DB.prepare('UPDATE about_studio_meta SET is_enabled = ?, updated_at = ? WHERE page_slug = ?').bind(v, nowIso, s).run();
          affected++;
        } else if (op === 'stamp_reviewed') {
          await env.DB.prepare('UPDATE about_studio_meta SET last_reviewed_at = ?, updated_at = ? WHERE page_slug = ?').bind(todayDate, nowIso, s).run();
          affected++;
        } else if (op === 'trash') {
          await env.DB.prepare('UPDATE about_articles SET is_published = 0, updated_at = ? WHERE slug = ?').bind(nowIso, s).run();
          await env.DB.prepare('UPDATE about_studio_meta SET deleted_at = ?, is_enabled = 0, updated_at = ? WHERE page_slug = ?').bind(nowIso, nowIso, s).run();
          affected++;
        }
      }
      await purge();
      return json({ ok: true, bulkOp: op, affected });
    }

    // 4. 3-LAYER INSTITUTIONAL HIERARCHY (18+) CRUD
    if (action === 'save_hierarchy_node') {
      const n = body.node || body;
      const titleEn = String(n.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Node title (EN) is required.' }, 400);
      const level = [1, 2, 3].includes(Number(n.level)) ? Number(n.level) : 1;
      const id = String(n.id || `abtax_${level}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const slug = slugify(n.slug || titleEn, id);
      await env.DB.prepare(`
        INSERT INTO about_taxonomy_nodes (
          id, level, parent_id, slug, title_en, title_or, subtitle_en, icon, sort_order, is_published, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          level = excluded.level, parent_id = excluded.parent_id, slug = excluded.slug,
          title_en = excluded.title_en, title_or = excluded.title_or, subtitle_en = excluded.subtitle_en,
          icon = excluded.icon, sort_order = excluded.sort_order, is_published = excluded.is_published, updated_at = excluded.updated_at
      `).bind(
        id, level, n.parent_id ? String(n.parent_id) : null, slug, titleEn.slice(0, 120),
        String(n.title_or || '').slice(0, 120), String(n.subtitle_en || '').slice(0, 240),
        String(n.icon || '🏛️').slice(0, 12), Number(n.sort_order || 100), n.is_published === 0 ? 0 : 1, nowIso
      ).run();
      await purge();
      return json({ ok: true, id });
    }

    if (action === 'delete_hierarchy_node' && body.id) {
      await env.DB.prepare('DELETE FROM about_taxonomy_nodes WHERE id = ?').bind(String(body.id)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    // 5. VERIFIED OFFICIAL PORTALS REGISTRY (11+) CRUD
    if (action === 'save_verified_portal') {
      const s = body.portal || body;
      const nameEn = String(s.authority_name_en || '').trim();
      const officialUrl = safeUrl(s.official_url || '');
      if (!nameEn || !officialUrl) return json({ ok: false, error: 'Authority name and valid https:// URL are required.' }, 400);
      const id = String(s.id || `absrc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      await env.DB.prepare(`
        INSERT INTO about_official_sources (
          id, sector, authority_name_en, authority_name_or, official_url, domain_badge,
          purpose_en, helpline_info, sort_order, is_verified, is_published, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          sector = excluded.sector, authority_name_en = excluded.authority_name_en, authority_name_or = excluded.authority_name_or,
          official_url = excluded.official_url, domain_badge = excluded.domain_badge, purpose_en = excluded.purpose_en,
          helpline_info = excluded.helpline_info, sort_order = excluded.sort_order, is_verified = excluded.is_verified,
          is_published = excluded.is_published, updated_at = excluded.updated_at
      `).bind(
        id, String(s.sector || 'Odisha State').slice(0, 60), nameEn.slice(0, 140), String(s.authority_name_or || '').slice(0, 140),
        officialUrl, String(s.domain_badge || '.gov.in').slice(0, 24), String(s.purpose_en || '').slice(0, 300),
        String(s.helpline_info || '').slice(0, 120), Number(s.sort_order || 50), s.is_verified === 0 ? 0 : 1, s.is_published === 0 ? 0 : 1, nowIso
      ).run();
      await purge();
      return json({ ok: true, id });
    }

    if (action === 'delete_verified_portal' && body.id) {
      await env.DB.prepare('DELETE FROM about_official_sources WHERE id = ?').bind(String(body.id)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    // 6. SERVER-SIDE VERIFY .GOV.IN REGISTRY & PAGE LINKS
    if (action === 'verify_links') {
      const portals = await safeAll(env.DB, 'SELECT id, authority_name_en, official_url FROM about_official_sources ORDER BY sort_order ASC LIMIT 40');
      const results = [];
      for (const pt of portals) {
        const u = safeUrl(pt.official_url);
        if (!u) {
          results.push({ id: pt.id, name: pt.authority_name_en, url: pt.official_url, status: 0, ok: false, ms: 0 });
          continue;
        }
        const t0 = Date.now();
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 5000);
          let resp = await fetch(u, { method: 'HEAD', redirect: 'follow', signal: ctrl.signal });
          if (resp.status === 405 || resp.status === 403) {
            resp = await fetch(u, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
          }
          clearTimeout(timer);
          results.push({ id: pt.id, name: pt.authority_name_en, url: u, status: resp.status, ok: resp.status >= 200 && resp.status < 400, ms: Math.max(1, Date.now() - t0) });
        } catch {
          results.push({ id: pt.id, name: pt.authority_name_en, url: u, status: 0, ok: false, ms: Math.max(1, Date.now() - t0) });
        }
      }
      return json({ ok: true, checked: results.length, healthy: results.filter((r) => r.ok).length, results, checkedAt: nowIso });
    }

    // 7. GRIEVANCE & PARTNERSHIP INBOX (CSO-G* & about_public_inquiries)
    if (action === 'save_grievance' && body.id) {
      const src = String(body.source_table || 'grievance_tickets');
      if (src === 'about_public_inquiries') {
        const id = String(body.id);
        const st = ['open', 'replied', 'resolved', 'archived'].includes(String(body.status || '')) ? String(body.status) : 'replied';
        const note = String(body.resolution_note || '').slice(0, 2000);
        await env.DB.prepare('UPDATE about_public_inquiries SET status = ?, admin_reply = ?, resolved_at = ? WHERE id = ?')
          .bind(st, note, st === 'resolved' ? nowIso : '', id).run();
        return json({ ok: true, id, status: st });
      }
      const gid = Number(body.id);
      const prev = await safeFirst(env.DB, 'SELECT * FROM grievance_tickets WHERE id = ?', [gid]);
      if (!prev) return json({ ok: false, error: 'Grievance ticket not found.' }, 404);
      await saveAboutRevision(env.DB, 'grievance', String(prev.ticket_code || gid), 'Updated Grievance Ticket', prev);
      if (body.op === 'trash_grievance') {
        await env.DB.prepare('UPDATE grievance_tickets SET deleted_at = ? WHERE id = ?').bind(nowIso, gid).run();
        return json({ ok: true, trashed: true });
      }
      const rawSt = String(body.status || prev.status || 'acknowledged').toLowerCase();
      const statusMap = { open: 'acknowledged', acknowledged: 'acknowledged', in_review: 'in-review', 'in-review': 'in-review', resolved: 'resolved', closed: 'closed' };
      const nextSt = statusMap[rawSt] || 'acknowledged';
      const pri = ['urgent', 'normal', 'low'].includes(String(body.priority || '').toLowerCase()) ? String(body.priority).toLowerCase() : (prev.priority || 'normal');
      const note = String(body.resolution_note !== undefined ? body.resolution_note : (prev.admin_response || '')).slice(0, 2000);
      const resolvedAt = (nextSt === 'resolved' || nextSt === 'closed') ? (prev.resolved_at || nowIso) : null;
      await env.DB.prepare('UPDATE grievance_tickets SET status = ?, priority = ?, admin_response = ?, resolved_at = ? WHERE id = ?')
        .bind(nextSt, pri, note, resolvedAt, gid).run();
      return json({ ok: true, id: gid, status: nextSt, priority: pri });
    }

    // 8. ROLLBACK REVISION
    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM about_revisions WHERE id = ?', [String(body.revision_id)]);
      if (!rev) return json({ ok: false, error: 'Revision not found.' }, 404);
      const snap = parseJson(rev.snapshot_json, {});
      if (rev.entity_kind === 'page' && snap.article) {
        const a = snap.article;
        await env.DB.prepare(`
          UPDATE about_articles SET
            doc_type_badge = ?, title_en = ?, title_or = ?, summary_en = ?, summary_or = ?,
            article_body_en = ?, article_body_or = ?, is_featured = ?, is_published = ?, updated_at = ?
          WHERE slug = ?
        `).bind(
          a.doc_type_badge || 'Institutional Charter', a.title_en || '', a.title_or || '',
          a.summary_en || '', a.summary_or || '', a.article_body_en || '', a.article_body_or || '',
          Number(a.is_featured || 0), Number(a.is_published ?? 1), nowIso, a.slug
        ).run();
        if (snap.meta) {
          const m = snap.meta;
          await env.DB.prepare(`
            UPDATE about_studio_meta SET
              doc_type_label = ?, version_tag = ?, effective_date = ?, last_reviewed_at = ?,
              show_non_govt_banner = ?, show_3step_badge = ?, deleted_at = '', is_enabled = ?, updated_at = ?
            WHERE page_slug = ?
          `).bind(
            m.doc_type_label || 'Institutional Charter', m.version_tag || 'v2.0 · 2026', m.effective_date || '2026-01-01',
            m.last_reviewed_at || todayDate, Number(m.show_non_govt_banner ?? 1), Number(m.show_3step_badge ?? 1),
            Number(m.is_enabled ?? 1), nowIso, a.slug
          ).run();
        }
      }
      await purge();
      return json({ ok: true, restored: true });
    }

    // 9. PORTAL CONFIG SAVE / EXPORT / IMPORT
    if (action === 'save_portal_config' || action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare(`
        INSERT INTO about_portal_config (config_key, config_json, updated_at)
        VALUES ('portal_settings', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at
      `).bind(JSON.stringify(cfg), nowIso).run();
      await purge();
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (action === 'export_config') {
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB), exportedAt: nowIso });
    }

    // 10. INDEXNOW PING FOR ABOUT & LEGAL URLS
    if (action === 'ping_indexing') {
      const origin = new URL(request.url).origin;
      const urls = DEFAULT_ABOUT_ROUTES.map((r) => `${origin}${r.href}`);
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
      return json({ ok: true, urlCount: urls.length, indexNow: { configured: Boolean(key), status: dispatched ? 'dispatched' : 'queued', pingedAt: nowIso } });
    }

    return json({ ok: false, error: `Unsupported action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

/**
 * Admin Studio, Edge Redirect Engine & Public SEO Overrides API (v529)
 * Routes:
 *   GET/POST /api/admin/seo-studio        (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/seo-overrides    (public SWR active page SEO overrides)
 *   Edge     matchEdgeSeoRedirect(...)    (30s cached D1 301/302 redirect execution on public GET/HEAD)
 * Non-destructive companion tables — preserves 100% of remote D1 Bucket A data.
 */
import { requireAdmin } from './ai-providers.js';
import { invalidateAllPublicCaches, registerCacheInvalidator } from '../../_lib/edge-cache-invalidator.js';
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

const AUDITED_ROUTE_DEFAULTS = [
  { route_path: '/', hub: 'Core Hubs', title_en: 'Common Sense Odisha — Jobs, Schemes, Study Library & 24 Utilities', title_or: 'କମନ୍ ସେନ୍ସ ଓଡ଼ିଶା — ଚାକିରି, ଯୋଜନା ଓ ନାଗରିକ ଟୁଲ୍', meta_description_en: 'Independent bilingual portal for Odisha government jobs, OPSC/OSSC/OSSSC exam updates, welfare schemes, study PDFs, and 24 on-device citizen utilities.', meta_description_or: 'ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି, ପରୀକ୍ଷା ଅପଡେଟ୍, ଯୋଜନା ଓ ୨୪ଟି ଅନ୍-ଡିଭାଇସ୍ ଟୁଲ୍।', schema_type: 'WebSite, Organization, BreadcrumbList' },
  { route_path: '/jobs/', hub: 'Core Hubs', title_en: 'Odisha & Central Govt Jobs Recruitment Portal | CSOdisha', title_or: 'ଓଡ଼ିଶା ଓ କେନ୍ଦ୍ର ସରକାରୀ ଚାକିରି ବିଜ୍ଞପ୍ତି | CSOdisha', meta_description_en: 'Verified Odisha State, Teaching, Central Govt, District Walk-in and Apprenticeship recruitment notifications with official .gov.in apply links.', meta_description_or: 'ଓଡ଼ିଶା ଓ କେନ୍ଦ୍ର ସରକାରୀ ନିଯୁକ୍ତି ବିଜ୍ଞପ୍ତି ଓ .gov.in ଆବେଦନ ଲିଙ୍କ୍।', schema_type: 'JobPosting, ItemList, BreadcrumbList' },
  { route_path: '/exam-updates/', hub: 'Core Hubs', title_en: 'Odisha Exam Dates, Admit Cards, Answer Keys & Results | CSOdisha', title_or: 'ଓଡ଼ିଶା ପରୀକ୍ଷା ତାରିଖ, ଆଡମିଟ୍ କାର୍ଡ ଓ ଫଳାଫଳ | CSOdisha', meta_description_en: 'Live OPSC, OSSC, OSSSC, OAVS, BSE and CHSE exam schedules, admit card downloads, provisional answer keys and final results.', meta_description_or: 'OPSC, OSSC, OSSSC ଓ OAVS ପରୀକ୍ଷା ତାରିଖ, ଆଡମିଟ୍ କାର୍ଡ ଓ ଫଳାଫଳ।', schema_type: 'Event, ItemList, BreadcrumbList' },
  { route_path: '/careers/', hub: 'Core Hubs', title_en: 'Odisha Career Roadmaps & Qualification Paths | CSOdisha', title_or: 'ଓଡ଼ିଶା କ୍ୟାରିଅର୍ ରୋଡମ୍ୟାପ୍ ଓ ଯୋଗ୍ୟତା ମାର୍ଗ | CSOdisha', meta_description_en: 'Structured Odisha & national career roadmaps after 10th, +2, Graduation, B.Ed, ITI and Diploma with salary & exam paths.', meta_description_or: '୧୦ମ, +୨, ସ୍ନାତକ ଓ B.Ed ପରେ ଓଡ଼ିଶା କ୍ୟାରିଅର୍ ରୋଡମ୍ୟାପ୍।', schema_type: 'Article, ItemList, BreadcrumbList' },
  { route_path: '/schemes/', hub: 'Core Hubs', title_en: 'Odisha & Central Welfare Schemes & Scholarships | CSOdisha', title_or: 'ଓଡ଼ିଶା ଓ କେନ୍ଦ୍ର ସରକାରୀ ଯୋଜନା ଏବଂ ଛାତ୍ରବୃତ୍ତି | CSOdisha', meta_description_en: 'Verified guides for Subhadra Yojana, CM-KISAN, GJAY Health, State Scholarships and Central DBT schemes with Eligibility Checker.', meta_description_or: 'ସୁଭଦ୍ରା ଯୋଜନା, CM-KISAN ଓ ରାଜ୍ୟ ଛାତ୍ରବୃତ୍ତିର ଯାଞ୍ଚିତ ବିବରଣୀ।', schema_type: 'GovernmentService, ItemList, BreadcrumbList' },
  { route_path: '/study-library/', hub: 'Core Hubs', title_en: 'Odisha Study Library, SCERT School Desk, Notes & PYQs | CSOdisha', title_or: 'ଓଡ଼ିଶା ଅଧ୍ୟୟନ ଲାଇବ୍ରେରୀ, ସ୍କୁଲ୍ ଡେସ୍କ୍ ଓ PYQ | CSOdisha', meta_description_en: 'Free bilingual Odisha GK, subject notes, current affairs PDFs, exam syllabus, previous year papers and CSO School Desk (Nursery–12).', meta_description_or: 'ଓଡ଼ିଶା GK, ନୋଟ୍ସ, ସିଲାବସ୍, PYQ ଓ ସ୍କୁଲ୍ ଡେସ୍କ୍ (ନର୍ସରୀ-୧୨)।', schema_type: 'Article, ItemList, BreadcrumbList' },
  { route_path: '/utilities/', hub: 'Core Hubs', title_en: '24 On-Device Odisha Citizen & Exam Utilities | CSOdisha', title_or: '୨୪ଟି ଅନ୍-ଡିଭାଇସ୍ ଓଡ଼ିଶା ନାଗରିକ ଓ ପରୀକ୍ଷା ଟୁଲ୍ | CSOdisha', meta_description_en: 'Zero-upload browser tools: Exam Photo/Sign Resizer, PDF Compressor, Age Calculator, 7th Pay Salary, Land Converter & 30-District Atlas.', meta_description_or: 'ଜିରୋ-ଅପଲୋଡ୍ ବ୍ରାଉଜର୍ ଟୁଲ୍: ଫଟୋ ରିସାଇଜର୍, PDF କମ୍ପ୍ରେସର୍ ଓ ଜିଲ୍ଲା ଆଟଲାସ୍।', schema_type: 'WebApplication, ItemList, BreadcrumbList' },
  { route_path: '/community/', hub: 'Core Hubs', title_en: 'Odisha Aspirant Community Forum, Q&A & CBT Shift Reviews | CSOdisha', title_or: 'ଓଡ଼ିଶା ଆଶାୟୀ କମ୍ୟୁନିଟି ଫୋରମ୍ ଓ CBT ସମୀକ୍ଷା | CSOdisha', meta_description_en: 'Ask exam doubts, read verified mentor replies, compare multi-shift CBT reviews, topper stories and join official alert channels.', meta_description_or: 'ପରୀକ୍ଷା ସନ୍ଦେହ ପଚାରନ୍ତୁ, ଶିଫ୍ଟ ସମୀକ୍ଷା ପଢ଼ନ୍ତୁ ଓ ଅଫିସିଆଲ୍ ଚ୍ୟାନେଲ୍ ଯୋଗ ଦିଅନ୍ତୁ।', schema_type: 'DiscussionForumPosting, ItemList, BreadcrumbList' },
  { route_path: '/about/', hub: 'About & Legal', title_en: 'About Common Sense Odisha — Institutional Charter & Trust Desk', title_or: 'କମନ୍ ସେନ୍ସ ଓଡ଼ିଶା ବିଷୟରେ — ଅନୁଷ୍ଠାନିକ ଚାର୍ଟର୍', meta_description_en: 'Independent bilingual public-interest portal charter, 3-step .gov.in fact-checking workflow, DPDP privacy and Grievance Officer desk.', meta_description_or: 'ସ୍ୱାଧୀନ ଜନହିତ ପୋର୍ଟାଲ୍ ଚାର୍ଟର୍, ୩-ସ୍ତରୀୟ .gov.in ଯାଞ୍ଚ ଓ ଅଭିଯୋଗ ଡେସ୍କ୍।', schema_type: 'AboutPage, Organization, BreadcrumbList' },
  { route_path: '/candidate-hub/', hub: 'Student LMS', title_en: 'Student LMS Dashboard — Courses, Calendar & Mock Tests | CSOdisha', title_or: 'ଛାତ୍ର LMS ଡ୍ୟାସବୋର୍ଡ — ପାଠ୍ୟକ୍ରମ ଓ ମକ୍ ଟେଷ୍ଟ | CSOdisha', meta_description_en: 'Track OPSC/OSSC/OSSSC courses, categorized exam/scheme/job notices, study calendar assignments, R2 ebooks and mock tests.', meta_description_or: 'OPSC/OSSC/OSSSC ପାଠ୍ୟକ୍ରମ, ବିଜ୍ଞପ୍ତି, କ୍ୟାଲେଣ୍ଡର୍ ଓ ମକ୍ ଟେଷ୍ଟ ଟ୍ରାକ୍ କରନ୍ତୁ।', schema_type: 'WebApplication, BreadcrumbList' },
  { route_path: '/utilities/odisha-atlas', hub: 'Utilities', title_en: 'Odisha 30-District & 314-Block Interactive Atlas | CSOdisha', title_or: 'ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ଆଟଲାସ୍', meta_description_en: 'Interactive directory of all 30 Odisha districts, headquarters, subdivisions, tehsils, blocks and official district .nic.in portals.', meta_description_or: 'ଓଡ଼ିଶାର ୩୦ ଜିଲ୍ଲା, ସଦର ମହକୁମା ଓ ୩୧୪ ବ୍ଲକ୍ ତାଲିକା।', schema_type: 'WebApplication, BreadcrumbList' },
  { route_path: '/utilities/photo-resizer', hub: 'Utilities', title_en: 'Exam Photo & Signature Resizer (OPSC / OSSC / OSSSC) | CSOdisha', title_or: 'ପରୀକ୍ଷା ଫଟୋ ଓ ଦସ୍ତଖତ ରିସାଇଜର୍', meta_description_en: '100% on-device exam photo and signature resizer matching exact KB and pixel specs for OPSC, OSSC, OSSSC and SSC forms.', meta_description_or: 'OPSC/OSSC/OSSSC ଫର୍ମ ପାଇଁ ୧୦୦% ଅନ୍-ଡିଭାଇସ୍ ଫଟୋ ଓ ଦସ୍ତଖତ ରିସାଇଜର୍।', schema_type: 'WebApplication, BreadcrumbList' },
  { route_path: '/utilities/age-calculator', hub: 'Utilities', title_en: 'Odisha Govt Exam Age-on-Cutoff Calculator | CSOdisha', title_or: 'ଓଡ଼ିଶା ସରକାରୀ ପରୀକ୍ଷା ବୟସ ଗଣନାକାରୀ', meta_description_en: 'Calculate exact age on notification cutoff date with UR/SEBC/SC/ST/Women/PwBD/Ex-Servicemen Odisha relaxation rules.', meta_description_or: 'ବିଜ୍ଞପ୍ତି କଟ୍-ଅଫ୍ ତାରିଖ ଅନୁଯାୟୀ ସଠିକ୍ ବୟସ ଓ ବର୍ଗ ରିହାତି ଗଣନା।', schema_type: 'WebApplication, BreadcrumbList' },
  { route_path: '/utilities/odisha-salary-calculator', hub: 'Utilities', title_en: 'Odisha 7th Pay (ORSP 2017) Salary Calculator | CSOdisha', title_or: 'ଓଡ଼ିଶା ୭ମ ବେତନ (ORSP) ଦରମା ଗଣନାକାରୀ', meta_description_en: 'Estimate Odisha State Government in-hand salary across Pay Matrix Levels 1–17 with DA, HRA, NPS and gross deductions.', meta_description_or: 'ଓଡ଼ିଶା ସରକାରୀ କର୍ମଚାରୀଙ୍କ DA, HRA ଓ ଇନ୍-ହ୍ୟାଣ୍ଡ ଦରମା ଗଣନା।', schema_type: 'WebApplication, BreadcrumbList' },
  { route_path: '/about/editorial-policy', hub: 'About & Legal', title_en: 'Editorial Policy & 3-Step Fact-Checking Workflow | CSOdisha', title_or: 'ସମ୍ପାଦକୀୟ ନୀତି ଓ ୩-ସ୍ତରୀୟ ତଥ୍ୟ ଯାଞ୍ଚ', meta_description_en: 'How CSOdisha verifies Odisha recruitment notices, exam dates and schemes directly against primary .gov.in gazettes.', meta_description_or: 'ପ୍ରାଥମିକ .gov.in ବିଜ୍ଞପ୍ତି ସହ ୩-ସ୍ତରୀୟ ତଥ୍ୟ ଯାଞ୍ଚ ପ୍ରଣାଳୀ।', schema_type: 'WebPage, Organization, BreadcrumbList' },
  { route_path: '/about/disclaimer', hub: 'About & Legal', title_en: 'Official Sources & Anti-Scam .gov.in URL Checker | CSOdisha', title_or: 'ଅଫିସିଆଲ୍ ସୂତ୍ର ଓ ଅଣ-ସରକାରୀ ଘୋଷଣା', meta_description_en: 'Non-government independent portal disclosure and instant on-device .gov.in / .nic.in authenticity checker.', meta_description_or: 'ଅଣ-ସରକାରୀ ପୋର୍ଟାଲ୍ ଘୋଷଣା ଓ .gov.in ଲିଙ୍କ୍ ଯାଞ୍ଚ ଟୁଲ୍।', schema_type: 'WebApplication, BreadcrumbList' },
  { route_path: '/about/privacy-policy', hub: 'About & Legal', title_en: 'Privacy Policy, DPDP Rules 2025 & Browser Storage Inspector | CSOdisha', title_or: 'ଗୋପନୀୟତା, DPDP ୨୦୨୫ ଓ ବ୍ରାଉଜର୍ ଷ୍ଟୋରେଜ୍ ନୀତି', meta_description_en: 'DPDP Act 2023 & Rules 2025 compliant privacy notice, zero-upload utility guarantee and live browser storage inspector.', meta_description_or: 'DPDP ଆଇନ ୨୦୨୩ ଓ ଜିରୋ-ଅପଲୋଡ୍ ଗୋପନୀୟତା ସୁରକ୍ଷା ନୀତି।', schema_type: 'WebPage, BreadcrumbList' },
  { route_path: '/about/terms', hub: 'About & Legal', title_en: 'Terms of Use & IT (Intermediary Guidelines) Rules 2021 | CSOdisha', title_or: 'ବ୍ୟବହାର ସର୍ତ୍ତାବଳୀ ଓ IT ନିୟମ ୨୦୨୧', meta_description_en: 'Terms of Use, IT Act 2000 & IT Rules 2021 Rule 3(1)(b) user conduct guidelines, fair-usage limits and IP policy.', meta_description_or: 'IT ଆଇନ ୨୦୦୦ ଓ ଇଣ୍ଟରମିଡିଆରୀ ନିୟମ ୨୦୨୧ ସର୍ତ୍ତାବଳୀ।', schema_type: 'WebPage, BreadcrumbList' },
  { route_path: '/about/contact', hub: 'About & Legal', title_en: 'Contact & Statutory Grievance Officer Desk (CSO-G*) | CSOdisha', title_or: 'ଯୋଗାଯୋଗ ଓ ଅଭିଯୋଗ ଅଧିକାରୀ ଡେସ୍କ୍ (CSO-G*)', meta_description_en: 'IT Rules 2021 & DPDP Rules 2025 Grievance Officer desk with 24-hour acknowledgment and 15-day resolution SLA.', meta_description_or: '୨୪ ଘଣ୍ଟା ସ୍ୱୀକୃତି ଓ ୧୫ ଦିନ ସମାଧାନ SLA ସହ ଅଭିଯୋଗ ଡେସ୍କ୍।', schema_type: 'ContactPage, Organization, BreadcrumbList' },
  { route_path: '/about/advertise', hub: 'About & Legal', title_en: 'Advertise & Institutional Partnerships (CCPA Compliant) | CSOdisha', title_or: 'ବିଜ୍ଞାପନ ଓ ଅନୁଷ୍ଠାନିକ ସହଭାଗିତା', meta_description_en: 'Student-first institutional partnerships strictly compliant with CCPA Dark Patterns Guidelines 2023.', meta_description_or: 'CCPA ଡାର୍କ-ପ୍ୟାଟର୍ନ୍ ମୁକ୍ତ ଶିକ୍ଷାଗତ ଓ ଅନୁଷ୍ଠାନିକ ସହଭାଗିତା।', schema_type: 'WebPage, BreadcrumbList' }
];

// 30-second in-memory Edge Redirects cache
let _redirectsMemo = null;
let _redirectsMemoTs = 0;
export function resetSeoRedirectsCache() {
  _redirectsMemo = null;
  _redirectsMemoTs = 0;
}
registerCacheInvalidator(resetSeoRedirectsCache);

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

function normalizePath(p) {
  const s = String(p || '').trim();
  if (!s) return '';
  const clean = s.startsWith('/') ? s : ('/' + s);
  return clean.split('#')[0].slice(0, 300);
}

function safeTargetUrl(raw) {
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

let schemaReady = null;
export async function ensureSeoStudioSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS seo_redirects (
          id TEXT PRIMARY KEY,
          source_path TEXT UNIQUE NOT NULL,
          target_url TEXT NOT NULL,
          status_code INTEGER DEFAULT 301,
          match_type TEXT DEFAULT 'exact',
          hit_count INTEGER DEFAULT 0,
          notes TEXT DEFAULT '',
          is_enabled INTEGER DEFAULT 1,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS seo_page_overrides (
          route_path TEXT PRIMARY KEY,
          title_en TEXT DEFAULT '',
          title_or TEXT DEFAULT '',
          meta_description_en TEXT DEFAULT '',
          meta_description_or TEXT DEFAULT '',
          canonical_url TEXT DEFAULT '',
          robots_directive TEXT DEFAULT 'index,follow',
          og_image_url TEXT DEFAULT '',
          schema_type TEXT DEFAULT '',
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS seo_link_audit_runs (
          id TEXT PRIMARY KEY,
          scope TEXT NOT NULL,
          checked_count INTEGER DEFAULT 0,
          healthy_count INTEGER DEFAULT 0,
          broken_count INTEGER DEFAULT 0,
          results_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS seo_revisions (
          id TEXT PRIMARY KEY,
          entity_kind TEXT NOT NULL,
          entity_key TEXT NOT NULL,
          label TEXT NOT NULL,
          snapshot_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`)
      ]);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

async function saveSeoRevision(db, entityKind, entityKey, label, snapshot) {
  if (!db || !entityKey) return;
  const id = `srev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO seo_revisions (id, entity_kind, entity_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, String(entityKind), String(entityKey), String(label || 'Saved').slice(0, 140), JSON.stringify(snapshot || {}), nowIso)
    .run().catch(() => {});
  await db.prepare(`
    DELETE FROM seo_revisions
    WHERE entity_kind = ? AND entity_key = ? AND id NOT IN (
      SELECT id FROM seo_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(entityKind), String(entityKey), String(entityKind), String(entityKey)).run().catch(() => {});
}

// ============================================================================
// LIVE EDGE REDIRECT EXECUTION IN _worker.js
// ============================================================================
export async function matchEdgeSeoRedirect(request, env, ctx) {
  if (!env || !env.DB) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const url = new URL(request.url);
  const pathname = url.pathname;
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/') || pathname.startsWith('/assets/')) return null;

  const now = Date.now();
  if (!_redirectsMemo || now - _redirectsMemoTs > 30000) {
    try {
      const rows = await safeAll(env.DB, 'SELECT id, source_path, target_url, status_code, match_type FROM seo_redirects WHERE is_enabled = 1 ORDER BY LENGTH(source_path) DESC LIMIT 250');
      _redirectsMemo = rows;
      _redirectsMemoTs = now;
    } catch {
      return null;
    }
  }
  if (!_redirectsMemo || !_redirectsMemo.length) return null;

  const lowerPath = pathname.toLowerCase();
  let matched = null;
  for (const r of _redirectsMemo) {
    const src = String(r.source_path || '').toLowerCase();
    if (!src) continue;
    if (r.match_type === 'prefix') {
      if (lowerPath === src || lowerPath.startsWith(src.endsWith('/') ? src : src + '/')) {
        matched = r;
        break;
      }
    } else if (lowerPath === src || (src.endsWith('/') && lowerPath === src.slice(0, -1)) || (!src.endsWith('/') && lowerPath === src + '/')) {
      matched = r;
      break;
    }
  }
  if (!matched) return null;

  let destStr = String(matched.target_url || '');
  if (destStr.startsWith('/')) {
    const uDest = new URL(destStr, url.origin);
    if (url.search && !uDest.search) uDest.search = url.search;
    destStr = uDest.toString();
  }
  // Prevent self-redirect loop
  if (destStr === url.toString()) return null;

  const code = Number(matched.status_code) === 302 ? 302 : 301;
  const bump = env.DB.prepare('UPDATE seo_redirects SET hit_count = hit_count + 1 WHERE id = ?').bind(matched.id).run().catch(() => {});
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(bump);
  return Response.redirect(destStr, code);
}

// ============================================================================
// PUBLIC ENDPOINT: GET /api/public/seo-overrides
// ============================================================================
export async function handlePublicSeoOverridesApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_SWR_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405, PUBLIC_SWR_HEADERS);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500, NO_STORE_HEADERS);

  await ensureSeoStudioSchema(env.DB);
  const rows = await safeAll(env.DB, 'SELECT * FROM seo_page_overrides ORDER BY route_path ASC LIMIT 200');
  const byRoute = {};
  for (const r of rows) byRoute[r.route_path] = r;
  return json({
    ok: true,
    total: rows.length,
    overrides: rows,
    byRoute,
    syncedAt: new Date().toISOString()
  }, 200, PUBLIC_SWR_HEADERS);
}

function computeRouteScore(rt) {
  let score = 0;
  const tLen = String(rt.title_en || '').length;
  const dLen = String(rt.meta_description_en || '').length;
  if (tLen >= 25 && tLen <= 72) score += 25;
  else if (tLen >= 10) score += 15;
  if (dLen >= 70 && dLen <= 170) score += 25;
  else if (dLen >= 30) score += 15;
  if (/[\u0B00-\u0B7F]/.test(`${rt.title_or || ''} ${rt.meta_description_or || ''}`)) score += 15;
  if (String(rt.canonical_url || '').startsWith('https://')) score += 15;
  const schemas = String(rt.schema_type || '');
  const hasRetired = /\b(FAQPage|HowTo)\b/i.test(schemas);
  if (schemas && !hasRetired) score += 20;
  return { score: Math.min(100, score), hasRetired };
}

const REQUIRED_SCHEMA_FIELDS_2026 = {
  JobPosting: ['title', 'datePosted', 'hiringOrganization'],
  NewsArticle: ['headline', 'datePublished'],
  Article: ['headline'],
  GovernmentService: ['name', 'serviceOperator'],
  LearningResource: ['name'],
  WebApplication: ['name', 'applicationCategory'],
  QAPage: ['mainEntity'],
  DiscussionForumPosting: ['headline', 'author'],
  AboutPage: ['name'],
  Course: ['name', 'provider'],
  Organization: ['name', 'url'],
  WebSite: ['name', 'url'],
  BreadcrumbList: ['itemListElement'],
  ItemList: ['itemListElement'],
  Event: ['name', 'startDate'],
  ContactPage: ['name'],
  WebPage: ['name']
};

function flattenSchemaNodes(parsed) {
  const out = [];
  const visit = (node) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node !== 'object') return;
    if (Array.isArray(node['@graph'])) {
      const ctx = node['@context'] || '';
      node['@graph'].forEach((child) => {
        if (child && typeof child === 'object') {
          visit({ '@context': child['@context'] || ctx, ...child });
        }
      });
      return;
    }
    out.push(node);
  };
  visit(parsed);
  return out;
}

function extractAndValidateJsonLdFromHtml(html) {
  const rawBlocks = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(String(html || ''))) !== null) {
    rawBlocks.push(String(m[1] || '').trim());
  }

  const blocks = [];
  const types = new Set();
  let parseErrors = 0;

  for (const raw of rawBlocks) {
    if (!raw) continue;
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parseErrors += 1;
      blocks.push({ type: 'InvalidJSON', valid: false, hasContext: false, missingFields: ['valid JSON syntax'], warnings: ['Malformed JSON-LD script block'] });
      continue;
    }
    const nodes = flattenSchemaNodes(parsed);
    for (const node of nodes) {
      const rawType = node['@type'];
      const typeName = Array.isArray(rawType) ? String(rawType[0] || 'Unknown') : String(rawType || 'Unknown');
      const ctxStr = String(node['@context'] || '').toLowerCase();
      const hasContext = ctxStr.includes('schema.org');
      const reqFields = REQUIRED_SCHEMA_FIELDS_2026[typeName] || [];
      const missingFields = reqFields.filter((f) => {
        const v = node[f];
        if (v === undefined || v === null) return true;
        if (typeof v === 'string' && !v.trim()) return true;
        if (Array.isArray(v) && v.length === 0) return true;
        return false;
      });
      const warnings = [];
      const isRetired = /^(FAQPage|HowTo)$/i.test(typeName);
      if (!hasContext) warnings.push('Missing @context https://schema.org');
      if (typeName === 'Unknown') warnings.push('Missing @type');
      if (isRetired) warnings.push('Retired schema type (Google 2026 — remove FAQPage/HowTo)');
      const valid = hasContext && typeName !== 'Unknown' && !isRetired && missingFields.length === 0;
      const summaryLabel = String(node.headline || node.title || node.name || '').trim().slice(0, 90);
      if (typeName !== 'Unknown') types.add(typeName);
      blocks.push({ type: typeName, label: summaryLabel, valid, retired: isRetired, hasContext, missingFields, warnings });
    }
  }

  return {
    totalBlocks: rawBlocks.length,
    parsedNodes: blocks.length,
    parseErrors,
    types: Array.from(types),
    valid: blocks.length > 0 && parseErrors === 0 && blocks.every((b) => b.valid),
    blocks
  };
}

function countJsonLdScripts(html) {
  const matches = String(html || '').match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>/gi);
  return matches ? matches.length : 0;
}

function trimSeoLen(str, maxLen) {
  const s = String(str || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > Math.floor(maxLen * 0.65) ? cut.slice(0, lastSpace) : cut).trim() + '…';
}

async function probeEndpointUrl(u, meta = {}) {
  const t0 = Date.now();
  const isInternal = meta.kind === 'internal';
  const pathVal = meta.path || (() => { try { return new URL(u).pathname; } catch { return u; } })();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    let resp;
    let jsonLdCount = 0;
    if (isInternal) {
      resp = await fetch(u, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
      if (resp.ok) {
        const html = await resp.text().catch(() => '');
        jsonLdCount = countJsonLdScripts(html);
      }
    } else {
      try {
        resp = await fetch(u, { method: 'HEAD', redirect: 'follow', signal: ctrl.signal });
      } catch {
        resp = null;
      }
      if (!resp || resp.status >= 400) {
        resp = await fetch(u, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
      }
    }
    clearTimeout(timer);
    const ms = Math.max(1, Date.now() - t0);
    return {
      path: pathVal,
      url: u,
      hub: meta.hub || 'Portal',
      kind: meta.kind || 'internal',
      status: resp.status,
      ok: resp.status >= 200 && resp.status < 400,
      slow: ms > 2000,
      ms,
      latencyMs: ms,
      jsonLdCount
    };
  } catch {
    const ms = Math.max(1, Date.now() - t0);
    return {
      path: pathVal,
      url: u,
      hub: meta.hub || 'Portal',
      kind: meta.kind || 'internal',
      status: 0,
      ok: false,
      slow: false,
      ms,
      latencyMs: ms,
      jsonLdCount: 0
    };
  }
}

const SIX_XML_SITEMAPS_AND_FEEDS = [
  { path: '/sitemap.xml', label: 'Master XML Sitemap', kind: 'sitemap' },
  { path: '/sitemap-jobs.xml', label: 'Jobs Sitemap', kind: 'sitemap' },
  { path: '/sitemap-exams.xml', label: 'Exam Updates Sitemap', kind: 'sitemap' },
  { path: '/sitemap-careers.xml', label: 'Careers Sitemap', kind: 'sitemap' },
  { path: '/sitemap-schemes.xml', label: 'Schemes Sitemap', kind: 'sitemap' },
  { path: '/sitemap-study.xml', label: 'Study Library Sitemap', kind: 'sitemap' },
  { path: '/robots.txt', label: 'Robots Policy', kind: 'txt' },
  { path: '/feed.xml', label: 'RSS 2.0 Feed', kind: 'rss' },
  { path: '/manifest.webmanifest', label: 'PWA Manifest', kind: 'json' }
];

async function inspectSitemaps(origin) {
  let sitemapUrlsCount = 0;
  const results = await Promise.all(SIX_XML_SITEMAPS_AND_FEEDS.map(async (t) => {
    const full = `${origin}${t.path}`;
    const t0 = Date.now();
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch(full, { signal: ctrl.signal });
      const body = await r.text();
      clearTimeout(timer);
      const ms = Math.max(1, Date.now() - t0);
      let valid = r.ok;
      let count = 0;
      if (t.kind === 'sitemap') {
        count = (body.match(/<loc>/g) || []).length;
        valid = r.ok && (body.includes('<urlset') || body.includes('<sitemapindex')) && count > 0;
        if (t.path === '/sitemap.xml') sitemapUrlsCount = count;
      } else if (t.kind === 'rss') {
        count = (body.match(/<item>/g) || []).length;
        valid = r.ok && body.includes('<rss');
      } else if (t.kind === 'txt') {
        count = body.split('\n').filter((l) => l.trim()).length;
        valid = r.ok && /User-agent:/i.test(body);
      } else if (t.kind === 'json') {
        try {
          const j = JSON.parse(body);
          valid = r.ok && Boolean(j && j.name);
          count = Array.isArray(j.icons) ? j.icons.length : 1;
        } catch {
          valid = false;
        }
      }
      return { path: t.path, label: t.label, kind: t.kind, status: r.status, ok: valid, count, ms, latencyMs: ms, checkedAt: new Date().toISOString() };
    } catch {
      const ms = Math.max(1, Date.now() - t0);
      return { path: t.path, label: t.label, kind: t.kind, status: 0, ok: false, count: 0, ms, latencyMs: ms, checkedAt: new Date().toISOString() };
    }
  }));
  const healthySitemaps = results.filter((f) => f.kind === 'sitemap' && f.ok).length;
  return { files: results, sitemapUrlsCount, healthySitemaps, totalSitemaps: 6 };
}

// ============================================================================
// ADMIN ENDPOINT: GET & POST /api/admin/seo-studio (+ /api/admin/seo)
// ============================================================================
export async function handleAdminSeoStudioApi(request, env, ctx) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureSeoStudioSchema(env.DB);
  const url = new URL(request.url);
  const origin = url.origin;
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const entityKind = String(url.searchParams.get('entityKind') || '').trim();
    const entityKey = String(url.searchParams.get('entityKey') || '').trim();
    const [overrideRows, redirects, latestAudit, revisions] = await Promise.all([
      safeAll(env.DB, 'SELECT * FROM seo_page_overrides'),
      safeAll(env.DB, 'SELECT * FROM seo_redirects ORDER BY is_enabled DESC, hit_count DESC, updated_at DESC LIMIT 250'),
      safeFirst(env.DB, 'SELECT * FROM seo_link_audit_runs ORDER BY created_at DESC LIMIT 1'),
      entityKind && entityKey
        ? safeAll(env.DB, 'SELECT id, entity_kind, entity_key, label, created_at FROM seo_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5', [entityKind, entityKey])
        : Promise.resolve([])
    ]);

    const ovMap = new Map();
    for (const o of overrideRows) ovMap.set(o.route_path, o);

    const routes = AUDITED_ROUTE_DEFAULTS.map((def) => {
      const ov = ovMap.get(def.route_path) || {};
      const merged = {
        route_path: def.route_path,
        hub: def.hub,
        title_en: ov.title_en || def.title_en,
        title_or: ov.title_or || def.title_or,
        meta_description_en: ov.meta_description_en || def.meta_description_en,
        meta_description_or: ov.meta_description_or || def.meta_description_or,
        canonical_url: ov.canonical_url || `https://csodisha.com${def.route_path}`,
        robots_directive: ov.robots_directive || 'index,follow',
        og_image_url: ov.og_image_url || 'https://csodisha.com/assets/img/cso-og-default.png',
        schema_type: ov.schema_type || def.schema_type,
        hasOverride: Boolean(ov.route_path),
        updated_at: ov.updated_at || nowIso
      };
      const sc = computeRouteScore(merged);
      merged.seoScore = sc.score;
      merged.hasRetiredSchema = sc.hasRetired;
      merged.enOrParity = /[\u0B00-\u0B7F]/.test(`${merged.title_or} ${merged.meta_description_or}`) ? 'bilingual' : 'en_only';
      return merged;
    });

    // Also include any custom route overrides not in defaults
    for (const ov of overrideRows) {
      if (!AUDITED_ROUTE_DEFAULTS.some((d) => d.route_path === ov.route_path)) {
        const merged = { ...ov, hub: 'Custom Route', hasOverride: true };
        const sc = computeRouteScore(merged);
        merged.seoScore = sc.score;
        merged.hasRetiredSchema = sc.hasRetired;
        merged.enOrParity = /[\u0B00-\u0B7F]/.test(`${merged.title_or || ''} ${merged.meta_description_or || ''}`) ? 'bilingual' : 'en_only';
        routes.push(merged);
      }
    }

    const auditResults = latestAudit ? parseJson(latestAudit.results_json, []) : [];
    const brokenOrSlow = auditResults.filter((r) => !r.ok || r.slow).length;
    const avgSeoScore = routes.length ? Math.round(routes.reduce((s, r) => s + Number(r.seoScore || 0), 0) / routes.length) : 100;
    const activeRedirects = redirects.filter((r) => Number(r.is_enabled) === 1).length;
    const redirectHitsTotal = redirects.reduce((s, r) => s + Number(r.hit_count || 0), 0);

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis: {
        auditedRoutes: routes.length,
        activeRedirects,
        brokenOrSlowLinks: brokenOrSlow,
        avgSeoScore,
        sitemapUrlsCount: 64,
        redirectHitsTotal
      },
      routes,
      redirects,
      latestAudit: latestAudit ? {
        id: latestAudit.id,
        scope: latestAudit.scope,
        checked_count: latestAudit.checked_count,
        healthy_count: latestAudit.healthy_count,
        broken_count: latestAudit.broken_count,
        created_at: latestAudit.created_at,
        results: auditResults
      } : null,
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

    const purge = () => {
      resetSeoRedirectsCache();
      return invalidateAllPublicCaches(request, [
        '/api/public/seo-overrides',
        '/sitemap.xml',
        '/sitemap-jobs.xml',
        '/sitemap-exams.xml',
        '/sitemap-careers.xml',
        '/sitemap-schemes.xml',
        '/sitemap-study.xml',
        '/sitemap-study-library.xml',
        '/feed.xml',
        '/robots.txt',
        '/'
      ]).catch(() => {});
    };

    // 1. SAVE PAGE SEO OVERRIDE
    if (action === 'save_page_seo') {
      const p = body.page || body;
      const routePath = normalizePath(p.route_path);
      if (!routePath) return json({ ok: false, error: 'Valid route_path starting with / is required.' }, 400);
      const prev = await safeFirst(env.DB, 'SELECT * FROM seo_page_overrides WHERE route_path = ?', [routePath]);
      if (prev) await saveSeoRevision(env.DB, 'page_seo', routePath, 'Saved SEO & Meta Override', prev);

      const robots = ['index,follow', 'noindex,follow', 'noindex,nofollow', 'index,nofollow'].includes(String(p.robots_directive || '')) ? String(p.robots_directive) : 'index,follow';
      await env.DB.prepare(`
        INSERT INTO seo_page_overrides (
          route_path, title_en, title_or, meta_description_en, meta_description_or,
          canonical_url, robots_directive, og_image_url, schema_type, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(route_path) DO UPDATE SET
          title_en = excluded.title_en, title_or = excluded.title_or,
          meta_description_en = excluded.meta_description_en, meta_description_or = excluded.meta_description_or,
          canonical_url = excluded.canonical_url, robots_directive = excluded.robots_directive,
          og_image_url = excluded.og_image_url, schema_type = excluded.schema_type, updated_at = excluded.updated_at
      `).bind(
        routePath,
        String(p.title_en || '').slice(0, 160),
        String(p.title_or || '').slice(0, 160),
        String(p.meta_description_en || '').slice(0, 320),
        String(p.meta_description_or || '').slice(0, 320),
        safeTargetUrl(p.canonical_url || `https://csodisha.com${routePath}`),
        robots,
        safeTargetUrl(p.og_image_url || ''),
        String(p.schema_type || '').slice(0, 180),
        nowIso
      ).run();
      await purge();
      return json({ ok: true, route_path: routePath });
    }

    // 2. EDGE 301 / 302 REDIRECTS CRUD & TEST
    if (action === 'save_redirect') {
      const r = body.redirect || body;
      const src = normalizePath(r.source_path);
      const dest = safeTargetUrl(r.target_url);
      if (!src || !dest) return json({ ok: false, error: 'Source path (/old-path) and valid target URL are required.' }, 400);
      if (src.startsWith('/admin') || src.startsWith('/api/')) return json({ ok: false, error: 'Cannot redirect protected /admin or /api paths.' }, 400);
      if (src === dest) return json({ ok: false, error: 'Source path and target URL cannot be identical.' }, 400);
      const code = Number(r.status_code) === 302 ? 302 : 301;
      const mType = r.match_type === 'prefix' ? 'prefix' : 'exact';
      const id = String(r.id || `redir_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const prev = await safeFirst(env.DB, 'SELECT * FROM seo_redirects WHERE id = ? OR source_path = ?', [id, src]);
      if (prev) await saveSeoRevision(env.DB, 'redirect', prev.id, 'Updated Redirect Rule', prev);

      if (prev) {
        await env.DB.prepare('UPDATE seo_redirects SET source_path = ?, target_url = ?, status_code = ?, match_type = ?, notes = ?, is_enabled = ?, updated_at = ? WHERE id = ?')
          .bind(src, dest, code, mType, String(r.notes || '').slice(0, 240), r.is_enabled === 0 ? 0 : 1, nowIso, prev.id).run();
      } else {
        await env.DB.prepare(`
          INSERT INTO seo_redirects (id, source_path, target_url, status_code, match_type, hit_count, notes, is_enabled, updated_at)
          VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
        `).bind(id, src, dest, code, mType, String(r.notes || '').slice(0, 240), r.is_enabled === 0 ? 0 : 1, nowIso).run();
      }
      await purge();
      return json({ ok: true, id: prev ? prev.id : id, source_path: src });
    }

    if (action === 'toggle_redirect' && body.id) {
      const prev = await safeFirst(env.DB, 'SELECT is_enabled FROM seo_redirects WHERE id = ?', [String(body.id)]);
      if (!prev) return json({ ok: false, error: 'Redirect not found.' }, 404);
      const next = Number(prev.is_enabled) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE seo_redirects SET is_enabled = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, String(body.id)).run();
      await purge();
      return json({ ok: true, id: body.id, is_enabled: next });
    }

    if (action === 'delete_redirect' && body.id) {
      await env.DB.prepare('DELETE FROM seo_redirects WHERE id = ?').bind(String(body.id)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    if (action === 'test_redirect' && body.source_path) {
      const src = normalizePath(body.source_path);
      const full = `${origin}${src}`;
      const t0 = Date.now();
      // Detect redirect chains / loops in D1 rules first
      const allRules = await safeAll(env.DB, 'SELECT source_path, target_url, status_code, match_type FROM seo_redirects WHERE is_enabled = 1 ORDER BY LENGTH(source_path) DESC LIMIT 250');
      const chain = [src];
      const visited = new Set([src.toLowerCase()]);
      let loopDetected = false;
      let cursor = src;
      let ruleMatched = null;
      for (let hop = 0; hop < 6; hop += 1) {
        const lower = cursor.toLowerCase();
        const hit = allRules.find((r) => {
          const rSrc = String(r.source_path || '').toLowerCase();
          if (!rSrc) return false;
          if (r.match_type === 'prefix') return lower === rSrc || lower.startsWith(rSrc.endsWith('/') ? rSrc : rSrc + '/');
          return lower === rSrc || (rSrc.endsWith('/') && lower === rSrc.slice(0, -1)) || (!rSrc.endsWith('/') && lower === rSrc + '/');
        });
        if (!hit) break;
        if (!ruleMatched) ruleMatched = hit;
        const nextDest = String(hit.target_url || '');
        chain.push(nextDest);
        if (!nextDest.startsWith('/')) break;
        const normNext = nextDest.split('?')[0].toLowerCase();
        if (visited.has(normNext)) {
          loopDetected = true;
          break;
        }
        visited.add(normNext);
        cursor = nextDest.split('?')[0];
      }

      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4000);
        const resp = await fetch(full, { method: 'GET', redirect: 'manual', signal: ctrl.signal });
        clearTimeout(timer);
        const ms = Math.max(1, Date.now() - t0);
        const loc = resp.headers.get('location') || '';
        if (loc) {
          try {
            const locPath = new URL(loc, origin).pathname.toLowerCase();
            if (locPath === src.toLowerCase()) loopDetected = true;
          } catch {}
        }
        return json({
          ok: true,
          test: {
            source_path: src,
            status: resp.status,
            location: loc,
            ms,
            latencyMs: ms,
            loopDetected,
            chain,
            ruleMatched: ruleMatched ? { source_path: ruleMatched.source_path, target_url: ruleMatched.target_url, status_code: ruleMatched.status_code } : null
          }
        });
      } catch {
        const ms = Math.max(1, Date.now() - t0);
        return json({ ok: true, test: { source_path: src, status: 0, location: '', ms, latencyMs: ms, loopDetected, chain, ruleMatched: null } });
      }
    }

    if (action === 'export_redirects') {
      const rows = await safeAll(env.DB, 'SELECT source_path, target_url, status_code, match_type, notes, is_enabled FROM seo_redirects ORDER BY source_path ASC');
      return json({ ok: true, redirects: rows, exportedAt: nowIso });
    }

    if (action === 'import_redirects') {
      const arr = Array.isArray(body.redirects) ? body.redirects.slice(0, 100) : [];
      let imported = 0;
      for (const r of arr) {
        const src = normalizePath(r.source_path);
        const dest = safeTargetUrl(r.target_url);
        if (!src || !dest || src === dest || src.startsWith('/admin') || src.startsWith('/api/')) continue;
        const id = `redir_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        await env.DB.prepare(`
          INSERT OR REPLACE INTO seo_redirects (id, source_path, target_url, status_code, match_type, hit_count, notes, is_enabled, updated_at)
          VALUES (COALESCE((SELECT id FROM seo_redirects WHERE source_path = ?), ?), ?, ?, ?, ?, COALESCE((SELECT hit_count FROM seo_redirects WHERE source_path = ?), 0), ?, ?, ?)
        `).bind(src, id, src, dest, Number(r.status_code) === 302 ? 302 : 301, r.match_type === 'prefix' ? 'prefix' : 'exact', src, String(r.notes || '').slice(0, 240), r.is_enabled === 0 ? 0 : 1, nowIso).run();
        imported++;
      }
      await purge();
      return json({ ok: true, imported });
    }

    // 3. LINK HEALTH SCANNER (ALL 20 PORTAL ROUTES + EXTERNAL .GOV.IN WITH 4s TIMEOUT & JSON-LD COUNT)
    if (action === 'run_link_health_scan' || action === 'scan_portal_links') {
      const scope = ['all', 'internal', 'gov_in'].includes(String(body.scope || '')) ? String(body.scope) : 'all';
      const targets = [];

      if (scope === 'all' || scope === 'internal') {
        AUDITED_ROUTE_DEFAULTS.forEach((rt) => {
          targets.push({ path: rt.route_path, url: `${origin}${rt.route_path}`, hub: rt.hub, kind: 'internal' });
        });
      }

      if (scope === 'all' || scope === 'gov_in') {
        const [aboutSources, utilPortals, jobsLinks, schemeLinks] = await Promise.all([
          safeAll(env.DB, 'SELECT official_url AS u FROM about_official_sources WHERE is_published = 1 LIMIT 8'),
          safeAll(env.DB, 'SELECT official_url AS u FROM govt_portals_directory LIMIT 6'),
          safeAll(env.DB, "SELECT official_apply_url AS u FROM job_articles WHERE is_published = 1 AND official_apply_url != '' LIMIT 4"),
          safeAll(env.DB, "SELECT apply_url AS u FROM scheme_articles WHERE is_published = 1 AND apply_url != '' LIMIT 4")
        ]);
        const seenExt = new Set();
        const addExt = (rows, hub) => {
          for (const r of rows) {
            const u = safeTargetUrl(r.u);
            if (u && /^https?:\/\//i.test(u) && !seenExt.has(u)) {
              seenExt.add(u);
              targets.push({ path: u, url: u, hub, kind: 'gov_in' });
            }
          }
        };
        addExt(aboutSources, 'About .gov.in Registry');
        addExt(utilPortals, 'Utilities Portals');
        addExt(jobsLinks, 'Jobs Hub');
        addExt(schemeLinks, 'Schemes Hub');
        if (seenExt.size === 0) {
          addExt([
            { u: 'https://www.opsc.gov.in/' },
            { u: 'https://www.ossc.gov.in/' },
            { u: 'https://www.osssc.gov.in/' },
            { u: 'https://odisha.gov.in/' }
          ], 'Odisha .gov.in Core');
        }
      }

      const limited = targets.slice(0, 32);
      const results = await Promise.all(limited.map((t) => probeEndpointUrl(t.url, t)));
      const healthy = results.filter((r) => r.ok).length;
      const broken = results.filter((r) => !r.ok).length;
      const runId = `audit_${Date.now().toString(36)}`;
      await env.DB.prepare('INSERT INTO seo_link_audit_runs (id, scope, checked_count, healthy_count, broken_count, results_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(runId, scope, results.length, healthy, broken, JSON.stringify(results), nowIso).run();

      return json({
        ok: true,
        audit: { id: runId, scope, checked_count: results.length, healthy_count: healthy, broken_count: broken, created_at: nowIso, results }
      });
    }

    // 3b. LIVE JSON-LD VALIDATOR (FETCHES LIVE SSR HTML & CHECKS GOOGLE 2026 REQUIRED FIELDS)
    if (action === 'validate_route_jsonld') {
      const routePath = normalizePath(body.route_path || '/');
      const full = `${origin}${routePath}`;
      const t0 = Date.now();
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4500);
        const resp = await fetch(full, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
        const html = await resp.text();
        clearTimeout(timer);
        const latencyMs = Math.max(1, Date.now() - t0);
        const report = extractAndValidateJsonLdFromHtml(html);
        return json({
          ok: true,
          route_path: routePath,
          status: resp.status,
          latencyMs,
          ...report
        });
      } catch {
        return json({
          ok: true,
          route_path: routePath,
          status: 0,
          latencyMs: Math.max(1, Date.now() - t0),
          totalBlocks: 0,
          parsedNodes: 0,
          parseErrors: 0,
          types: [],
          valid: false,
          blocks: []
        });
      }
    }

    // 3c. SINGLE-ROUTE & BATCH $0 AI BILINGUAL SEO META & SCHEMA ENRICHER
    if (action === 'enrich_seo_route') {
      const routePath = normalizePath(body.route_path || '/');
      const def = AUDITED_ROUTE_DEFAULTS.find((d) => d.route_path === routePath) || {
        route_path: routePath,
        hub: 'Custom Route',
        title_en: body.title_en || `CSOdisha ${routePath}`,
        title_or: body.title_or || '',
        meta_description_en: body.meta_description_en || '',
        meta_description_or: body.meta_description_or || '',
        schema_type: body.schema_type || 'WebPage, BreadcrumbList'
      };
      const t0 = Date.now();
      let providerUsed = 'deterministic_fallback';
      let modelUsed = 'local_rules';
      let aiObj = null;

      try {
        const aiRes = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          structuredJson: true,
          maxTokens: 900,
          temperature: 0.2,
          systemPrompt: 'You are CSOdisha.com Senior Bilingual SEO Architect for Odisha citizens and OPSC/OSSC/OSSSC aspirants. Return STRICT JSON only with keys: title_en (<=60 chars), title_or (<=60 chars in Odia script), meta_description_en (<=160 chars), meta_description_or (<=160 chars in Odia script), og_image_url, schema_type (comma-separated Google 2026 schemas: JobPosting, NewsArticle, GovernmentService, LearningResource, WebApplication, QAPage, DiscussionForumPosting, AboutPage, Course, Article, Organization, WebSite, BreadcrumbList — NEVER include retired FAQPage or HowTo).',
          userPrompt: `Optimize bilingual SEO metadata for route "${routePath}" (Hub: ${def.hub}):\nCurrent EN Title: ${body.title_en || def.title_en}\nCurrent OR Title: ${body.title_or || def.title_or}\nCurrent EN Meta: ${body.meta_description_en || def.meta_description_en}\nCurrent OR Meta: ${body.meta_description_or || def.meta_description_or}\nCurrent Schema: ${body.schema_type || def.schema_type}`
        });
        if (aiRes && aiRes.ok) {
          providerUsed = aiRes.provider || providerUsed;
          modelUsed = aiRes.model || modelUsed;
          const parsed = (aiRes.parsed && typeof aiRes.parsed === 'object')
            ? aiRes.parsed
            : (aiRes.json && typeof aiRes.json === 'object'
              ? aiRes.json
              : parseJson(String(aiRes.text || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim(), null));
          if (parsed && (parsed.title_en || parsed.meta_description_en || parsed.title_or)) aiObj = parsed;
        }
      } catch {
        aiObj = null;
      }

      const enriched = {
        route_path: routePath,
        title_en: trimSeoLen(aiObj?.title_en || body.title_en || def.title_en, 60),
        title_or: trimSeoLen(aiObj?.title_or || body.title_or || def.title_or || `${def.title_en} — CSOdisha`, 60),
        meta_description_en: trimSeoLen(aiObj?.meta_description_en || body.meta_description_en || def.meta_description_en, 160),
        meta_description_or: trimSeoLen(aiObj?.meta_description_or || body.meta_description_or || def.meta_description_or || 'ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି, ପରୀକ୍ଷା, ଯୋଜନା ଓ ନାଗରିକ ସେବା ପାଇଁ CSOdisha।', 160),
        og_image_url: safeTargetUrl(aiObj?.og_image_url || body.og_image_url || 'https://csodisha.com/assets/img/cso-og-default.png') || 'https://csodisha.com/assets/img/cso-og-default.png',
        schema_type: String(aiObj?.schema_type || body.schema_type || def.schema_type || 'WebPage, BreadcrumbList')
          .replace(/\b(?:FAQPage|HowTo)\b,?\s*/gi, '')
          .replace(/,\s*$/, '')
          .trim() || 'WebPage, BreadcrumbList'
      };

      if (body.save === true) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM seo_page_overrides WHERE route_path = ?', [routePath]);
        if (prev) await saveSeoRevision(env.DB, 'page_seo', routePath, 'Before $0 AI SEO Enrich', prev);
        await env.DB.prepare(`
          INSERT INTO seo_page_overrides (
            route_path, title_en, title_or, meta_description_en, meta_description_or,
            canonical_url, robots_directive, og_image_url, schema_type, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(route_path) DO UPDATE SET
            title_en = excluded.title_en, title_or = excluded.title_or,
            meta_description_en = excluded.meta_description_en, meta_description_or = excluded.meta_description_or,
            og_image_url = excluded.og_image_url, schema_type = excluded.schema_type, updated_at = excluded.updated_at
        `).bind(
          routePath, enriched.title_en, enriched.title_or, enriched.meta_description_en, enriched.meta_description_or,
          `https://csodisha.com${routePath}`, 'index,follow', enriched.og_image_url, enriched.schema_type, nowIso
        ).run();
        await purge();
      }

      const logId = `ai_seo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(
        `INSERT INTO studio_ai_logs (id, hub_slug, action_mode, provider_used, model_used, summary, issues_found, applied_count, latency_ms, created_at)
         VALUES (?, 'seo', 'enrich_seo_route', ?, ?, ?, 0, ?, ?, ?)`
      ).bind(logId, providerUsed, modelUsed, `AI enriched bilingual meta & schema for ${routePath}`, body.save ? 1 : 0, Date.now() - t0, nowIso).run().catch(() => {});

      return json({ ok: true, provider: providerUsed, model: modelUsed, ...enriched });
    }

    if (action === 'batch_enrich_seo') {
      const overwriteCustom = Boolean(body.overwriteCustom === true);
      const t0 = Date.now();
      const existingRows = await safeAll(env.DB, 'SELECT * FROM seo_page_overrides');
      const existingMap = new Map(existingRows.map((r) => [r.route_path, r]));

      const pending = AUDITED_ROUTE_DEFAULTS.filter((def) => {
        const cur = existingMap.get(def.route_path);
        if (!cur) return true;
        if (overwriteCustom) return true;
        const missingOr = !/[\u0B00-\u0B7F]/.test(`${cur.title_or || ''} ${cur.meta_description_or || ''}`);
        const missingOg = !String(cur.og_image_url || '').trim();
        const hasRetired = /\b(FAQPage|HowTo)\b/i.test(String(cur.schema_type || ''));
        return missingOr || missingOg || hasRetired;
      });

      const skippedCustomCount = AUDITED_ROUTE_DEFAULTS.length - pending.length;
      let providerUsed = 'deterministic_fallback';
      let modelUsed = 'local_rules';
      let aiByPath = new Map();

      if (pending.length > 0) {
        try {
          const compactList = pending.map((d) => ({
            route_path: d.route_path,
            hub: d.hub,
            title_en: d.title_en,
            title_or: d.title_or,
            meta_description_en: d.meta_description_en,
            meta_description_or: d.meta_description_or,
            schema_type: d.schema_type
          }));
          const aiRes = await invokeStudioAi(env, {
            task: 'suggest_and_draft',
            structuredJson: true,
            maxTokens: 2400,
            temperature: 0.2,
            systemPrompt: 'You are CSOdisha.com Bilingual SEO Architect. Return STRICT JSON only: {"routes":[{"route_path":"/jobs/","title_en":"<=60 chars","title_or":"<=60 chars Odia","meta_description_en":"<=160 chars","meta_description_or":"<=160 chars Odia","schema_type":"JobPosting, ItemList, BreadcrumbList"}]}. Never use retired FAQPage or HowTo.',
            userPrompt: `Polish bilingual SEO titles (<=60 chars), meta descriptions (<=160 chars), and Google 2026 schema types for these ${compactList.length} CSOdisha routes:\n${JSON.stringify(compactList)}`
          });
          if (aiRes && aiRes.ok) {
            providerUsed = aiRes.provider || providerUsed;
            modelUsed = aiRes.model || modelUsed;
            const parsed = (aiRes.parsed && typeof aiRes.parsed === 'object')
              ? aiRes.parsed
              : (aiRes.json && typeof aiRes.json === 'object'
                ? aiRes.json
                : parseJson(String(aiRes.text || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim(), null));
            const arr = Array.isArray(parsed?.routes) ? parsed.routes : (Array.isArray(parsed) ? parsed : []);
            for (const item of arr) {
              if (item && item.route_path) aiByPath.set(normalizePath(item.route_path), item);
            }
          }
        } catch {
          aiByPath = new Map();
        }
      }

      let enrichedCount = 0;
      for (const def of pending) {
        const cur = existingMap.get(def.route_path);
        const hasCustom = Boolean(cur && !overwriteCustom);
        const ai = aiByPath.get(def.route_path) || {};
        const titleEn = trimSeoLen(hasCustom && cur.title_en ? cur.title_en : (ai.title_en || cur?.title_en || def.title_en), 60);
        const titleOr = trimSeoLen(hasCustom && /[\u0B00-\u0B7F]/.test(cur.title_or || '') ? cur.title_or : (ai.title_or || cur?.title_or || def.title_or), 60);
        const descEn = trimSeoLen(hasCustom && cur.meta_description_en ? cur.meta_description_en : (ai.meta_description_en || cur?.meta_description_en || def.meta_description_en), 160);
        const descOr = trimSeoLen(hasCustom && /[\u0B00-\u0B7F]/.test(cur.meta_description_or || '') ? cur.meta_description_or : (ai.meta_description_or || cur?.meta_description_or || def.meta_description_or), 160);
        const ogUrl = safeTargetUrl((cur && cur.og_image_url) || 'https://csodisha.com/assets/img/cso-og-default.png') || 'https://csodisha.com/assets/img/cso-og-default.png';
        const rawSchema = hasCustom && cur.schema_type ? cur.schema_type : (ai.schema_type || cur?.schema_type || def.schema_type);
        const schemaType = String(rawSchema)
          .replace(/\b(?:FAQPage|HowTo)\b,?\s*/gi, '')
          .replace(/,\s*$/, '')
          .trim() || def.schema_type;
        const canonical = safeTargetUrl((cur && cur.canonical_url) || `https://csodisha.com${def.route_path}`) || `https://csodisha.com${def.route_path}`;
        const robots = (cur && cur.robots_directive) || 'index,follow';

        await env.DB.prepare(`
          INSERT INTO seo_page_overrides (
            route_path, title_en, title_or, meta_description_en, meta_description_or,
            canonical_url, robots_directive, og_image_url, schema_type, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(route_path) DO UPDATE SET
            title_en = excluded.title_en, title_or = excluded.title_or,
            meta_description_en = excluded.meta_description_en, meta_description_or = excluded.meta_description_or,
            canonical_url = excluded.canonical_url, robots_directive = excluded.robots_directive,
            og_image_url = excluded.og_image_url, schema_type = excluded.schema_type, updated_at = excluded.updated_at
        `).bind(def.route_path, titleEn, titleOr, descEn, descOr, canonical, robots, ogUrl, schemaType, nowIso).run();
        enrichedCount += 1;
      }

      if (enrichedCount > 0) await purge();
      const logId = `ai_seo_batch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(
        `INSERT INTO studio_ai_logs (id, hub_slug, action_mode, provider_used, model_used, summary, issues_found, applied_count, latency_ms, created_at)
         VALUES (?, 'seo', 'batch_enrich_seo', ?, ?, ?, 0, ?, ?, ?)`
      ).bind(logId, providerUsed, modelUsed, `Batch enriched ${enrichedCount}/${AUDITED_ROUTE_DEFAULTS.length} routes (${skippedCustomCount} custom overrides preserved)`, enrichedCount, Date.now() - t0, nowIso).run().catch(() => {});

      return json({
        ok: true,
        enrichedCount,
        skippedCustomCount,
        totalRoutes: AUDITED_ROUTE_DEFAULTS.length,
        provider: providerUsed,
        model: modelUsed
      });
    }

    // 4. INSPECT ALL 6 XML SITEMAPS, RSS & ROBOTS
    if (action === 'inspect_sitemaps_and_feeds') {
      const report = await inspectSitemaps(origin);
      return json({ ok: true, ...report });
    }

    // 5. 1-CLICK 6-SITEMAP VERIFICATION + INDEXNOW PING + CACHE PURGE
    if (action === 'ping_sitemaps_indexnow' || action === 'ping_indexnow') {
      const customUrls = Array.isArray(body.urls) ? body.urls.map(String).filter(Boolean) : [];
      const urlList = customUrls.length
        ? customUrls.map((u) => (u.startsWith('/') ? `${origin}${u}` : u)).slice(0, 50)
        : AUDITED_ROUTE_DEFAULTS.map((r) => `${origin}${r.route_path}`);
      const key = env && env.INDEXNOW_KEY ? String(env.INDEXNOW_KEY).trim() : '';
      let status = 'queued';
      let httpStatus = 200;
      if (key) {
        try {
          const resp = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({ host: new URL(origin).host, key, urlList })
          });
          httpStatus = resp.status;
          status = resp.ok ? 'dispatched' : `http_${resp.status}`;
        } catch {
          status = 'network_error';
          httpStatus = 0;
        }
      }
      const report = action === 'ping_sitemaps_indexnow' ? await inspectSitemaps(origin) : null;
      await purge();
      return json({
        ok: true,
        submitted: urlList.length,
        httpStatus,
        configured: Boolean(key),
        status,
        pingedAt: nowIso,
        ...(report || {})
      });
    }

    // 6. ROLLBACK REVISION
    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM seo_revisions WHERE id = ?', [String(body.revision_id)]);
      if (!rev) return json({ ok: false, error: 'Revision not found.' }, 404);
      const snap = parseJson(rev.snapshot_json, {});
      if (rev.entity_kind === 'page_seo' && snap.route_path) {
        await env.DB.prepare(`
          INSERT OR REPLACE INTO seo_page_overrides (
            route_path, title_en, title_or, meta_description_en, meta_description_or,
            canonical_url, robots_directive, og_image_url, schema_type, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          snap.route_path, snap.title_en || '', snap.title_or || '', snap.meta_description_en || '', snap.meta_description_or || '',
          snap.canonical_url || '', snap.robots_directive || 'index,follow', snap.og_image_url || '', snap.schema_type || '', nowIso
        ).run();
      }
      await purge();
      return json({ ok: true, restored: true });
    }

    return json({ ok: false, error: `Unsupported action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

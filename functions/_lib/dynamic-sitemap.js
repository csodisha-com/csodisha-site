/**
 * Common Sense Odisha — Dynamic D1-Backed XML Sitemap & Robots.txt Engine (v393)
 * Serves GET /sitemap.xml (Sitemaps.org 0.9) live from Cloudflare D1:
 *  - Homepage + all operational hubs
 *  - All published `job_articles` -> https://csodisha.com/jobs/<slug>
 *  - All published `informative_guides` -> https://csodisha.com/guides/<slug>
 *  - Zero drafts/unpublished slugs, zero duplicate <loc> entries, ISO 8601 <lastmod>
 *  - Cached at edge (public, max-age=300, s-maxage=900, stale-while-revalidate=3600)
 *    and automatically purged on Admin Studio saves.
 */

import { getStudyHierarchySitemapEntries } from './study-hierarchy-v535.js';

export const SITE_ORIGIN = 'https://csodisha.com';

export const CORE_SITEMAP_HUBS = [
  { path: '/', changefreq: 'hourly', priority: '1.0' },
  { path: '/jobs/', changefreq: 'hourly', priority: '0.95' },
  { path: '/jobs/teaching/', changefreq: 'hourly', priority: '0.90' },
  { path: '/jobs/odisha-govt/', changefreq: 'hourly', priority: '0.90' },
  { path: '/jobs/central-govt/', changefreq: 'hourly', priority: '0.90' },
  { path: '/jobs/district-walkin/', changefreq: 'hourly', priority: '0.90' },
  { path: '/jobs/private/', changefreq: 'daily', priority: '0.85' },
  { path: '/jobs/apprenticeships/', changefreq: 'daily', priority: '0.85' },
  { path: '/careers/', changefreq: 'weekly', priority: '0.85' },
  { path: '/careers/by-qualification/', changefreq: 'weekly', priority: '0.85' },
  { path: '/schemes/', changefreq: 'weekly', priority: '0.85' },
  { path: '/schemes/eligibility-checker/', changefreq: 'weekly', priority: '0.85' },
  { path: '/schemes/scholarship-finder/', changefreq: 'weekly', priority: '0.85' },
  { path: '/study-library/', changefreq: 'daily', priority: '0.90' },
  { path: '/study-library/school/', changefreq: 'weekly', priority: '0.90' },
  { path: '/study-library/notes/', changefreq: 'weekly', priority: '0.85' },
  { path: '/study-library/gk/', changefreq: 'weekly', priority: '0.85' },
  { path: '/study-library/current-affairs/', changefreq: 'daily', priority: '0.90' },
  { path: '/study-library/syllabus/', changefreq: 'weekly', priority: '0.85' },
  { path: '/study-library/pyqs/', changefreq: 'weekly', priority: '0.85' },
  { path: '/study-library/pyq/', changefreq: 'weekly', priority: '0.80' },
  { path: '/study-library/share/', changefreq: 'weekly', priority: '0.80' },
  { path: '/exam-updates/', changefreq: 'daily', priority: '0.95' },
  { path: '/exam-updates/exam-dates/', changefreq: 'daily', priority: '0.90' },
  { path: '/exam-updates/admit-cards/', changefreq: 'daily', priority: '0.90' },
  { path: '/exam-updates/answer-keys/', changefreq: 'daily', priority: '0.90' },
  { path: '/exam-updates/results/', changefreq: 'daily', priority: '0.90' },
  { path: '/utilities/', changefreq: 'weekly', priority: '0.85' },
  { path: '/utilities/odisha-atlas', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/pincode-finder', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/odisha-land-converter', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/photo-resizer', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/passport-photo-sheet', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/pdf-compressor', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/images-to-pdf', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/media-converter', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/document-scanner', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/resume-maker', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/age-calculator', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/negative-marking-calculator', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/cgpa-percentage-converter', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/odisha-salary-calculator', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/pet-physical-checker', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/odia-typing-counter', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/electricity-solar-calculator', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/govt-portals', changefreq: 'weekly', priority: '0.85' },
  { path: '/utilities/edistrict-certificate-helper', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/dbt-ifsc-lookup', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/apaar-abc-id-helper', changefreq: 'monthly', priority: '0.80' },
  { path: '/utilities/calendar', changefreq: 'weekly', priority: '0.85' },
  { path: '/utilities/helplines', changefreq: 'monthly', priority: '0.85' },
  { path: '/utilities/otr-document-checklist', changefreq: 'monthly', priority: '0.80' },
  { path: '/guides/', changefreq: 'daily', priority: '0.90' },
  { path: '/updates/', changefreq: 'hourly', priority: '0.90' },
  { path: '/current-affairs/', changefreq: 'daily', priority: '0.90' },
  { path: '/community/', changefreq: 'daily', priority: '0.85' },
  { path: '/community/join', changefreq: 'weekly', priority: '0.80' },
  { path: '/community/ask-doubt', changefreq: 'daily', priority: '0.85' },
  { path: '/community/exam-reviews', changefreq: 'daily', priority: '0.85' },
  { path: '/community/success-stories', changefreq: 'weekly', priority: '0.80' },
  { path: '/community/report-correction', changefreq: 'monthly', priority: '0.75' },
  { path: '/community/channels', changefreq: 'weekly', priority: '0.80' },
  { path: '/about/', changefreq: 'monthly', priority: '0.85' },
  { path: '/about/editorial-policy', changefreq: 'monthly', priority: '0.80' },
  { path: '/about/disclaimer', changefreq: 'monthly', priority: '0.80' },
  { path: '/about/privacy-policy', changefreq: 'monthly', priority: '0.80' },
  { path: '/about/terms', changefreq: 'monthly', priority: '0.75' },
  { path: '/about/contact', changefreq: 'monthly', priority: '0.85' },
  { path: '/about/advertise', changefreq: 'monthly', priority: '0.75' }
];

function escXml(raw) {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function toIsoLastMod(raw, fallbackIso = '') {
  const s = String(raw || '').trim();
  if (s) {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return s;
    if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s)) return s.replace(' ', 'T') + (s.endsWith('Z') ? '' : 'Z');
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00:00Z`;
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return fallbackIso || new Date().toISOString();
}

export function buildSitemapXmlString({ origin = SITE_ORIGIN, jobRows = [], guideRows = [], examUpdateRows = [], customModuleRows = [], studyHierarchyEntries = [], nowIso = new Date().toISOString() }) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const seen = new Set();
  const entries = [];

  function pushUrl(loc, lastmod, changefreq, priority) {
    const cleanLoc = String(loc || '').trim();
    if (!cleanLoc || seen.has(cleanLoc)) return;
    seen.add(cleanLoc);
    entries.push(
      `  <url>\n` +
      `    <loc>${escXml(cleanLoc)}</loc>\n` +
      `    <lastmod>${escXml(toIsoLastMod(lastmod, nowIso))}</lastmod>\n` +
      `    <changefreq>${escXml(changefreq)}</changefreq>\n` +
      `    <priority>${escXml(priority)}</priority>\n` +
      `  </url>`
    );
  }

  for (const hub of CORE_SITEMAP_HUBS) {
    pushUrl(`${cleanOrigin}${hub.path}`, nowIso, hub.changefreq, hub.priority);
  }

  for (const row of (Array.isArray(jobRows) ? jobRows : [])) {
    if (!row || !row.slug) continue;
    if (row.is_published !== undefined && Number(row.is_published) !== 1) continue;
    const slug = String(row.slug).trim();
    if (!slug) continue;
    const lm = row.updated_at || row.published_at || row.created_at || nowIso;
    pushUrl(`${cleanOrigin}/jobs/${encodeURIComponent(slug)}`, lm, 'daily', '0.85');
  }

  for (const g of (Array.isArray(guideRows) ? guideRows : [])) {
    if (!g || !g.slug) continue;
    if (g.status !== undefined && String(g.status).toLowerCase() !== 'published') continue;
    const slug = String(g.slug).trim();
    if (!slug) continue;
    const lm = g.updated_at || g.published_at || g.created_at || nowIso;
    pushUrl(`${cleanOrigin}/guides/${encodeURIComponent(slug)}`, lm, 'weekly', '0.80');
  }

  for (const m of (Array.isArray(customModuleRows) ? customModuleRows : [])) {
    if (!m || !m.slug) continue;
    const slug = String(m.slug).trim();
    if (!slug) continue;
    const lm = m.updated_at || m.created_at || nowIso;
    pushUrl(`${cleanOrigin}/${encodeURIComponent(slug)}/`, lm, 'weekly', '0.75');
  }

  for (const eu of (Array.isArray(examUpdateRows) ? examUpdateRows : [])) {
    if (!eu || !eu.slug) continue;
    const slug = String(eu.slug).trim();
    if (!slug) continue;
    const lm = eu.updated_at || eu.created_at || nowIso;
    pushUrl(`${cleanOrigin}/exam-updates/${encodeURIComponent(slug)}`, lm, 'daily', '0.85');
  }

  for (const sh of (Array.isArray(studyHierarchyEntries) ? studyHierarchyEntries : [])) {
    if (!sh || !sh.loc) continue;
    pushUrl(sh.loc, sh.lastmod || nowIso, sh.changefreq || 'weekly', sh.priority || '0.84');
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries.join('\n') +
    `\n</urlset>\n`
  );
}

export async function collectLiveSitemapData(env, origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const nowIso = new Date().toISOString();
  let jobRows = [];
  let guideRows = [];
  let examUpdateRows = [];
  let customModuleRows = [];

  if (env && env.DB) {
    const [jobsRes, guidesRes, examRes, modRes] = await Promise.all([
      env.DB.prepare(
        `SELECT slug, updated_at, published_at FROM job_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 2000`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, updated_at, created_at FROM informative_guides WHERE status = 'published' ORDER BY updated_at DESC LIMIT 2000`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, updated_at, created_at FROM exam_updates WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1000`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, updated_at, created_at FROM custom_modules WHERE status = 'published' AND mount_mode = 'standalone' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 500`
      ).all().catch(() => ({ results: [] }))
    ]);
    jobRows = (jobsRes && jobsRes.results) || [];
    guideRows = (guidesRes && guidesRes.results) || [];
    examUpdateRows = (examRes && examRes.results) || [];
    customModuleRows = (modRes && modRes.results) || [];
  }

  const seen = new Set();
  const urls = [];
  let hubsCount = 0;
  let jobsCount = 0;
  let guidesCount = 0;
  let latestLastmod = '';

  function track(loc, lm, bucket) {
    if (!loc || seen.has(loc)) return;
    seen.add(loc);
    urls.push(loc);
    if (bucket === 'hub') hubsCount += 1;
    else if (bucket === 'job') jobsCount += 1;
    else if (bucket === 'guide') guidesCount += 1;
    const iso = toIsoLastMod(lm, nowIso);
    if (!latestLastmod || iso > latestLastmod) latestLastmod = iso;
  }

  for (const hub of CORE_SITEMAP_HUBS) {
    track(`${cleanOrigin}${hub.path}`, nowIso, 'hub');
  }
  for (const row of jobRows) {
    if (!row || !row.slug) continue;
    if (row.is_published !== undefined && Number(row.is_published) !== 1) continue;
    const slug = String(row.slug).trim();
    if (!slug) continue;
    track(`${cleanOrigin}/jobs/${encodeURIComponent(slug)}`, row.updated_at || row.published_at || row.created_at, 'job');
  }
  for (const g of guideRows) {
    if (!g || !g.slug) continue;
    if (g.status !== undefined && String(g.status).toLowerCase() !== 'published') continue;
    const slug = String(g.slug).trim();
    if (!slug) continue;
    track(`${cleanOrigin}/guides/${encodeURIComponent(slug)}`, g.updated_at || g.published_at || g.created_at, 'guide');
  }
  for (const m of customModuleRows) {
    if (!m || !m.slug) continue;
    const slug = String(m.slug).trim();
    if (!slug) continue;
    track(`${cleanOrigin}/${encodeURIComponent(slug)}/`, m.updated_at || m.created_at, 'hub');
  }
  for (const eu of examUpdateRows) {
    if (!eu || !eu.slug) continue;
    const slug = String(eu.slug).trim();
    if (!slug) continue;
    track(`${cleanOrigin}/exam-updates/${encodeURIComponent(slug)}`, eu.updated_at || eu.created_at, 'hub');
  }

  const studyHierarchyEntries = await getStudyHierarchySitemapEntries(env?.DB, cleanOrigin, nowIso).catch(() => []);
  for (const sh of studyHierarchyEntries) {
    if (!sh || !sh.loc) continue;
    track(sh.loc, sh.lastmod || nowIso, 'guide');
  }

  return {
    origin: cleanOrigin,
    nowIso,
    total_urls: urls.length,
    hubs_count: hubsCount,
    jobs_count: jobsCount,
    guides_count: guidesCount,
    latest_lastmod: latestLastmod || nowIso,
    urls,
    jobRows,
    guideRows,
    examUpdateRows,
    customModuleRows,
    studyHierarchyEntries
  };
}

export async function handleDynamicSitemapXml(request, env) {
  const data = await collectLiveSitemapData(env, SITE_ORIGIN);
  const xml = buildSitemapXmlString({
    origin: data.origin,
    jobRows: data.jobRows,
    guideRows: data.guideRows,
    examUpdateRows: data.examUpdateRows,
    customModuleRows: data.customModuleRows,
    studyHierarchyEntries: data.studyHierarchyEntries,
    nowIso: data.nowIso
  });

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function buildSimpleUrlsetXml(entries) {
  const seen = new Set();
  const lines = [];
  for (const e of entries) {
    const loc = String(e.loc || '').trim();
    if (!loc || seen.has(loc)) continue;
    seen.add(loc);
    lines.push(
      `  <url>\n` +
      `    <loc>${escXml(loc)}</loc>\n` +
      `    <lastmod>${escXml(toIsoLastMod(e.lastmod))}</lastmod>\n` +
      `    <changefreq>${escXml(e.changefreq || 'daily')}</changefreq>\n` +
      `    <priority>${escXml(e.priority || '0.85')}</priority>\n` +
      `  </url>`
    );
  }
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    lines.join('\n') +
    `\n</urlset>\n`
  );
}

export async function handleExamsSitemapXml(request, env) {
  const nowIso = new Date().toISOString();
  const entries = [
    { loc: `${SITE_ORIGIN}/exam-updates/`, lastmod: nowIso, changefreq: 'daily', priority: '0.95' },
    { loc: `${SITE_ORIGIN}/exam-updates/exam-dates/`, lastmod: nowIso, changefreq: 'daily', priority: '0.90' },
    { loc: `${SITE_ORIGIN}/exam-updates/admit-cards/`, lastmod: nowIso, changefreq: 'daily', priority: '0.90' },
    { loc: `${SITE_ORIGIN}/exam-updates/answer-keys/`, lastmod: nowIso, changefreq: 'daily', priority: '0.90' },
    { loc: `${SITE_ORIGIN}/exam-updates/results/`, lastmod: nowIso, changefreq: 'daily', priority: '0.90' }
  ];
  if (env && env.DB) {
    const res = await env.DB.prepare(
      `SELECT slug, updated_at, created_at FROM exam_updates WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1000`
    ).all().catch(() => ({ results: [] }));
    for (const row of (res?.results || [])) {
      if (!row || !row.slug) continue;
      entries.push({
        loc: `${SITE_ORIGIN}/exam-updates/${encodeURIComponent(String(row.slug).trim())}`,
        lastmod: row.updated_at || row.created_at || nowIso,
        changefreq: 'daily',
        priority: '0.85'
      });
    }
  }
  return new Response(buildSimpleUrlsetXml(entries), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export async function handleCareersSitemapXml(request, env) {
  const nowIso = new Date().toISOString();
  const entries = [
    { loc: `${SITE_ORIGIN}/careers/`, lastmod: nowIso, changefreq: 'weekly', priority: '0.90' },
    { loc: `${SITE_ORIGIN}/careers/by-qualification/`, lastmod: nowIso, changefreq: 'weekly', priority: '0.85' }
  ];
  if (env && env.DB) {
    const [articlesRes, pathsRes] = await Promise.all([
      env.DB.prepare(
        `SELECT slug, updated_at, created_at FROM careers_articles WHERE status = 'published' OR is_published = 1 ORDER BY updated_at DESC LIMIT 1000`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, updated_at, created_at FROM career_qualification_paths WHERE status = 'published' ORDER BY updated_at DESC LIMIT 500`
      ).all().catch(() => ({ results: [] }))
    ]);
    for (const row of (articlesRes?.results || [])) {
      if (!row || !row.slug) continue;
      entries.push({
        loc: `${SITE_ORIGIN}/careers/${encodeURIComponent(String(row.slug).trim())}`,
        lastmod: row.updated_at || row.created_at || nowIso,
        changefreq: 'weekly',
        priority: '0.82'
      });
    }
    for (const row of (pathsRes?.results || [])) {
      if (!row || !row.slug) continue;
      entries.push({
        loc: `${SITE_ORIGIN}/careers/by-qualification/${encodeURIComponent(String(row.slug).trim())}`,
        lastmod: row.updated_at || row.created_at || nowIso,
        changefreq: 'weekly',
        priority: '0.80'
      });
    }
  }
  return new Response(buildSimpleUrlsetXml(entries), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export function buildRobotsTxtString() {
  return [
    'User-agent: *',
    'Allow: /',
    'Allow: /jobs/',
    'Allow: /careers/',
    'Allow: /schemes/',
    'Allow: /study-library/',
    'Allow: /exam-updates/',
    'Allow: /utilities/',
    'Allow: /guides/',
    'Allow: /updates/',
    'Allow: /current-affairs/',
    'Allow: /community/',
    'Allow: /about/',
    'Disallow: /admin/',
    'Disallow: /student-dashboard/',
    'Disallow: /api/admin/',
    'Disallow: /api/candidate/',
    'Disallow: /api/',
    '',
    'Sitemap: https://csodisha.com/sitemap.xml',
    'Sitemap: https://csodisha.com/sitemap-jobs.xml',
    'Sitemap: https://csodisha.com/sitemap-exams.xml',
    'Sitemap: https://csodisha.com/sitemap-careers.xml',
    'Sitemap: https://csodisha.com/sitemap-schemes.xml',
    'Sitemap: https://csodisha.com/sitemap-study.xml',
    ''
  ].join('\n');
}

export function handleDynamicRobotsTxt() {
  return new Response(buildRobotsTxtString(), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

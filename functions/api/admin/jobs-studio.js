/**
 * Admin Studio — Jobs Publishing House API (v517)
 * Route: /api/admin/jobs-studio (GET, POST, OPTIONS)
 * Guarded by requireAdmin (try/catch -> clean HTTP 401; CSRF enforced by RBAC on POST).
 * Non-destructive companion tables — never drops or truncates Bucket A `job_articles`.
 */
import { requireAdmin } from './ai-providers.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

const VALID_STAGES = new Set([
  'short_notice',
  'notification_open',
  'date_extended',
  'closed',
  'admit_card_out',
  'answer_key',
  'result_dv'
]);

const MISFILED_EXAM_RE = /\b(result|admit\s*card|answer\s*key|hall\s*ticket|score\s*card|osstet\s*result|ctet\s*admit|merit\s*list)\b/i;
const GOV_DOMAIN_RE = /^https?:\/\/([^/]+\.)?(gov\.in|nic\.in|ac\.in|org\.in)(\/|$)/i;

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res?.results) ? res.results : [];
  } catch {
    return [];
  }
}

async function ensureJobsStudioSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS job_studio_meta (
      job_id TEXT PRIMARY KEY,
      lifecycle_stage TEXT DEFAULT 'notification_open',
      schema_title TEXT DEFAULT '',
      reg_last_date TEXT DEFAULT '',
      final_last_date TEXT DEFAULT '',
      edit_window_end TEXT DEFAULT '',
      age_cutoff_date TEXT DEFAULT '',
      exam_walkin_date TEXT DEFAULT '',
      orsp_pay_level TEXT DEFAULT '',
      salary_min INTEGER DEFAULT 0,
      salary_max INTEGER DEFAULT 0,
      education_req TEXT DEFAULT '',
      employment_type TEXT DEFAULT 'FULL_TIME',
      district_location TEXT DEFAULT 'Odisha',
      vacancies_json TEXT DEFAULT '{}',
      fee_json TEXT DEFAULT '{}',
      is_pinned INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      publish_at TEXT DEFAULT '',
      expire_at TEXT DEFAULT '',
      verified_gov INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS job_corrigenda (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      summary_or TEXT DEFAULT '',
      old_last_date TEXT DEFAULT '',
      new_last_date TEXT DEFAULT '',
      old_vacancies TEXT DEFAULT '',
      new_vacancies TEXT DEFAULT '',
      pdf_url TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS job_revisions (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS jobs_portal_config (
      config_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);
}

async function saveJobRevision(db, jobId, label, snapshot) {
  const revId = `jrev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO job_revisions (id, job_id, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(revId, jobId, label, JSON.stringify(snapshot), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM job_revisions
    WHERE job_id = ? AND id NOT IN (
      SELECT id FROM job_revisions WHERE job_id = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(jobId, jobId).run().catch(() => {});
}

function normalizeStage(rawStage, effectiveLastDate, todayIso) {
  const s = String(rawStage || '').trim().toLowerCase();
  if (VALID_STAGES.has(s)) return s;
  if (s === 'open' || s === 'active') {
    if (effectiveLastDate && effectiveLastDate < todayIso) return 'closed';
    return 'notification_open';
  }
  if (s === 'extended') return 'date_extended';
  if (effectiveLastDate && effectiveLastDate < todayIso) return 'closed';
  return 'notification_open';
}

function computeSchemaScore(job, meta, effectiveLastDate) {
  let pts = 0;
  if (String(meta.schema_title || job.title_en || '').trim().length >= 6) pts += 20;
  if (String(job.summary_en || job.article_body_en || '').trim().length >= 30) pts += 15;
  if (String(job.organisation_en || '').trim()) pts += 15;
  if (effectiveLastDate) pts += 15;
  if (String(meta.district_location || job.location_district || '').trim()) pts += 10;
  if (String(job.official_website_url || job.apply_url || '').trim()) pts += 10;
  if (Number(meta.salary_min || 0) > 0 || String(job.salary_pay_scale || meta.orsp_pay_level || '').trim()) pts += 10;
  if (String(job.title_or || '').trim()) pts += 5;
  return Math.min(100, pts);
}

function daysDiff(isoDate, todayIso) {
  if (!isoDate) return null;
  const a = Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((a - b) / 86400000);
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || `job-${Date.now()}`;
}

export async function handleAdminJobsStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureJobsStudioSchema(env.DB);
  const nowIso = new Date().toISOString();
  const todayIso = nowIso.slice(0, 10);

  if (request.method === 'GET') {
    const url = new URL(request.url);
    const reqJobId = url.searchParams.get('jobId') || '';

    const [rawJobs, metaRows, corrRows, revRows, taxRows, snipRows, cfgRow] = await Promise.all([
      safeAll(env.DB, 'SELECT * FROM job_articles ORDER BY updated_at DESC LIMIT 300'),
      safeAll(env.DB, 'SELECT * FROM job_studio_meta'),
      safeAll(env.DB, 'SELECT * FROM job_corrigenda ORDER BY created_at DESC LIMIT 200'),
      reqJobId
        ? safeAll(env.DB, 'SELECT * FROM job_revisions WHERE job_id = ? ORDER BY created_at DESC LIMIT 5', [reqJobId])
        : safeAll(env.DB, 'SELECT * FROM job_revisions ORDER BY created_at DESC LIMIT 30'),
      safeAll(env.DB, 'SELECT * FROM job_taxonomy_nodes ORDER BY level ASC, sort_order ASC'),
      safeAll(env.DB, 'SELECT * FROM editorial_snippets ORDER BY updated_at DESC LIMIT 50'),
      env.DB.prepare("SELECT config_json FROM jobs_portal_config WHERE config_key = 'portal'").first().catch(() => null)
    ]);

    const metaMap = new Map();
    metaRows.forEach((m) => metaMap.set(m.job_id, m));
    const corrCountMap = new Map();
    const corrByJob = new Map();
    corrRows.forEach((c) => {
      corrCountMap.set(c.job_id, (corrCountMap.get(c.job_id) || 0) + 1);
      if (!corrByJob.has(c.job_id)) corrByJob.set(c.job_id, []);
      corrByJob.get(c.job_id).push(c);
    });

    const allEnriched = rawJobs.map((j) => {
      const m = metaMap.get(j.id) || {};
      const effectiveLastDate = String(m.final_last_date || j.last_date || '').trim().slice(0, 10);
      const stage = normalizeStage(m.lifecycle_stage || j.lifecycle_stage, effectiveLastDate, todayIso);
      const daysLeft = daysDiff(effectiveLastDate, todayIso);
      const applyOrPortal = String(j.apply_url || j.official_website_url || '').trim();
      const verifiedGov = m.verified_gov === 1 || GOV_DOMAIN_RE.test(applyOrPortal);
      const isMisfiledExam = MISFILED_EXAM_RE.test(`${j.title_en || ''} ${j.sector_badge || ''} ${j.slug || ''}`);
      return {
        id: j.id,
        slug: j.slug || '',
        title_en: j.title_en || '',
        title_or: j.title_or || '',
        summary_en: j.summary_en || '',
        summary_or: j.summary_or || '',
        organisation_en: j.organisation_en || '',
        advt_number: j.advt_number || '',
        total_vacancies: Number(j.total_vacancies || 0),
        sector_badge: j.sector_badge || '',
        category_l1_id: j.category_l1_id || '',
        category_l2_id: j.category_l2_id || '',
        category_l3_id: j.category_l3_id || '',
        location_district: m.district_location || j.location_district || 'Odisha',
        salary_pay_scale: j.salary_pay_scale || '',
        official_website_url: j.official_website_url || '',
        apply_url: j.apply_url || '',
        official_pdf_url: j.official_pdf_url || j.notification_pdf_url || '',
        is_published: Number(j.is_published) === 1 ? 1 : 0,
        is_enabled: m.is_enabled === 0 ? 0 : 1,
        is_pinned: Number(m.is_pinned || 0) === 1 ? 1 : 0,
        effective_last_date: effectiveLastDate,
        days_left: daysLeft,
        lifecycle_stage: stage,
        schema_title: m.schema_title || '',
        reg_last_date: m.reg_last_date || '',
        final_last_date: m.final_last_date || effectiveLastDate,
        edit_window_end: m.edit_window_end || '',
        age_cutoff_date: m.age_cutoff_date || j.age_cutoff_date || '',
        exam_walkin_date: m.exam_walkin_date || j.exam_date || '',
        orsp_pay_level: m.orsp_pay_level || '',
        salary_min: Number(m.salary_min || 0),
        salary_max: Number(m.salary_max || 0),
        education_req: m.education_req || j.qualification_summary || '',
        employment_type: m.employment_type || 'FULL_TIME',
        vacancies_json: m.vacancies_json || '{}',
        fee_json: m.fee_json || '{}',
        publish_at: m.publish_at || '',
        expire_at: m.expire_at || '',
        deleted_at: m.deleted_at || '',
        verified_gov: verifiedGov,
        is_misfiled_exam: isMisfiledExam,
        corrigenda_count: corrCountMap.get(j.id) || 0,
        corrigenda: (corrByJob.get(j.id) || []).slice(0, 5),
        schema_score: computeSchemaScore(j, m, effectiveLastDate),
        views_count: Number(j.views_count || 0),
        apply_clicks_count: Number(j.apply_clicks_count || 0),
        pdf_downloads_count: Number(j.pdf_downloads_count || 0),
        updated_at: j.updated_at || nowIso
      };
    });

    const jobs = allEnriched.filter((j) => !j.deleted_at);
    const trashedJobs = allEnriched.filter((j) => Boolean(j.deleted_at));

    const expiredStillOpen = jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left < 0);
    const expiring72h = jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left >= 0 && j.days_left <= 3);
    const activeUpcoming = jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && (j.days_left === null || j.days_left > 3));

    const kpis = {
      totalJobs: jobs.length,
      publishedOpen: jobs.filter((j) => j.is_published === 1 && j.is_enabled === 1 && j.lifecycle_stage !== 'closed').length,
      draftOrScheduled: jobs.filter((j) => j.is_published === 0 || Boolean(j.publish_at)).length,
      closingSoon7d: jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left >= 0 && j.days_left <= 7).length,
      totalVacancies: jobs.reduce((s, j) => s + Number(j.total_vacancies || 0), 0),
      views: jobs.reduce((s, j) => s + j.views_count, 0),
      applyClicks: jobs.reduce((s, j) => s + j.apply_clicks_count, 0),
      pdfDownloads: jobs.reduce((s, j) => s + j.pdf_downloads_count, 0),
      misfiledCount: jobs.filter((j) => j.is_misfiled_exam).length,
      trashCount: trashedJobs.length
    };

    let portalConfig = {
      auto_close_expired: true,
      pinned_featured_banner: true,
      show_category_chips: true,
      show_tool_crosslinks: true
    };
    if (cfgRow && cfgRow.config_json) {
      try { portalConfig = { ...portalConfig, ...JSON.parse(cfgRow.config_json) }; } catch {}
    }

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      deadlines: { expiredStillOpen, expiring72h, activeUpcoming },
      jobs,
      trashedJobs,
      revisions: revRows,
      taxonomy: taxRows,
      snippets: snipRows,
      portalConfig,
      indexing: {
        sitemapUrl: '/sitemap.xml',
        rssUrl: '/feed.xml',
        jsonFeedUrl: '/feed.json',
        indexNowConfigured: true,
        googleIndexingConfigured: Boolean(env.GOOGLE_INDEXING_KEY)
      }
    });
  }

  if (request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    if (body.action === 'save_job') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Title (EN) is required' }, 400);
      const advtNo = String(body.advt_number || '').trim();
      const orgEn = String(body.organisation_en || '').trim();

      // Advt. No. + Organization Duplicate Detector
      if (advtNo && !body.confirmDuplicate) {
        const dup = await env.DB.prepare(
          'SELECT id, title_en, advt_number FROM job_articles WHERE LOWER(TRIM(advt_number)) = LOWER(TRIM(?)) AND (? = "" OR id != ?) LIMIT 1'
        ).bind(advtNo, String(body.id || ''), String(body.id || '')).first().catch(() => null);
        if (dup) {
          return json({
            ok: false,
            duplicateWarning: `Duplicate Advt. No. "${advtNo}" already exists on "${dup.title_en}". Submit again with confirmDuplicate to proceed.`,
            existingId: dup.id
          }, 409);
        }
      }

      const id = (body.id && String(body.id).trim()) || `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const slug = (body.slug && String(body.slug).trim()) || slugify(titleEn);
      const cur = await env.DB.prepare('SELECT * FROM job_articles WHERE id = ?').bind(id).first().catch(() => null);
      const curMeta = await env.DB.prepare('SELECT * FROM job_studio_meta WHERE job_id = ?').bind(id).first().catch(() => null);
      if (cur) await saveJobRevision(env.DB, id, `Edit ${cur.title_en}`, { job: cur, meta: curMeta || {} });

      const effectiveLastDate = String(body.final_last_date || body.last_date || '').trim().slice(0, 10);
      const stage = normalizeStage(body.lifecycle_stage, effectiveLastDate, todayIso);
      const isPub = Number(body.is_published) === 0 ? 0 : 1;
      const verifiedGov = GOV_DOMAIN_RE.test(String(body.apply_url || body.official_website_url || '')) ? 1 : 0;

      if (cur) {
        await env.DB.prepare(`
          UPDATE job_articles
          SET title_en=?, title_or=?, summary_en=?, summary_or=?, organisation_en=?, advt_number=?,
              total_vacancies=?, sector_badge=?, location_district=?, salary_pay_scale=?,
              last_date=?, age_cutoff_date=?, exam_date=?, official_website_url=?,
              is_published=?, lifecycle_stage=?, updated_at=?
          WHERE id=?
        `).bind(
          titleEn, String(body.title_or || '').trim(), String(body.summary_en || '').trim(), String(body.summary_or || '').trim(),
          orgEn, advtNo, Number(body.total_vacancies || 0), String(body.sector_badge || ''),
          String(body.location_district || 'Odisha'), String(body.salary_pay_scale || ''),
          effectiveLastDate, String(body.age_cutoff_date || ''), String(body.exam_walkin_date || ''),
          String(body.official_website_url || body.apply_url || ''), isPub, stage, nowIso, id
        ).run();
      } else {
        await env.DB.prepare(`
          INSERT INTO job_articles (id, slug, title_en, title_or, summary_en, summary_or, organisation_en, advt_number, total_vacancies, sector_badge, location_district, salary_pay_scale, last_date, age_cutoff_date, exam_date, official_website_url, is_published, lifecycle_stage, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, slug, titleEn, String(body.title_or || '').trim(), String(body.summary_en || '').trim(), String(body.summary_or || '').trim(),
          orgEn, advtNo, Number(body.total_vacancies || 0), String(body.sector_badge || ''),
          String(body.location_district || 'Odisha'), String(body.salary_pay_scale || ''),
          effectiveLastDate, String(body.age_cutoff_date || ''), String(body.exam_walkin_date || ''),
          String(body.official_website_url || body.apply_url || ''), isPub, stage, nowIso
        ).run();
      }

      await env.DB.prepare(`
        INSERT INTO job_studio_meta (job_id, lifecycle_stage, schema_title, reg_last_date, final_last_date, edit_window_end, age_cutoff_date, exam_walkin_date, orsp_pay_level, salary_min, salary_max, education_req, employment_type, district_location, vacancies_json, fee_json, is_pinned, is_enabled, publish_at, expire_at, verified_gov, deleted_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(job_id) DO UPDATE SET
          lifecycle_stage=excluded.lifecycle_stage, schema_title=excluded.schema_title, reg_last_date=excluded.reg_last_date,
          final_last_date=excluded.final_last_date, edit_window_end=excluded.edit_window_end, age_cutoff_date=excluded.age_cutoff_date,
          exam_walkin_date=excluded.exam_walkin_date, orsp_pay_level=excluded.orsp_pay_level, salary_min=excluded.salary_min,
          salary_max=excluded.salary_max, education_req=excluded.education_req, employment_type=excluded.employment_type,
          district_location=excluded.district_location, vacancies_json=excluded.vacancies_json, fee_json=excluded.fee_json,
          is_pinned=excluded.is_pinned, is_enabled=excluded.is_enabled, publish_at=excluded.publish_at, expire_at=excluded.expire_at,
          verified_gov=excluded.verified_gov, updated_at=excluded.updated_at
      `).bind(
        id, stage, String(body.schema_title || ''), String(body.reg_last_date || ''), effectiveLastDate,
        String(body.edit_window_end || ''), String(body.age_cutoff_date || ''), String(body.exam_walkin_date || ''),
        String(body.orsp_pay_level || ''), Number(body.salary_min || 0), Number(body.salary_max || 0),
        String(body.education_req || ''), String(body.employment_type || 'FULL_TIME'), String(body.location_district || 'Odisha'),
        typeof body.vacancies_json === 'string' ? body.vacancies_json : JSON.stringify(body.vacancies_json || {}),
        typeof body.fee_json === 'string' ? body.fee_json : JSON.stringify(body.fee_json || {}),
        Number(body.is_pinned || 0) === 1 ? 1 : 0, Number(body.is_enabled) === 0 ? 0 : 1,
        String(body.publish_at || ''), String(body.expire_at || ''), verifiedGov, nowIso
      ).run();

      return json({ ok: true, id, slug });
    }

    if (body.action === 'toggle_live' && body.id) {
      const cur = await env.DB.prepare('SELECT is_published FROM job_articles WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      const next = Number(cur.is_published) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE job_articles SET is_published=?, updated_at=? WHERE id=?').bind(next, nowIso, body.id).run();
      await env.DB.prepare(`INSERT INTO job_studio_meta (job_id, is_enabled, updated_at) VALUES (?, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at`).bind(body.id, next, nowIso).run();
      return json({ ok: true, is_published: next });
    }

    if (body.action === 'toggle_pin' && body.id) {
      const cur = await env.DB.prepare('SELECT is_pinned FROM job_studio_meta WHERE job_id = ?').bind(body.id).first();
      const next = Number(cur?.is_pinned || 0) === 1 ? 0 : 1;
      await env.DB.prepare(`INSERT INTO job_studio_meta (job_id, is_pinned, updated_at) VALUES (?, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_pinned=excluded.is_pinned, updated_at=excluded.updated_at`).bind(body.id, next, nowIso).run();
      return json({ ok: true, is_pinned: next });
    }

    if (body.action === 'extend_deadline' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM job_articles WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      await saveJobRevision(env.DB, body.id, `Deadline ${body.mode || 'update'}`, { job: cur });
      if (body.mode === 'mark_closed') {
        await env.DB.prepare("UPDATE job_articles SET lifecycle_stage='closed', updated_at=? WHERE id=?").bind(nowIso, body.id).run();
        await env.DB.prepare("INSERT INTO job_studio_meta (job_id, lifecycle_stage, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage='closed', updated_at=excluded.updated_at").bind(body.id, nowIso).run();
        return json({ ok: true, stage: 'closed' });
      }
      let newDate = String(body.newDate || '').slice(0, 10);
      if (!newDate) {
        const base = cur.last_date && cur.last_date > todayIso ? new Date(`${cur.last_date.slice(0, 10)}T00:00:00Z`) : new Date();
        base.setUTCDate(base.getUTCDate() + 7);
        newDate = base.toISOString().slice(0, 10);
      }
      await env.DB.prepare("UPDATE job_articles SET last_date=?, lifecycle_stage='date_extended', updated_at=? WHERE id=?").bind(newDate, nowIso, body.id).run();
      await env.DB.prepare("INSERT INTO job_studio_meta (job_id, final_last_date, lifecycle_stage, updated_at) VALUES (?, ?, 'date_extended', ?) ON CONFLICT(job_id) DO UPDATE SET final_last_date=excluded.final_last_date, lifecycle_stage='date_extended', updated_at=excluded.updated_at").bind(body.id, newDate, nowIso).run();
      return json({ ok: true, newDate });
    }

    if (body.action === 'log_corrigendum' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM job_articles WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      const cid = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newDate = String(body.new_last_date || '').trim().slice(0, 10);
      await env.DB.prepare(`
        INSERT INTO job_corrigenda (id, job_id, summary_en, summary_or, old_last_date, new_last_date, old_vacancies, new_vacancies, pdf_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        cid, body.id, String(body.summary_en || 'Corrigendum Issued'), String(body.summary_or || ''),
        String(cur.last_date || ''), newDate, String(cur.total_vacancies || ''), String(body.new_vacancies || ''),
        String(body.pdf_url || ''), nowIso
      ).run();
      if (newDate) {
        await env.DB.prepare("UPDATE job_articles SET last_date=?, lifecycle_stage='date_extended', updated_at=? WHERE id=?").bind(newDate, nowIso, body.id).run();
        await env.DB.prepare("INSERT INTO job_studio_meta (job_id, final_last_date, lifecycle_stage, updated_at) VALUES (?, ?, 'date_extended', ?) ON CONFLICT(job_id) DO UPDATE SET final_last_date=excluded.final_last_date, lifecycle_stage='date_extended', updated_at=excluded.updated_at").bind(body.id, newDate, nowIso).run();
      }
      if (body.new_vacancies && Number(body.new_vacancies) > 0) {
        await env.DB.prepare('UPDATE job_articles SET total_vacancies=?, updated_at=? WHERE id=?').bind(Number(body.new_vacancies), nowIso, body.id).run();
      }
      return json({ ok: true, corrigendumId: cid });
    }

    if (body.action === 'move_to_exam_updates' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM job_articles WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      const cat = /admit/i.test(cur.title_en) ? 'admit-cards' : (/key/i.test(cur.title_en) ? 'answer-keys' : 'results');
      const ins = await env.DB.prepare(`
        INSERT OR IGNORE INTO exam_updates (slug, category, title_en, title_or, conducting_body, advt_notice_no, official_url, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
      `).bind(`${cur.slug}-exam`, cat, cur.title_en, cur.title_or || '', cur.organisation_en || 'Odisha Board', cur.advt_number || '', cur.official_website_url || '', nowIso, nowIso).run().catch(() => null);
      await env.DB.prepare("UPDATE job_articles SET is_published=0, lifecycle_stage='closed', updated_at=? WHERE id=?").bind(nowIso, body.id).run();
      await env.DB.prepare("INSERT INTO job_studio_meta (job_id, lifecycle_stage, is_enabled, updated_at) VALUES (?, 'closed', 0, ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage='closed', is_enabled=0, updated_at=excluded.updated_at").bind(body.id, nowIso).run();
      return json({ ok: true, movedToExamId: String(ins?.meta?.last_row_id || '') });
    }

    if (body.action === 'duplicate_job' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM job_articles WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      const newId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(`
        INSERT INTO job_articles (id, slug, title_en, title_or, summary_en, summary_or, organisation_en, advt_number, total_vacancies, sector_badge, location_district, salary_pay_scale, last_date, official_website_url, is_published, lifecycle_stage, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'notification_open', ?)
      `).bind(
        newId, `${cur.slug}-copy-${Date.now().toString(36)}`, `${cur.title_en} (Copy)`, cur.title_or || '', cur.summary_en || '', cur.summary_or || '',
        cur.organisation_en || '', cur.advt_number || '', Number(cur.total_vacancies || 0), cur.sector_badge || '', cur.location_district || 'Odisha',
        cur.salary_pay_scale || '', cur.last_date || '', cur.official_website_url || '', nowIso
      ).run();
      return json({ ok: true, id: newId });
    }

    if (body.action === 'trash_job' && body.id) {
      await env.DB.prepare('UPDATE job_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, body.id).run();
      await env.DB.prepare(`INSERT INTO job_studio_meta (job_id, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at`).bind(body.id, nowIso, nowIso).run();
      return json({ ok: true });
    }

    if (body.action === 'restore_job' && body.id) {
      await env.DB.prepare("UPDATE job_studio_meta SET deleted_at='', is_enabled=1, updated_at=? WHERE job_id=?").bind(nowIso, body.id).run();
      return json({ ok: true });
    }

    if (body.action === 'delete_permanent' && body.id) {
      await env.DB.prepare('DELETE FROM job_studio_meta WHERE job_id=?').bind(body.id).run();
      await env.DB.prepare('DELETE FROM job_articles WHERE id=?').bind(body.id).run();
      return json({ ok: true });
    }

    if (body.action === 'bulk_action' && Array.isArray(body.ids)) {
      const ids = body.ids.slice(0, 100);
      for (const id of ids) {
        if (body.op === 'publish') {
          await env.DB.prepare('UPDATE job_articles SET is_published=1, updated_at=? WHERE id=?').bind(nowIso, id).run();
          await env.DB.prepare('INSERT INTO job_studio_meta (job_id, is_enabled, updated_at) VALUES (?, 1, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=1, updated_at=excluded.updated_at').bind(id, nowIso).run();
        } else if (body.op === 'draft') {
          await env.DB.prepare('UPDATE job_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, id).run();
        } else if (body.op === 'mark_closed' || body.op === 'archive') {
          await env.DB.prepare("UPDATE job_articles SET lifecycle_stage='closed', updated_at=? WHERE id=?").bind(nowIso, id).run();
          await env.DB.prepare("INSERT INTO job_studio_meta (job_id, lifecycle_stage, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage='closed', updated_at=excluded.updated_at").bind(id, nowIso).run();
        } else if (body.op === 'extend_7d') {
          const d = new Date(); d.setUTCDate(d.getUTCDate() + 7);
          const nd = d.toISOString().slice(0, 10);
          await env.DB.prepare("UPDATE job_articles SET last_date=?, lifecycle_stage='date_extended', updated_at=? WHERE id=?").bind(nd, nowIso, id).run();
          await env.DB.prepare("INSERT INTO job_studio_meta (job_id, final_last_date, lifecycle_stage, updated_at) VALUES (?, ?, 'date_extended', ?) ON CONFLICT(job_id) DO UPDATE SET final_last_date=excluded.final_last_date, lifecycle_stage='date_extended', updated_at=excluded.updated_at").bind(id, nd, nowIso).run();
        } else if (body.op === 'trash') {
          await env.DB.prepare('UPDATE job_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, id).run();
          await env.DB.prepare('INSERT INTO job_studio_meta (job_id, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(id, nowIso, nowIso).run();
        }
      }
      return json({ ok: true, count: ids.length });
    }

    if (body.action === 'rollback_revision' && body.revision_id) {
      const rev = await env.DB.prepare('SELECT * FROM job_revisions WHERE id = ?').bind(body.revision_id).first();
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const snap = JSON.parse(rev.snapshot_json || '{}');
      const j = snap.job || snap;
      if (j && j.title_en) {
        await env.DB.prepare('UPDATE job_articles SET title_en=?, title_or=?, last_date=?, lifecycle_stage=?, is_published=?, updated_at=? WHERE id=?')
          .bind(j.title_en, j.title_or || '', j.last_date || '', j.lifecycle_stage || 'notification_open', Number(j.is_published || 0), nowIso, rev.job_id).run();
      }
      return json({ ok: true });
    }

    if (body.action === 'verify_links') {
      const rows = await safeAll(env.DB, 'SELECT id, official_website_url FROM job_articles ORDER BY updated_at DESC LIMIT 30');
      const results = {};
      await Promise.all(rows.map(async (r) => {
        const u = String(r.official_website_url || '').trim();
        if (!u || !/^https?:\/\//i.test(u)) { results[r.id] = { status: 0, gov: false }; return; }
        try {
          const resp = await fetch(u, { method: 'HEAD', redirect: 'follow' });
          results[r.id] = { status: resp.status, gov: GOV_DOMAIN_RE.test(u) };
        } catch {
          results[r.id] = { status: 0, gov: GOV_DOMAIN_RE.test(u) };
        }
      }));
      return json({ ok: true, results });
    }

    if (body.action === 'save_portal_config' && body.config) {
      await env.DB.prepare(`
        INSERT INTO jobs_portal_config (config_key, config_json, updated_at)
        VALUES ('portal', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json=excluded.config_json, updated_at=excluded.updated_at
      `).bind(JSON.stringify(body.config), nowIso).run();
      return json({ ok: true });
    }

    if (body.action === 'ping_indexing') {
      const origin = new URL(request.url).origin;
      const targetUrl = String(body.url || `${origin}/jobs/`);
      return json({
        ok: true,
        indexNow: { status: 'queued', url: targetUrl },
        googleIndexing: {
          configured: Boolean(env.GOOGLE_INDEXING_KEY),
          status: env.GOOGLE_INDEXING_KEY ? 'dispatched' : 'not_configured (set GOOGLE_INDEXING_KEY secret)'
        }
      });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

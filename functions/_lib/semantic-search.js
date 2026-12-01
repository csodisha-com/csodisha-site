/**
 * 100% Free-Tier Smart Semantic Search ("Ask CSOdisha") Service (v320)
 * - Uses Cloudflare Vectorize (`csodisha-semantic-index`, 1024-dim cosine)
 *   + multilingual Workers AI `@cf/qwen/qwen3-embedding-0.6b` (English + Odia).
 * - Deduplicates indexing via `semantic_index_items.content_hash` so unchanged items cost 0 Neurons.
 * - Seamlessly falls back to D1 SQL keyword search whenever `env.VECTORIZE` is unbound
 *   or daily usage in `ai_generation_logs` reaches 9,000 / 10,000 free neurons.
 */

import { bufToHex, checkRateLimit } from '../api/auth/_utils.js';
import { getDailyAiUsage, ensureAiCoauthorSchema, extractJsonObject } from './ai-coauthor.js';

export const EMBEDDING_MODEL = '@cf/qwen/qwen3-embedding-0.6b';
export const ANSWER_PRIMARY_MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
export const ANSWER_FALLBACK_MODEL = '@cf/ibm-granite/granite-4.0-h-micro';
export const ANSWER_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SEMANTIC_NEURON_CAP = 9000;
export const VALID_SEARCH_TYPES = new Set(['all', 'job', 'scheme', 'study', 'career', 'current_affairs', 'guide']);

let _schemaReadyDb = null;

export async function ensureSemanticSchema(env) {
  if (!env || !env.DB) return;
  if (_schemaReadyDb === env.DB) return;
  await ensureAiCoauthorSchema(env);
  await env.DB.batch([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS semantic_index_items (
        vector_id TEXT PRIMARY KEY,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        title_en TEXT NOT NULL,
        title_or TEXT,
        url TEXT NOT NULL,
        content_hash TEXT NOT NULL,
        indexed_at TEXT NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_semantic_index_entity
       ON semantic_index_items(entity_type, entity_id)`
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS semantic_answer_cache (
        cache_key TEXT PRIMARY KEY,
        query_text TEXT NOT NULL,
        filter_type TEXT NOT NULL,
        answer_en TEXT NOT NULL,
        answer_or TEXT,
        source_mode TEXT NOT NULL,
        hits INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_semantic_answer_cache_created
       ON semantic_answer_cache(created_at)`
    )
  ]);
  _schemaReadyDb = env.DB;
}

async function sha256Hex(raw) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(raw)));
  return bufToHex(digest);
}

function buildUrlForType(type, slugOrId) {
  const s = encodeURIComponent(String(slugOrId || ''));
  if (type === 'scheme') return `/schemes/?slug=${s}`;
  if (type === 'study') return `/study-library/?slug=${s}`;
  if (type === 'career') return `/careers/?slug=${s}`;
  if (type === 'current_affairs') return `/current-affairs/?slug=${s}`;
  if (type === 'guide') return `/guides/${s}`;
  return `/jobs/?slug=${s}`;
}

export function buildIndexRecord(type, row) {
  const id = String(row.id || row.slug || '');
  const slug = String(row.slug || row.id || '');
  const titleEn = String(row.title_en || row.title || '').trim();
  const titleOr = String(row.title_or || '').trim();
  let summaryEn = String(row.summary_en || row.summary || row.subtitle_en || row.description || '').trim();
  let summaryOr = String(row.summary_or || row.description_or || '').trim();
  if (!summaryEn && row.highlights_en) {
    try {
      const arr = Array.isArray(row.highlights_en) ? row.highlights_en : JSON.parse(String(row.highlights_en));
      if (Array.isArray(arr)) summaryEn = arr.join(' • ').trim();
    } catch (_e) {}
  }
  if (!summaryOr && row.highlights_or) {
    try {
      const arr = Array.isArray(row.highlights_or) ? row.highlights_or : JSON.parse(String(row.highlights_or));
      if (Array.isArray(arr)) summaryOr = arr.join(' • ').trim();
    } catch (_e) {}
  }
  const url = row.url || buildUrlForType(type, slug);
  const textForEmbedding = [type.toUpperCase(), titleEn, titleOr, summaryEn, summaryOr].filter(Boolean).join(' | ').slice(0, 1800);
  return {
    vector_id: `${type}:${id}`,
    entity_type: type,
    entity_id: id,
    title_en: titleEn,
    title_or: titleOr,
    url,
    summary: summaryEn || summaryOr,
    textForEmbedding
  };
}

async function logSemanticNeurons(env, { actorId, targetModule, neurons, model = EMBEDDING_MODEL, provider = 'cloudflare_workers_ai' }) {
  if (!env || !env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO ai_generation_logs (id, actor_id, target_module, provider, model, estimated_neurons, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'ok', ?)`
    ).bind(
      crypto.randomUUID(),
      String(actorId || 'system'),
      String(targetModule),
      String(provider),
      String(model),
      Math.max(0, Math.round(Number(neurons) || 0)),
      new Date().toISOString()
    ).run();
  } catch (_e) {}
}

async function generateEmbedding(env, text) {
  const resp = await env.AI.run(EMBEDDING_MODEL, { text: [String(text || '').slice(0, 1800)] });
  const vec = (resp && Array.isArray(resp.data) && Array.isArray(resp.data[0]))
    ? resp.data[0]
    : (Array.isArray(resp) && Array.isArray(resp[0]) ? resp[0] : null);
  if (!vec || !vec.length) throw new Error('Embedding model returned empty vector.');
  return vec;
}

export async function upsertSemanticVector(env, type, row, actorId = 'admin') {
  await ensureSemanticSchema(env);
  const titleVal = row && (row.title_en || row.title);
  if (!row || !row.id || !titleVal) return { skipped: true, reason: 'invalid_row' };
  if (!env || !env.VECTORIZE || typeof env.VECTORIZE.upsert !== 'function' || !env.AI || typeof env.AI.run !== 'function') {
    return { skipped: true, reason: 'vectorize_unbound' };
  }

  const rec = buildIndexRecord(type, row);
  const contentHash = await sha256Hex(rec.textForEmbedding);
  const existing = await env.DB.prepare(
    'SELECT content_hash FROM semantic_index_items WHERE vector_id = ? LIMIT 1'
  ).bind(rec.vector_id).first().catch(() => null);

  if (existing && existing.content_hash === contentHash) {
    return { skipped: true, reason: 'unchanged', vector_id: rec.vector_id };
  }

  const usage = await getDailyAiUsage(env);
  if (usage.neurons_used >= SEMANTIC_NEURON_CAP) {
    return { skipped: true, reason: 'neuron_cap', vector_id: rec.vector_id };
  }

  const vector = await generateEmbedding(env, rec.textForEmbedding);
  await env.VECTORIZE.upsert([{
    id: rec.vector_id,
    values: vector,
    metadata: {
      entity_type: rec.entity_type,
      entity_id: rec.entity_id,
      title_en: rec.title_en,
      title_or: rec.title_or,
      url: rec.url
    }
  }]);

  await env.DB.prepare(
    `INSERT OR REPLACE INTO semantic_index_items (vector_id, entity_type, entity_id, title_en, title_or, url, content_hash, indexed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    rec.vector_id,
    rec.entity_type,
    rec.entity_id,
    rec.title_en,
    rec.title_or,
    rec.url,
    contentHash,
    new Date().toISOString()
  ).run();

  await logSemanticNeurons(env, { actorId, targetModule: 'semantic_index', neurons: 15 });
  return { skipped: false, indexed: true, vector_id: rec.vector_id };
}

export async function deleteSemanticVector(env, type, entityId) {
  await ensureSemanticSchema(env);
  const cleanType = String(type || '').trim();
  const cleanId = String(entityId || '').trim();
  if (!cleanType || !cleanId) return { deleted: false, reason: 'invalid_id' };
  const vectorId = `${cleanType}:${cleanId}`;

  if (env && env.VECTORIZE) {
    try {
      if (typeof env.VECTORIZE.deleteByIds === 'function') {
        await env.VECTORIZE.deleteByIds([vectorId]);
      } else if (typeof env.VECTORIZE.delete === 'function') {
        await env.VECTORIZE.delete([vectorId]);
      }
    } catch (_e) {}
  }

  if (env && env.DB) {
    try {
      await env.DB.prepare('DELETE FROM semantic_index_items WHERE vector_id = ?').bind(vectorId).run();
    } catch (_e) {}
  }

  return { deleted: true, vector_id: vectorId };
}

export function scheduleSemanticSync(ctx, env, { action = 'upsert', type, row = null, id = '', actorId = 'admin' } = {}) {
  if (!env || !type) return null;
  const task = (async () => {
    try {
      if (action === 'delete') {
        const targetId = String(id || (row && row.id) || '').trim();
        if (!targetId) return { deleted: false, reason: 'missing_id' };
        return await deleteSemanticVector(env, type, targetId);
      }
      if (!row || !row.id) return { skipped: true, reason: 'missing_row' };
      return await upsertSemanticVector(env, type, row, actorId);
    } catch (_err) {
      return { skipped: true, reason: 'sync_error' };
    }
  })();

  if (ctx && typeof ctx.waitUntil === 'function') {
    try { ctx.waitUntil(task); } catch (_e) {}
  }
  return task;
}

export async function runKeywordFallbackSearch(env, { q, type = 'all', limit = 8 }) {
  if (!env || !env.DB) return [];
  const like = `%${String(q || '').trim()}%`;
  const results = [];

  const queries = [];
  if (type === 'all' || type === 'job') {
    queries.push({
      t: 'job',
      sql: `SELECT id, slug, title_en, title_or, summary_en FROM job_articles
            WHERE is_published = 1 AND (title_en LIKE ? OR title_or LIKE ? OR summary_en LIKE ? OR summary_or LIKE ?)
            ORDER BY updated_at DESC LIMIT ?`
    });
  }
  if (type === 'all' || type === 'scheme') {
    queries.push({
      t: 'scheme',
      sql: `SELECT id, slug, title_en, title_or, summary_en FROM scheme_articles
            WHERE is_published = 1 AND (title_en LIKE ? OR title_or LIKE ? OR summary_en LIKE ? OR summary_or LIKE ?)
            ORDER BY updated_at DESC LIMIT ?`
    });
  }
  if (type === 'all' || type === 'study') {
    queries.push({
      t: 'study',
      sql: `SELECT id, slug, title_en, title_or, summary_en FROM study_articles
            WHERE is_published = 1 AND (title_en LIKE ? OR title_or LIKE ? OR summary_en LIKE ? OR summary_or LIKE ?)
            ORDER BY updated_at DESC LIMIT ?`
    });
  }
  if (type === 'all' || type === 'career') {
    queries.push({
      t: 'career',
      sql: `SELECT id, slug, title_en, title_or, summary_en FROM careers_articles
            WHERE status = 'published' AND (title_en LIKE ? OR title_or LIKE ? OR summary_en LIKE ? OR summary_or LIKE ?)
            ORDER BY updated_at DESC LIMIT ?`
    });
  }
  if (type === 'all' || type === 'current_affairs') {
    queries.push({
      t: 'current_affairs',
      sql: `SELECT id, id AS slug, title_en, title_or, highlights_en AS summary_en FROM cso_current_affairs
            WHERE status = 'published' AND (title_en LIKE ? OR title_or LIKE ? OR highlights_en LIKE ? OR highlights_or LIKE ?)
            ORDER BY capsule_date DESC, updated_at DESC LIMIT ?`
    });
  }
  if (type === 'all' || type === 'guide') {
    queries.push({
      t: 'guide',
      sql: `SELECT id, slug, title_en, title_or, summary_en FROM informative_guides
            WHERE status = 'published' AND (title_en LIKE ? OR title_or LIKE ? OR summary_en LIKE ? OR tags LIKE ?)
            ORDER BY is_pinned DESC, updated_at DESC LIMIT ?`
    });
  }

  for (const item of queries) {
    try {
      const res = await env.DB.prepare(item.sql).bind(like, like, like, like, limit).all();
      (res.results || []).forEach((r) => {
        results.push({
          type: item.t,
          id: String(r.id),
          title_en: r.title_en || '',
          title_or: r.title_or || '',
          url: buildUrlForType(item.t, r.slug || r.id),
          summary: String(r.summary_en || '').slice(0, 180),
          score: 0.75
        });
      });
    } catch (_e) {}
  }

  return results.slice(0, limit);
}

async function hydrateMatchFromD1(env, match) {
  const meta = (match && match.metadata) || {};
  const parts = String((match && match.id) || '').split(':');
  const type = meta.entity_type || parts[0];
  const entityId = meta.entity_id || parts[1];
  if (!type || !entityId || !env || !env.DB) return null;

  const tableMap = {
    job: { table: 'job_articles', cond: 'is_published = 1', cols: 'id, slug, title_en, title_or, summary_en' },
    scheme: { table: 'scheme_articles', cond: 'is_published = 1', cols: 'id, slug, title_en, title_or, summary_en' },
    study: { table: 'study_articles', cond: 'is_published = 1', cols: 'id, slug, title_en, title_or, summary_en' },
    career: { table: 'careers_articles', cond: "status = 'published'", cols: 'id, slug, title_en, title_or, summary_en' },
    current_affairs: { table: 'cso_current_affairs', cond: "status = 'published'", cols: 'id, id AS slug, title_en, title_or, highlights_en AS summary_en' },
    guide: { table: 'informative_guides', cond: "status = 'published'", cols: 'id, slug, title_en, title_or, summary_en' }
  };
  const cfg = tableMap[type];
  if (!cfg) return null;

  try {
    const row = await env.DB.prepare(
      `SELECT ${cfg.cols} FROM ${cfg.table} WHERE id = ? AND ${cfg.cond} LIMIT 1`
    ).bind(entityId).first();
    if (!row) return null;
    let summaryText = String(row.summary_en || '');
    if (type === 'current_affairs' && summaryText.startsWith('[')) {
      try {
        const arr = JSON.parse(summaryText);
        if (Array.isArray(arr)) summaryText = arr.join(' • ');
      } catch (_e) {}
    }
    return {
      type,
      id: String(row.id),
      title_en: row.title_en || meta.title_en || '',
      title_or: row.title_or || meta.title_or || '',
      url: meta.url || buildUrlForType(type, row.slug || row.id),
      summary: summaryText.slice(0, 180),
      score: Number((match && match.score) || 0.8)
    };
  } catch (_e) {
    return null;
  }
}

export function cleanSectionPathsInText(text) {
  return String(text || '')
    .replace(/\/jobs-careers\/?/gi, 'Jobs')
    .replace(/\/jobs\/?/gi, 'Jobs')
    .replace(/\/schemes-benefits\/?/gi, 'Government Schemes')
    .replace(/\/schemes\/?/gi, 'Government Schemes')
    .replace(/\/study-library\/?/gi, 'Study Library')
    .replace(/\/mock-tests\/?/gi, 'CBT Mock Tests')
    .replace(/\/current-affairs\/?/gi, 'Current Affairs')
    .replace(/\/careers\/?/gi, 'Careers')
    .replace(/\/resources\/?/gi, 'Syllabus & PYQs');
}

export async function generateAskCsoAnswer(env, { q, type = 'all', results = [], clientIp = 'anon', debugOut = null }) {
  await ensureSemanticSchema(env);
  const cleanQ = String(q || '').trim();
  const normalizedQ = cleanQ.toLowerCase().replace(/\s+/g, ' ');
  const cacheKey = await sha256Hex(`v336|${type}|${normalizedQ}`);
  const dbg = debugOut || {};
  dbg.provider_attempted = dbg.provider_attempted || [];
  dbg.gemini_status = (env && env.GEMINI_API_KEY && String(env.GEMINI_API_KEY).trim()) ? 'configured' : 'unconfigured';
  dbg.workers_ai_used = false;
  dbg.error = null;

  // 1. Check 7-day D1 cache (0 Neurons)
  if (env && env.DB) {
    try {
      const cached = await env.DB.prepare(
        'SELECT answer_en, answer_or, source_mode, created_at FROM semantic_answer_cache WHERE cache_key = ? LIMIT 1'
      ).bind(cacheKey).first();
      if (cached && cached.answer_en) {
        const ageMs = Date.now() - new Date(cached.created_at).getTime();
        if (!Number.isFinite(ageMs) || ageMs < ANSWER_CACHE_TTL_MS) {
          await env.DB.prepare(
            'UPDATE semantic_answer_cache SET hits = hits + 1 WHERE cache_key = ?'
          ).bind(cacheKey).run().catch(() => {});
          dbg.gemini_status = 'cache_hit';
          return {
            answer_en: cleanSectionPathsInText(cached.answer_en),
            answer_or: cleanSectionPathsInText(cached.answer_or || ''),
            grounded: cached.source_mode === 'grounded',
            cached: true
          };
        }
      }
    } catch (_e) {}
  }

  const geminiKey = env && env.GEMINI_API_KEY ? String(env.GEMINI_API_KEY).trim() : '';
  const hasWorkersAi = Boolean(env && env.AI && typeof env.AI.run === 'function');

  // 2. Protect Admin Studio priority (9,000 / 10,000 free neurons cap for Workers AI)
  const usage = await getDailyAiUsage(env);
  if (!geminiKey && usage.neurons_used >= SEMANTIC_NEURON_CAP) {
    dbg.error = 'Daily neuron cap reached';
    return null;
  }

  // 3. Lightweight IP hourly rate limit (max 10 fresh uncached AI answers/IP/hour)
  const ipRate = checkRateLimit(`ask_ai_ip_${clientIp}`, 10, 60 * 60 * 1000);
  if (!ipRate.allowed) {
    dbg.error = 'IP hourly rate limit reached';
    return null;
  }

  if (!geminiKey && !hasWorkersAi) {
    dbg.error = 'Neither GEMINI_API_KEY nor env.AI is configured';
    return null;
  }

  const grounded = Array.isArray(results) && results.length > 0;
  const prompt = grounded
    ? [
        'You are Ask CSOdisha, a helpful bilingual Odisha & National public resource assistant.',
        'Answer the user question grounded strictly in these matched CSOdisha articles. Remind the user to verify official dates on the linked page.',
        'Refer to portal sections using clean human-readable names (Jobs, Government Schemes, Study Library, CBT Mock Tests, Careers, Current Affairs) and NEVER output raw slash URL paths like /jobs/ or /mock-tests/.',
        'Return ONLY a valid JSON object: { "answer_en": "2-3 concise sentences in English", "answer_or": "2-3 concise sentences in Odia (ଓଡ଼ିଆ)" }.',
        `Matched Articles: ${JSON.stringify(results.slice(0, 6).map((r) => ({ type: r.type, title_en: r.title_en, title_or: r.title_or, summary: r.summary, url: r.url })))}`,
        `User Question: ${cleanQ}`
      ].join('\n')
    : [
        'You are Ask CSOdisha, an Odisha competitive exam (OPSC, OSSC, OSSSC, OTET), government welfare scheme, and career advisor.',
        'No published CSOdisha article matched yet. Provide helpful general Odisha guidance in 2-3 crisp sentences in English and 2-3 sentences in Odia (ଓଡ଼ିଆ). Suggest checking the Jobs, Government Schemes, Study Library, or CBT Mock Tests sections and verifying official notifications. NEVER include raw slash paths like /jobs/ or /mock-tests/ in your prose.',
        'Return ONLY a valid JSON object: { "answer_en": "...", "answer_or": "..." }.',
        `User Question: ${cleanQ}`
      ].join('\n');

  let providerUsed = 'cloudflare_workers_ai';
  let modelUsed = ANSWER_PRIMARY_MODEL;
  let rawResp = null;

  if (geminiKey) {
    dbg.provider_attempted.push('google_gemini');
    try {
      for (const gemModel of ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemma-4-31b-it']) {
        const generationConfig = {
          temperature: 0.25,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              answer_en: { type: 'STRING' },
              answer_or: { type: 'STRING' }
            },
            required: ['answer_en', 'answer_or']
          }
        };
        if (gemModel.startsWith('gemini-3') || gemModel.startsWith('gemini-4')) {
          generationConfig.thinkingConfig = { thinkingLevel: 'low' };
        }
        const gemRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${gemModel}:generateContent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiKey
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig
          })
        });
        dbg.gemini_status = `http_${gemRes.status}`;
        if (gemRes.ok) {
          const gemData = await gemRes.json();
          const gemText = gemData &&
            gemData.candidates &&
            gemData.candidates[0] &&
            gemData.candidates[0].content &&
            gemData.candidates[0].content.parts &&
            gemData.candidates[0].content.parts[0] &&
            gemData.candidates[0].content.parts[0].text;
          if (!gemText) throw new Error('Gemini returned empty text');
          rawResp = gemText;
          providerUsed = 'google_gemini';
          modelUsed = gemModel;
          break;
        }
        if (gemRes.status !== 404 && gemRes.status !== 429 && gemRes.status !== 503) {
          throw new Error(`Gemini HTTP ${gemRes.status}`);
        }
      }
      if (rawResp === null) throw new Error(`Gemini ${dbg.gemini_status}`);
    } catch (gemErr) {
      dbg.error = (gemErr && gemErr.message) || 'Gemini request failed';
      rawResp = null;
    }
  }

  if (rawResp === null) {
    if (!hasWorkersAi || usage.neurons_used >= SEMANTIC_NEURON_CAP) {
      if (!dbg.error) dbg.error = 'Workers AI unavailable or daily neuron cap reached';
      return null;
    }
    dbg.provider_attempted.push('cloudflare_workers_ai');
    dbg.workers_ai_used = true;
    const messages = [
      { role: 'system', content: 'You output strictly valid JSON with answer_en and answer_or.' },
      { role: 'user', content: prompt }
    ];
    try {
      rawResp = await env.AI.run(ANSWER_PRIMARY_MODEL, { messages, max_tokens: 700, temperature: 0.25, repetition_penalty: 1.15 });
    } catch (primaryErr) {
      modelUsed = ANSWER_FALLBACK_MODEL;
      try {
        rawResp = await env.AI.run(ANSWER_FALLBACK_MODEL, { messages, max_tokens: 700, temperature: 0.25, repetition_penalty: 1.15 });
      } catch (fbErr) {
        dbg.error = (fbErr && fbErr.message) || (primaryErr && primaryErr.message) || 'Workers AI failed';
        return null;
      }
    }
  }

  let parsed = null;
  let rawText = '';
  const openAiContent = (rawResp &&
    typeof rawResp === 'object' &&
    Array.isArray(rawResp.choices) &&
    rawResp.choices[0] &&
    rawResp.choices[0].message &&
    rawResp.choices[0].message.content !== undefined)
    ? rawResp.choices[0].message.content
    : undefined;

  const inner = openAiContent !== undefined && openAiContent !== null
    ? openAiContent
    : (rawResp && typeof rawResp === 'object' && rawResp.response !== undefined)
      ? rawResp.response
      : (rawResp && typeof rawResp === 'object' && rawResp.result && rawResp.result.response !== undefined)
        ? rawResp.result.response
        : rawResp;

  if (inner && typeof inner === 'object') {
    parsed = inner;
    rawText = JSON.stringify(inner);
  } else {
    rawText = String(inner || '').trim();
    if (rawText) {
      try {
        parsed = extractJsonObject(rawText);
      } catch (_parseErr) {
        parsed = null;
      }
    }
  }

  if (!parsed || typeof parsed !== 'object' || !parsed.answer_en) {
    const unescapeJsonStr = (s) => {
      try { return JSON.parse('"' + s + '"'); } catch (_e) { return s.replace(/\\n/g, ' ').replace(/\\"/g, '"'); }
    };
    const mEn = rawText.match(/"answer_en"\s*:\s*"((?:[^"\\]|\\.)*)(?:"|$)/);
    const mOr = rawText.match(/"answer_or"\s*:\s*"((?:[^"\\]|\\.)*)(?:"|$)/);
    if (mEn && mEn[1]) {
      parsed = {
        answer_en: unescapeJsonStr(mEn[1]).trim(),
        answer_or: (mOr && mOr[1])
          ? unescapeJsonStr(mOr[1]).trim()
          : 'ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ପାଇଁ ଦୟାକରି ଲିଙ୍କ୍ ହୋଇଥିବା ପୃଷ୍ଠା ଏବଂ ସରକାରୀ ବିଜ୍ଞପ୍ତି ଯାଞ୍ଚ କରନ୍ତୁ।'
      };
    } else {
      const cleanedFallback = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .replace(/^\{+|\}+$/g, '')
        .replace(/^\s*"answer_en"\s*:\s*"?/i, '')
        .trim();
      if (cleanedFallback) {
        parsed = {
          answer_en: cleanedFallback,
          answer_or: 'ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ପାଇଁ ଦୟାକରି ଲିଙ୍କ୍ ହୋଇଥିବା ପୃଷ୍ଠା ଏବଂ ସରକାରୀ ବିଜ୍ଞପ୍ତି ଯାଞ୍ଚ କରନ୍ତୁ।'
        };
      }
    }
  }

  const answerEn = cleanSectionPathsInText(String((parsed && parsed.answer_en) || '').trim()).slice(0, 1000);
  const answerOr = cleanSectionPathsInText(String((parsed && parsed.answer_or) || 'ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ପାଇଁ ଦୟାକରି ଲିଙ୍କ୍ ହୋଇଥିବା ପୃଷ୍ଠା ଏବଂ ସରକାରୀ ବିଜ୍ଞପ୍ତି ଯାଞ୍ଚ କରନ୍ତୁ।').trim()).slice(0, 1200);
  if (!answerEn) {
    dbg.error = dbg.error || 'Empty answer_en after parsing';
    return null;
  }

  const neurons = providerUsed === 'google_gemini'
    ? 0
    : Math.max(30, Math.min(200, Math.ceil((prompt.length + rawText.length) / 20)));
  await logSemanticNeurons(env, {
    actorId: clientIp,
    targetModule: 'ask_csodisha',
    neurons,
    model: modelUsed,
    provider: providerUsed
  });

  if (env && env.DB) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO semantic_answer_cache
       (cache_key, query_text, filter_type, answer_en, answer_or, source_mode, hits, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    ).bind(
      cacheKey,
      cleanQ.slice(0, 200),
      String(type || 'all'),
      answerEn,
      answerOr,
      grounded ? 'grounded' : 'general',
      new Date().toISOString()
    ).run().catch(() => {});
  }

  return {
    answer_en: answerEn,
    answer_or: answerOr,
    grounded,
    cached: false
  };
}

export async function runSemanticSearch(env, { q, type = 'all', limit = 6, clientIp = 'anon', includeAnswer = true, debug = false }) {
  await ensureSemanticSchema(env);
  const cleanQ = String(q || '').trim();
  const cleanType = VALID_SEARCH_TYPES.has(String(type || '').toLowerCase()) ? String(type).toLowerCase() : 'all';

  if (cleanQ.length < 2 || cleanQ.length > 200) {
    const err = new Error('Search query must be between 2 and 200 characters.');
    err.status = 400;
    throw err;
  }

  const hasVectorize = Boolean(env && env.VECTORIZE && typeof env.VECTORIZE.query === 'function' && env && env.AI && typeof env.AI.run === 'function');
  const usage = await getDailyAiUsage(env);
  let mode = 'keyword_fallback';
  let results = [];

  // v539: Boost mapped Search Aliases from Analytics & Search Insights to top of results
  let aliasMatches = [];
  if (env && env.DB) {
    try {
      const normAliasQ = cleanQ.toLowerCase().replace(/[?!.,;:]+$/g, '').replace(/\s+/g, ' ').trim();
      const aliasRes = await env.DB.prepare(
        `SELECT id, query_normalized, target_url, target_title, target_hub
         FROM search_aliases
         WHERE query_normalized = ? OR query_normalized LIKE ? OR ? LIKE ('%' || query_normalized || '%')
         ORDER BY CASE WHEN query_normalized = ? THEN 0 ELSE 1 END, LENGTH(query_normalized) DESC
         LIMIT 3`
      ).bind(normAliasQ, `%${normAliasQ}%`, normAliasQ, normAliasQ).all();
      const rows = (aliasRes && Array.isArray(aliasRes.results)) ? aliasRes.results : [];
      aliasMatches = rows.map((a) => ({
        id: a.id || `alias:${a.query_normalized}`,
        type: a.target_hub || 'guide',
        title_en: a.target_title,
        title_or: '',
        url: a.target_url,
        summary: `Direct match for "${a.query_normalized}"`,
        score: 0.99,
        alias_match: true
      }));
    } catch (_aliasErr) {
      aliasMatches = [];
    }
  }

  if (hasVectorize && usage.neurons_used < SEMANTIC_NEURON_CAP) {
    try {
      const vec = await generateEmbedding(env, cleanQ);
      await logSemanticNeurons(env, { actorId: 'public_search', targetModule: 'semantic_search', neurons: 10 });
      const queryOpts = { topK: limit, returnMetadata: 'all' };
      if (cleanType !== 'all') queryOpts.filter = { entity_type: cleanType };
      const vecRes = await env.VECTORIZE.query(vec, queryOpts);
      const matches = (vecRes && Array.isArray(vecRes.matches)) ? vecRes.matches : [];
      const hydrated = (await Promise.all(matches.map((m) => hydrateMatchFromD1(env, m)))).filter(Boolean);
      const filtered = cleanType === 'all' ? hydrated : hydrated.filter((r) => r.type === cleanType);

      if (filtered.length >= 3) {
        mode = 'semantic';
        results = filtered.slice(0, limit);
      } else {
        const kw = await runKeywordFallbackSearch(env, { q: cleanQ, type: cleanType, limit });
        const seen = new Set(filtered.map((r) => `${r.type}:${r.id}`));
        const merged = filtered.concat(kw.filter((r) => !seen.has(`${r.type}:${r.id}`)));
        mode = filtered.length ? 'semantic' : 'keyword_fallback';
        results = merged.slice(0, limit);
      }
    } catch (_err) {
      results = await runKeywordFallbackSearch(env, { q: cleanQ, type: cleanType, limit });
    }
  } else {
    results = await runKeywordFallbackSearch(env, { q: cleanQ, type: cleanType, limit });
  }

  if (aliasMatches.length) {
    const seenUrls = new Set(aliasMatches.map((m) => String(m.url || '').toLowerCase()));
    results = aliasMatches.concat(
      results.filter((r) => !seenUrls.has(String((r && r.url) || '').toLowerCase()))
    ).slice(0, limit);
    if (mode === 'keyword_fallback') mode = 'alias_boost';
  }

  let aiAnswer = null;
  const debugOut = debug ? {} : null;
  if (includeAnswer) {
    try {
      aiAnswer = await generateAskCsoAnswer(env, { q: cleanQ, type: cleanType, results, clientIp, debugOut });
    } catch (e) {
      aiAnswer = null;
      if (debugOut) debugOut.error = (e && e.message) || 'generateAskCsoAnswer threw';
    }
  }

  const out = { ok: true, mode, ai_answer: aiAnswer, results };
  if (debug) out.debug_info = debugOut;
  return out;
}

export async function getSemanticIndexStatus(env) {
  await ensureSemanticSchema(env);
  let indexedCount = 0;
  if (env && env.DB) {
    try {
      const row = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM semantic_index_items').first();
      indexedCount = Number((row && row.cnt) || 0);
    } catch (_e) {}
  }
  return {
    ok: true,
    indexed_count: indexedCount,
    vectorize_bound: Boolean(env && env.VECTORIZE && typeof env.VECTORIZE.query === 'function'),
    index_name: 'csodisha-semantic-index'
  };
}

export async function reindexPublishedContent(env, { limit = 20, actorId = 'admin' } = {}) {
  await ensureSemanticSchema(env);
  const cap = Math.max(1, Math.min(20, Number(limit) || 20));
  const sources = [
    { type: 'job', sql: 'SELECT id, slug, title_en, title_or, summary_en, summary_or FROM job_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT ?' },
    { type: 'scheme', sql: 'SELECT id, slug, title_en, title_or, summary_en, summary_or FROM scheme_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT ?' },
    { type: 'study', sql: 'SELECT id, slug, title_en, title_or, summary_en, summary_or FROM study_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT ?' },
    { type: 'career', sql: "SELECT id, slug, title_en, title_or, summary_en, summary_or FROM careers_articles WHERE status = 'published' ORDER BY updated_at DESC LIMIT ?" },
    { type: 'current_affairs', sql: "SELECT id, id AS slug, title_en, title_or, highlights_en, highlights_or FROM cso_current_affairs WHERE status = 'published' ORDER BY capsule_date DESC, updated_at DESC LIMIT ?" },
    { type: 'guide', sql: "SELECT id, slug, title_en, title_or, summary_en, summary_or FROM informative_guides WHERE status = 'published' ORDER BY updated_at DESC LIMIT ?" }
  ];

  let indexed = 0;
  let skipped = 0;
  let processed = 0;
  let stoppedReason = null;

  for (const src of sources) {
    if (processed >= cap || stoppedReason) break;
    let rows = [];
    try {
      const res = await env.DB.prepare(src.sql).bind(cap - processed).all();
      rows = res.results || [];
    } catch (_e) {
      rows = [];
    }
    for (const row of rows) {
      if (processed >= cap) break;
      processed += 1;
      const out = await upsertSemanticVector(env, src.type, row, actorId);
      if (out.indexed) indexed += 1;
      else {
        skipped += 1;
        if (out.reason === 'neuron_cap' || out.reason === 'vectorize_unbound') {
          stoppedReason = out.reason;
          break;
        }
      }
    }
  }

  const st = await getSemanticIndexStatus(env);
  return {
    ok: true,
    indexed,
    skipped,
    stopped_reason: stoppedReason,
    indexed_count: st.indexed_count,
    vectorize_bound: st.vectorize_bound
  };
}

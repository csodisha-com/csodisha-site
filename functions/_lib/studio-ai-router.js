/**
 * CSOdisha Studio — 100% Zero-Cost Free-Tier Multi-Provider AI Router (v533)
 * Uses ONLY permanent $0 free-tier providers:
 *   1. Gemini Free       (`env.GEMINI_API_KEY` via `x-goog-api-key` header)
 *   2. Groq Free         (`env.GROQ_API_KEY`)
 *   3. Mistral Free      (`env.MISTRAL_API_KEY`)
 *   4. OpenRouter :free  (`env.OPENROUTER_API_KEY`, strictly locked to `:free` or `openrouter/free`)
 *   5. Cloudflare Workers AI (`env.AI` binding)
 * Strictly excludes paid/metered providers. Never exposes raw secret strings to callers.
 */

export const FREE_PROVIDER_CATALOG = [
  {
    id: 'gemini',
    label: 'Gemini Free',
    envVar: 'GEMINI_API_KEY',
    costTier: '$0 Free Tier',
    primaryTasks: ['EN ⇄ ଓଡ଼ିଆ Translation', 'Multimodal Circulars'],
    models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen']
  },
  {
    id: 'groq',
    label: 'Groq Free',
    envVar: 'GROQ_API_KEY',
    costTier: '$0 Free Tier',
    primaryTasks: ['Error Detection & Auto-Correct', 'Monitor & Predict', 'Structured Parse'],
    models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b']
  },
  {
    id: 'mistral',
    label: 'Mistral Free',
    envVar: 'MISTRAL_API_KEY',
    costTier: '$0 Free Tier',
    primaryTasks: ['Smart Suggestions & Drafting', 'Error Diagnostics', 'Batch Hub Audits'],
    models: ['mistral-small-latest']
  },
  {
    id: 'openrouter',
    label: 'OpenRouter :free',
    envVar: 'OPENROUTER_API_KEY',
    costTier: '$0 :free Locked',
    primaryTasks: ['Cross-Provider Failover (:free / openrouter/free only)'],
    models: ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'openrouter/free']
  },
  {
    id: 'workers_ai',
    label: 'Cloudflare Workers AI',
    envVar: 'AI',
    costTier: '$0 Edge Binding',
    primaryTasks: ['Edge Sovereign Failover (In-Worker)'],
    models: ['@cf/google/gemma-4-26b-a4b-it', '@cf/openai/gpt-oss-20b']
  }
];

export const TASK_CHAINS = {
  translate_bilingual: [
    { provider: 'gemini', model: 'gemini-3.8-flash' },
    { provider: 'gemini', model: 'gemini-3.5-flash-lite' },
    { provider: 'openrouter', model: 'google/gemma-4-31b-it:free' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'workers_ai', model: '@cf/google/gemma-4-26b-a4b-it' }
  ],
  multimodal_circular: [
    { provider: 'gemini', model: 'gemini-3.8-flash' },
    { provider: 'gemini', model: 'gemini-3.5-flash-lite' },
    { provider: 'openrouter', model: 'google/gemma-4-31b-it:free' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'workers_ai', model: '@cf/google/gemma-4-26b-a4b-it' }
  ],
  detect_and_autocorrect: [
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'groq', model: 'openai/gpt-oss-20b' },
    { provider: 'groq', model: 'qwen/qwen3.8-27b' },
    { provider: 'gemini', model: 'gemini-3.5-flash-lite' },
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'workers_ai', model: '@cf/openai/gpt-oss-20b' }
  ],
  monitor_and_predict: [
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'groq', model: 'openai/gpt-oss-20b' },
    { provider: 'groq', model: 'qwen/qwen3.8-27b' },
    { provider: 'gemini', model: 'gemini-3.5-flash-lite' },
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'workers_ai', model: '@cf/openai/gpt-oss-20b' }
  ],
  parse_and_structure: [
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'groq', model: 'openai/gpt-oss-20b' },
    { provider: 'groq', model: 'qwen/qwen3.8-27b' },
    { provider: 'gemini', model: 'gemini-3.5-flash-lite' },
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'workers_ai', model: '@cf/openai/gpt-oss-20b' }
  ],
  suggest_and_draft: [
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'gemini', model: 'gemini-4-hydrogen' },
    { provider: 'gemini', model: 'gemini-3.8-flash' },
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'openrouter', model: 'nvidia/nemotron-3-ultra-550b-a55b:free' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'workers_ai', model: '@cf/google/gemma-4-26b-a4b-it' }
  ],
  diagnose_error: [
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'gemini', model: 'gemini-4-hydrogen' },
    { provider: 'gemini', model: 'gemini-3.8-flash' },
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'openrouter', model: 'nvidia/nemotron-3-ultra-550b-a55b:free' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'workers_ai', model: '@cf/google/gemma-4-26b-a4b-it' }
  ],
  batch_audit_hub: [
    { provider: 'mistral', model: 'mistral-small-latest' },
    { provider: 'gemini', model: 'gemini-4-hydrogen' },
    { provider: 'gemini', model: 'gemini-3.8-flash' },
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'openrouter', model: 'nvidia/nemotron-3-ultra-550b-a55b:free' },
    { provider: 'openrouter', model: 'openrouter/free' },
    { provider: 'workers_ai', model: '@cf/google/gemma-4-26b-a4b-it' }
  ]
};

function hasSecret(val) {
  return typeof val === 'string' && val.trim().length >= 8;
}

export function isFreeOpenRouterModel(modelId) {
  const m = String(modelId || '').trim();
  return m === 'openrouter/free' || m.endsWith(':free');
}

export function isProviderConfigured(env, providerId) {
  if (!env) return false;
  if (providerId === 'gemini') return hasSecret(env.GEMINI_API_KEY);
  if (providerId === 'groq') return hasSecret(env.GROQ_API_KEY);
  if (providerId === 'mistral') return hasSecret(env.MISTRAL_API_KEY);
  if (providerId === 'openrouter') return hasSecret(env.OPENROUTER_API_KEY);
  if (providerId === 'workers_ai') return Boolean(env.AI && typeof env.AI.run === 'function');
  return false;
}

export function getFreeProviderStatuses(env) {
  return FREE_PROVIDER_CATALOG.map((p) => {
    const configured = isProviderConfigured(env, p.id);
    return {
      id: p.id,
      label: p.label,
      envVar: p.envVar,
      costTier: p.costTier,
      configured,
      status: configured ? 'ready' : 'unconfigured',
      primaryTasks: p.primaryTasks,
      models: p.models
    };
  });
}

function getProviderLabel(providerId) {
  const found = FREE_PROVIDER_CATALOG.find((p) => p.id === providerId);
  return found ? found.label : providerId;
}

/**
 * Extracts and repairs JSON from LLM text responses (handles markdown fences, prose wrappers, and trailing commas).
 */
export function extractAndRepairJson(rawText) {
  const src = String(rawText || '').trim();
  if (!src) return null;

  const candidates = [];
  candidates.push(src);

  const fenceMatch = src.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) candidates.push(fenceMatch[1].trim());

  const firstObj = src.indexOf('{');
  const lastObj = src.lastIndexOf('}');
  if (firstObj >= 0 && lastObj > firstObj) {
    candidates.push(src.slice(firstObj, lastObj + 1));
  }

  const firstArr = src.indexOf('[');
  const lastArr = src.lastIndexOf(']');
  if (firstArr >= 0 && lastArr > firstArr) {
    candidates.push(src.slice(firstArr, lastArr + 1));
  }

  for (const cand of candidates) {
    try {
      return JSON.parse(cand);
    } catch {
      // Repair trailing commas before } or ]
      const cleaned = cand
        .replace(/,\s*([}\]])/g, '$1')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
      try {
        return JSON.parse(cleaned);
      } catch {
        // Continue trying next candidate
      }
    }
  }
  return null;
}

async function fetchWithTimeout(url, init, timeoutMs = 14000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(env, model, { systemPrompt, userPrompt, structuredJson, maxTokens, temperature }) {
  const key = String(env.GEMINI_API_KEY || '').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const payload = {
    system_instruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: temperature ?? 0.2,
      maxOutputTokens: maxTokens || 1600,
      ...(structuredJson ? { responseMimeType: 'application/json' } : {})
    }
  };
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errTxt = await res.text().catch(() => '');
    const err = new Error(`Gemini HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.map((p) => String(p.text || '')).join('\n').trim();
  if (!text) throw new Error('Gemini returned empty response');
  return text;
}

async function callOpenAiCompatible(baseUrl, apiKey, model, { systemPrompt, userPrompt, structuredJson, maxTokens, temperature, extraHeaders = {} }) {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: userPrompt });

  const body = {
    model,
    messages,
    temperature: temperature ?? 0.2,
    max_tokens: maxTokens || 1600
  };
  if (structuredJson) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetchWithTimeout(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errTxt = await res.text().catch(() => '');
    const err = new Error(`HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  const text = Array.isArray(content)
    ? content.map((c) => (typeof c === 'string' ? c : (c?.text || ''))).join('\n').trim()
    : String(content || '').trim();
  if (!text) throw new Error('Provider returned empty content');
  return text;
}

async function callWorkersAi(env, model, { systemPrompt, userPrompt, maxTokens, temperature }) {
  if (!env || !env.AI || typeof env.AI.run !== 'function') {
    throw new Error('Cloudflare Workers AI binding unavailable');
  }
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: userPrompt });
  const out = await env.AI.run(model, {
    messages,
    max_tokens: maxTokens || 1400,
    temperature: temperature ?? 0.2
  });
  const text = String(
    (typeof out === 'string' ? out : (out?.response || out?.choices?.[0]?.message?.content || ''))
  ).trim();
  if (!text) throw new Error('Workers AI returned empty response');
  return text;
}

/**
 * Executes a Studio AI task across the $0 free-tier failover chain with automatic failover on
 * HTTP 429/401/402/403/404/5xx, timeouts, or unparseable JSON when structuredJson is true.
 */
export async function invokeStudioAi(env, {
  task = 'suggest_and_draft',
  systemPrompt = '',
  userPrompt = '',
  structuredJson = true,
  maxTokens = 1600,
  temperature = 0.2
} = {}) {
  const chain = TASK_CHAINS[task] || TASK_CHAINS.suggest_and_draft;
  const startedAt = Date.now();
  const attempts = [];

  for (const step of chain) {
    if (!isProviderConfigured(env, step.provider)) {
      attempts.push({ provider: step.provider, model: step.model, status: 'skipped', reason: 'not_configured', ms: 0 });
      continue;
    }
    if (step.provider === 'openrouter' && !isFreeOpenRouterModel(step.model)) {
      attempts.push({ provider: step.provider, model: step.model, status: 'blocked', reason: 'non_free_model_blocked', ms: 0 });
      continue;
    }

    const t0 = Date.now();
    try {
      let text = '';
      if (step.provider === 'gemini') {
        text = await callGemini(env, step.model, { systemPrompt, userPrompt, structuredJson, maxTokens, temperature });
      } else if (step.provider === 'groq') {
        text = await callOpenAiCompatible('https://api.groq.com/openai/v1', String(env.GROQ_API_KEY).trim(), step.model, {
          systemPrompt, userPrompt, structuredJson, maxTokens, temperature
        });
      } else if (step.provider === 'mistral') {
        text = await callOpenAiCompatible('https://api.mistral.ai/v1', String(env.MISTRAL_API_KEY).trim(), step.model, {
          systemPrompt, userPrompt, structuredJson, maxTokens, temperature
        });
      } else if (step.provider === 'openrouter') {
        text = await callOpenAiCompatible('https://openrouter.ai/api/v1', String(env.OPENROUTER_API_KEY).trim(), step.model, {
          systemPrompt,
          userPrompt,
          structuredJson: false, // Some :free models reject response_format; rely on prompt + extractAndRepairJson
          maxTokens,
          temperature,
          extraHeaders: {
            'HTTP-Referer': 'https://csodisha.com',
            'X-Title': 'CSOdisha Studio AI Co-Pilot'
          }
        });
      } else if (step.provider === 'workers_ai') {
        text = await callWorkersAi(env, step.model, { systemPrompt, userPrompt, maxTokens, temperature });
      }

      const ms = Math.max(1, Date.now() - t0);
      if (structuredJson) {
        const parsed = extractAndRepairJson(text);
        if (!parsed || typeof parsed !== 'object') {
          attempts.push({ provider: step.provider, model: step.model, status: 'parse_fail', reason: 'Invalid JSON output', ms });
          continue;
        }
        attempts.push({ provider: step.provider, model: step.model, status: 'ok', ms });
        return {
          ok: true,
          provider: step.provider,
          providerLabel: getProviderLabel(step.provider),
          model: step.model,
          text,
          parsed,
          latencyMs: Math.max(1, Date.now() - startedAt),
          failovers: attempts.filter((a) => a.status !== 'ok' && a.status !== 'skipped').length,
          attempts
        };
      }

      attempts.push({ provider: step.provider, model: step.model, status: 'ok', ms });
      return {
        ok: true,
        provider: step.provider,
        providerLabel: getProviderLabel(step.provider),
        model: step.model,
        text,
        parsed: null,
        latencyMs: Math.max(1, Date.now() - startedAt),
        failovers: attempts.filter((a) => a.status !== 'ok' && a.status !== 'skipped').length,
        attempts
      };
    } catch (err) {
      const ms = Math.max(1, Date.now() - t0);
      attempts.push({
        provider: step.provider,
        model: step.model,
        status: err?.status ? `http_${err.status}` : 'error',
        reason: String(err?.message || 'request_failed').slice(0, 120),
        ms
      });
    }
  }

  return {
    ok: false,
    provider: 'local_deterministic',
    providerLabel: 'Local Rule Engine (Fallback)',
    model: 'deterministic-v533',
    text: '',
    parsed: null,
    latencyMs: Math.max(1, Date.now() - startedAt),
    failovers: attempts.length,
    attempts
  };
}

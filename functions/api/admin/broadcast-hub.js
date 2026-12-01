/**
 * Admin Studio — Multi-Channel Broadcast & DPDP Digest Scheduler API (v557)
 * Routes:
 *   GET/POST /api/admin/broadcast-hub            (requireAdmin 401 JSON + X-CSO-CSRF: 1)
 *   GET      /api/public/digest/unsubscribe      (tokenized 1-click DPDP unsubscribe)
 * Enforces DPDP Rules 2025 opt-in, Grievance Officer footer, and Feb 2026 IT Rules
 * SGI ("AI-Assisted Summary") labeling. Uses ONLY $0 free-tier AI stack.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER } from '../../_lib/ssr-shell.js';
import {
  sha256HexStr,
  formatIstTimestamp,
  appendTamperEvidentAudit,
  getClientIp,
  sendSecurityEmail
} from '../../_lib/security-waf-v556.js';

const NO_STORE = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE });
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const r = await stmt.all();
    return Array.isArray(r?.results) ? r.results : [];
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

let schemaReady = null;
export async function ensureBroadcastSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS broadcast_campaigns (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          channel TEXT DEFAULT 'Telegram Channel',
          body_en TEXT NOT NULL,
          body_or TEXT DEFAULT '',
          sgi_label TEXT DEFAULT 'AI-Assisted Summary (IT Rules 2026)',
          dpdp_footer TEXT DEFAULT 'Grievance Officer: grievance@csodisha.com · Unsubscribe anytime via /api/public/digest/unsubscribe',
          scheduled_ist TEXT DEFAULT '',
          status TEXT DEFAULT 'draft',
          recipients_count INTEGER DEFAULT 0,
          sent_at TEXT,
          sent_ist TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS digest_unsubscribes (
          email TEXT PRIMARY KEY,
          unsubscribed_at TEXT NOT NULL,
          unsubscribed_ist TEXT NOT NULL
        )`)
      ]);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

export async function makeUnsubscribeToken(env, email) {
  const secret = String((env && (env.ADMIN_SESSION_SECRET || env.SESSION_SECRET)) || 'cso-dpdp-digest-v557');
  return (await sha256HexStr(`${secret}:${String(email || '').trim().toLowerCase()}`)).slice(0, 24);
}

export async function handlePublicDigestUnsubscribe(request, env) {
  if (!env || !env.DB) return new Response('Service unavailable', { status: 503 });
  await ensureBroadcastSchema(env.DB);
  const url = new URL(request.url);
  const email = String(url.searchParams.get('email') || '').trim().toLowerCase();
  const token = String(url.searchParams.get('token') || '').trim();
  if (!email || !email.includes('@') || !token) {
    return json({ ok: false, error: 'Missing email or unsubscribe token.' }, 400);
  }
  const expected = await makeUnsubscribeToken(env, email);
  if (token !== expected) {
    return json({ ok: false, error: 'Invalid or expired DPDP unsubscribe token.' }, 403);
  }
  const nowIso = new Date().toISOString();
  const nowIst = formatIstTimestamp(nowIso);
  await env.DB.prepare('INSERT OR REPLACE INTO digest_unsubscribes (email, unsubscribed_at, unsubscribed_ist) VALUES (?, ?, ?)')
    .bind(email, nowIso, nowIst).run();

  if (request.headers.get('Accept')?.includes('text/html')) {
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Unsubscribed (DPDP Rules 2025) | Common Sense Odisha</title>
  ${CSO_SHELL_HEAD_LINKS}
</head>
<body>
  ${CSO_SHELL_HEADER}
  <main id="main-content" class="w">
    <section class="card">
      <h1>Unsubscribed Successfully (DPDP Rules 2025)</h1>
      <p>Your email preference has been recorded (${nowIst}). You will no longer receive CSOdisha email digests.</p>
      <p>For any personal data or grievance requests, contact our Grievance Officer at <a href="mailto:grievance@csodisha.com">grievance@csodisha.com</a>.</p>
      <p><a href="/">← Return to Common Sense Odisha</a></p>
    </section>
  </main>
  ${CSO_SHELL_FOOTER}
</body>
</html>`;
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:",
        'Cache-Control': 'no-store'
      }
    });
  }
  return json({ ok: true, unsubscribed: true, unsubscribedIst: nowIst });
}

export async function handleAdminBroadcastHubApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Admin authentication required' }, err?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureBroadcastSchema(env.DB);
  const nowIso = new Date().toISOString();
  const nowIst = formatIstTimestamp(nowIso);
  const actorLabel = String(actor.email || actor.username || actor.id || 'Admin');
  const ip = getClientIp(request);

  if (request.method === 'GET') {
    const [campaigns, optInRow, unsubRow] = await Promise.all([
      safeAll(env.DB, 'SELECT * FROM broadcast_campaigns ORDER BY updated_at DESC LIMIT 60'),
      safeFirst(env.DB, "SELECT COUNT(*) AS n FROM candidates WHERE COALESCE(email_verified, 0) = 1 AND COALESCE(account_locked, 0) = 0 AND LOWER(email) NOT IN (SELECT LOWER(email) FROM digest_unsubscribes)"),
      safeFirst(env.DB, 'SELECT COUNT(*) AS n FROM digest_unsubscribes')
    ]);
    return json({
      ok: true,
      syncedAt: nowIso,
      syncedIst: nowIst,
      kpis: {
        totalCampaigns: campaigns.length,
        sentCampaigns: campaigns.filter((c) => c.status === 'sent').length,
        verifiedOptIns: Number(optInRow?.n || 0),
        unsubscribedCount: Number(unsubRow?.n || 0)
      },
      campaigns
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    if (action === 'save_campaign') {
      const c = body.campaign || body;
      const title = String(c.title || '').trim().slice(0, 160);
      const bodyEn = String(c.body_en || '').trim().slice(0, 2400);
      if (!title || !bodyEn) return json({ ok: false, error: 'Campaign title and English body are required.' }, 400);
      const id = String(c.id || `brd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const channel = ['Telegram Channel', 'WhatsApp Channel', 'Verified Candidate Email Digest'].includes(String(c.channel || ''))
        ? String(c.channel)
        : 'Telegram Channel';
      const status = ['draft', 'scheduled', 'sent'].includes(String(c.status || '')) ? String(c.status) : 'draft';

      await env.DB.prepare(`
        INSERT INTO broadcast_campaigns (id, title, channel, body_en, body_or, sgi_label, dpdp_footer, scheduled_ist, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title, channel = excluded.channel, body_en = excluded.body_en, body_or = excluded.body_or,
          sgi_label = excluded.sgi_label, scheduled_ist = excluded.scheduled_ist, status = excluded.status, updated_at = excluded.updated_at
      `).bind(
        id, title, channel, bodyEn, String(c.body_or || '').slice(0, 2400),
        String(c.sgi_label || 'AI-Assisted Summary (IT Rules 2026)').slice(0, 120),
        'Grievance Officer: grievance@csodisha.com · Unsubscribe anytime via /api/public/digest/unsubscribe',
        String(c.scheduled_ist || nowIst).slice(0, 40),
        status, nowIso, nowIso
      ).run();
      return json({ ok: true, id });
    }

    if (action === 'ai_generate_daily_digest') {
      const [jobs, exams, schemes] = await Promise.all([
        safeAll(env.DB, "SELECT title_en, slug FROM job_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 4"),
        safeAll(env.DB, "SELECT title_en, slug FROM exam_updates WHERE status = 'published' ORDER BY updated_at DESC LIMIT 3"),
        safeAll(env.DB, "SELECT title_en, slug FROM scheme_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 3")
      ]);
      const bullets = [
        ...jobs.map((j) => `Job: ${j.title_en} (https://csodisha.com/jobs/${j.slug || ''})`),
        ...exams.map((e) => `Exam: ${e.title_en} (https://csodisha.com/exam-updates/${e.slug || ''})`),
        ...schemes.map((s) => `Scheme: ${s.title_en} (https://csodisha.com/schemes/${s.slug || ''})`)
      ];

      let title = `CSOdisha Daily Odisha Alert Digest — ${nowIst.slice(0, 10)}`;
      let bodyEn = `AI-Assisted Summary (IT Rules 2026)\n\nToday's verified Odisha Jobs, Exam Updates & Schemes on CSOdisha.com:\n` + (bullets.length ? bullets.map((b) => `• ${b}`).join('\n') : '• Visit https://csodisha.com/jobs/ and https://csodisha.com/exam-updates/ for live .gov.in alerts.') + `\n\nGrievance Officer: grievance@csodisha.com · DPDP Unsubscribe anytime.`;
      let bodyOr = `AI-ସହାୟିତ ସାରାଂଶ (IT Rules 2026)\n\nଆଜିର ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି, ପରୀକ୍ଷା ଓ ଯୋଜନା ଅପଡେଟ୍ — https://csodisha.com\nଅଭିଯୋଗ ଅଧିକାରୀ: grievance@csodisha.com`;
      let provider = 'deterministic_fallback';

      try {
        const ai = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          structuredJson: true,
          maxTokens: 1100,
          temperature: 0.2,
          systemPrompt: 'You write concise bilingual EN + Odia daily Odisha public-interest digests for Telegram/WhatsApp/Email. Return STRICT JSON: {"title":"...","body_en":"start with [AI-Assisted Summary · IT Rules 2026] and include bullet highlights + csodisha.com links","body_or":"Odia script summary starting with [AI-ସହାୟିତ ସାରାଂଶ · IT Rules 2026]"}.',
          userPrompt: `Create today's (${nowIst}) bilingual CSOdisha Daily Digest from these live items:\n${JSON.stringify(bullets)}`
        });
        if (ai && ai.ok && ai.parsed && ai.parsed.body_en) {
          provider = ai.provider || provider;
          title = String(ai.parsed.title || title).slice(0, 160);
          bodyEn = String(ai.parsed.body_en).slice(0, 2200);
          bodyOr = String(ai.parsed.body_or || bodyOr).slice(0, 2200);
        }
      } catch {}

      return json({
        ok: true,
        provider,
        draft: {
          title,
          body_en: bodyEn,
          body_or: bodyOr,
          sgi_label: 'AI-Assisted Summary (IT Rules 2026)',
          scheduled_ist: nowIst
        }
      });
    }

    if (action === 'dispatch_campaign' && body.id) {
      const c = await safeFirst(env.DB, 'SELECT * FROM broadcast_campaigns WHERE id = ?', [String(body.id)]);
      if (!c) return json({ ok: false, error: 'Campaign not found.' }, 404);

      let dispatchedCount = 0;
      let deliveryNote = '';

      if (c.channel === 'Telegram Channel') {
        const tgTok = String(env.TELEGRAM_BOT_TOKEN || '').trim();
        const tgChat = String(env.TELEGRAM_CHANNEL_ID || env.TELEGRAM_CHAT_ID || '').trim();
        const fullText = `${c.sgi_label}\n\n${c.title}\n\n${c.body_en}\n\n${c.body_or || ''}\n\n${c.dpdp_footer}`;
        if (tgTok && tgChat) {
          try {
            const r = await fetch(`https://api.telegram.org/bot${tgTok}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ chat_id: tgChat, text: fullText.slice(0, 4000) })
            });
            dispatchedCount = r.ok ? 1 : 0;
            deliveryNote = r.ok ? 'Dispatched live to Telegram Channel.' : `Telegram HTTP ${r.status}`;
          } catch {
            deliveryNote = 'Telegram network error; post ready for manual copy.';
          }
        } else {
          deliveryNote = 'Telegram bot token unset — marked ready & copied format logged.';
        }
      } else if (c.channel === 'Verified Candidate Email Digest') {
        const recipients = await safeAll(
          env.DB,
          "SELECT email FROM candidates WHERE COALESCE(email_verified, 0) = 1 AND COALESCE(account_locked, 0) = 0 AND LOWER(email) NOT IN (SELECT LOWER(email) FROM digest_unsubscribes) LIMIT 50"
        );
        const origin = new URL(request.url).origin;
        let lastEmailError = '';
        for (const rec of recipients) {
          const tok = await makeUnsubscribeToken(env, rec.email);
          const unsubUrl = `${origin}/api/public/digest/unsubscribe?email=${encodeURIComponent(rec.email)}&token=${tok}`;
          const res = await sendSecurityEmail(env, {
            to: rec.email,
            subject: c.title,
            text: `${c.sgi_label}\n\n${c.body_en}\n\n${c.body_or || ''}\n\nGrievance Officer: grievance@csodisha.com\n1-Click DPDP Unsubscribe: ${unsubUrl}`
          });
          if (res.delivered) dispatchedCount += 1;
          else if (res.error) lastEmailError = res.error;
        }
        deliveryNote = `Processed ${recipients.length} verified opted-in student(s) (${dispatchedCount} delivered via Resend${lastEmailError ? '; last error: ' + lastEmailError : ''}).`;
      } else {
        deliveryNote = 'WhatsApp Channel broadcast archived & ready for 1-click Copy / PNG Share Card.';
      }

      await env.DB.prepare("UPDATE broadcast_campaigns SET status = 'sent', recipients_count = ?, sent_at = ?, sent_ist = ?, updated_at = ? WHERE id = ?")
        .bind(dispatchedCount, nowIso, nowIst, nowIso, c.id).run();

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'broadcast_dispatch',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: c.channel,
        summary: `Dispatched campaign "${c.title}" (${c.channel}) — ${deliveryNote}`
      });

      return json({ ok: true, id: c.id, dispatchedCount, deliveryNote, sentIst: nowIst });
    }

    if (action === 'delete_campaign' && body.id) {
      await env.DB.prepare('DELETE FROM broadcast_campaigns WHERE id = ?').bind(String(body.id)).run();
      return json({ ok: true, deleted: true });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

/**
 * Admin Studio — Embedded Admin Tasks & Ops Planner API (v557)
 * Routes:
 *   GET/POST /api/admin/tasks
 *   GET/POST /api/admin/admin-tasks
 * Guarded by requireAdmin (HTTP 401 JSON) + X-CSO-CSRF: 1 on POST.
 * Uses ONLY permanent $0 free-tier AI stack via studio-ai-router.js.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { formatIstTimestamp, appendTamperEvidentAudit, getClientIp } from '../../_lib/security-waf-v556.js';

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

function addDaysIst(baseIso, days) {
  const d = baseIso ? new Date(baseIso) : new Date();
  const ms = Number.isNaN(d.getTime()) ? Date.now() : d.getTime();
  return formatIstTimestamp(new Date(ms + days * 86400 * 1000)).slice(0, 16) + ' IST';
}

const INITIAL_LAUNCH_TASKS = [
  {
    id: 'tsk_seed_2fa',
    title: 'Enroll Admin RFC 6238 TOTP 2FA & save 8 recovery codes offline',
    notes: 'Open Security, Cache & Backups -> Security Headers, CSRF & Auth Guard -> Setup TOTP 2FA.',
    category: 'Security & Compliance',
    priority: 'high',
    status: 'pending',
    recurrence: 'None',
    linked_hub: 'security:headers'
  },
  {
    id: 'tsk_seed_backup',
    title: 'Create & verify weekly D1 + R2 .json.gz Vault Snapshot',
    notes: 'Run Create .json.gz Snapshot and verify SHA-256 checksum & Dry-Run Diff.',
    category: 'Backups & DR',
    priority: 'high',
    status: 'pending',
    recurrence: 'Weekly',
    linked_hub: 'security:backups'
  },
  {
    id: 'tsk_seed_watcher',
    title: 'Review Automated .gov.in Watcher Queue (OPSC / OSSC / OSSSC)',
    notes: 'Scan official Odisha portals and promote verified recruitment PDFs into Jobs or Exam Updates.',
    category: 'Jobs & Exams',
    priority: 'high',
    status: 'pending',
    recurrence: 'Daily',
    linked_hub: 'jobs:watcher'
  },
  {
    id: 'tsk_seed_vidyadaan',
    title: 'Moderate CSO Vidya Daan student-donated notes & run $0 AI PII check',
    notes: 'Check pending CSO-VD* submissions in Study Library -> Vidya Daan Desk and publish approved notes.',
    category: 'Study Library',
    priority: 'medium',
    status: 'pending',
    recurrence: 'Weekly',
    linked_hub: 'study-library:vidya_daan'
  },
  {
    id: 'tsk_seed_digest',
    title: 'Dispatch Bilingual Daily Odisha Digest (Telegram + Verified Email Opt-Ins)',
    notes: 'Generate EN+ଓଡ଼ିଆ summary with Feb 2026 IT Rules SGI label and DPDP unsubscribe footer.',
    category: 'Broadcasts & Community',
    priority: 'medium',
    status: 'pending',
    recurrence: 'Daily',
    linked_hub: 'community:broadcasts'
  }
];

let schemaReady = null;
export async function ensureAdminTasksSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS admin_tasks (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          notes TEXT DEFAULT '',
          category TEXT DEFAULT 'Operations',
          priority TEXT DEFAULT 'medium',
          status TEXT DEFAULT 'pending',
          due_at_ist TEXT DEFAULT '',
          recurrence TEXT DEFAULT 'None',
          linked_hub TEXT DEFAULT 'overview',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          completed_at TEXT
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_admin_tasks_status ON admin_tasks(status, priority, updated_at DESC)`)
      ]);

      const cnt = await safeFirst(db, 'SELECT COUNT(*) AS n FROM admin_tasks');
      if (Number(cnt?.n || 0) === 0) {
        const nowIso = new Date().toISOString();
        for (let i = 0; i < INITIAL_LAUNCH_TASKS.length; i++) {
          const t = INITIAL_LAUNCH_TASKS[i];
          const due = addDaysIst(nowIso, i === 0 ? 1 : i + 1);
          await db.prepare(`
            INSERT OR IGNORE INTO admin_tasks (id, title, notes, category, priority, status, due_at_ist, recurrence, linked_hub, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(t.id, t.title, t.notes, t.category, t.priority, t.status, due, t.recurrence, t.linked_hub, nowIso, nowIso).run();
        }
      }
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

export async function handleAdminTasksApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Admin authentication required' }, err?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureAdminTasksSchema(env.DB);
  const nowIso = new Date().toISOString();
  const actorLabel = String(actor.email || actor.username || actor.id || 'Admin');
  const ip = getClientIp(request);

  if (request.method === 'GET') {
    const tasks = await safeAll(
      env.DB,
      `SELECT * FROM admin_tasks ORDER BY
        CASE status WHEN 'pending' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END ASC,
        CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END ASC,
        updated_at DESC LIMIT 200`
    );
    const pendingCount = tasks.filter((t) => t.status !== 'done').length;
    const highCount = tasks.filter((t) => t.status !== 'done' && t.priority === 'high').length;
    const recurringCount = tasks.filter((t) => t.recurrence && t.recurrence !== 'None').length;
    return json({
      ok: true,
      syncedAt: nowIso,
      syncedIst: formatIstTimestamp(nowIso),
      kpis: { total: tasks.length, pending: pendingCount, highPriority: highCount, recurring: recurringCount },
      tasks
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    if (action === 'save_task') {
      const t = body.task || body;
      const title = String(t.title || '').trim().slice(0, 180);
      if (!title) return json({ ok: false, error: 'Task title is required.' }, 400);
      const id = String(t.id || `tsk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
      const notes = String(t.notes || '').trim().slice(0, 800);
      const category = String(t.category || 'Operations').trim().slice(0, 60);
      const priority = ['high', 'medium', 'low'].includes(String(t.priority || '')) ? String(t.priority) : 'medium';
      const status = ['pending', 'in_progress', 'done'].includes(String(t.status || '')) ? String(t.status) : 'pending';
      const recurrence = ['None', 'Daily', 'Weekly', 'Monthly'].includes(String(t.recurrence || '')) ? String(t.recurrence) : 'None';
      const dueAtIst = String(t.due_at_ist || addDaysIst(nowIso, 1)).trim().slice(0, 40);
      const linkedHub = String(t.linked_hub || 'overview').trim().slice(0, 80);

      await env.DB.prepare(`
        INSERT INTO admin_tasks (id, title, notes, category, priority, status, due_at_ist, recurrence, linked_hub, created_at, updated_at, completed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title, notes = excluded.notes, category = excluded.category,
          priority = excluded.priority, status = excluded.status, due_at_ist = excluded.due_at_ist,
          recurrence = excluded.recurrence, linked_hub = excluded.linked_hub,
          updated_at = excluded.updated_at, completed_at = excluded.completed_at
      `).bind(id, title, notes, category, priority, status, dueAtIst, recurrence, linkedHub, nowIso, nowIso, status === 'done' ? nowIso : null).run();

      return json({ ok: true, id });
    }

    if (action === 'toggle_task' && body.id) {
      const row = await safeFirst(env.DB, 'SELECT * FROM admin_tasks WHERE id = ?', [String(body.id)]);
      if (!row) return json({ ok: false, error: 'Task not found.' }, 404);
      const nextStatus = row.status === 'done' ? 'pending' : 'done';
      await env.DB.prepare('UPDATE admin_tasks SET status = ?, updated_at = ?, completed_at = ? WHERE id = ?')
        .bind(nextStatus, nowIso, nextStatus === 'done' ? nowIso : null, row.id).run();

      let spawnedId = null;
      if (nextStatus === 'done' && row.recurrence && row.recurrence !== 'None') {
        const days = row.recurrence === 'Daily' ? 1 : (row.recurrence === 'Weekly' ? 7 : 30);
        const nextDue = addDaysIst(nowIso, days);
        spawnedId = `tsk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        await env.DB.prepare(`
          INSERT INTO admin_tasks (id, title, notes, category, priority, status, due_at_ist, recurrence, linked_hub, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)
        `).bind(spawnedId, row.title, row.notes || '', row.category || 'Operations', row.priority || 'medium', nextDue, row.recurrence, row.linked_hub || 'overview', nowIso, nowIso).run();
      }

      return json({ ok: true, id: row.id, status: nextStatus, spawnedRecurringId: spawnedId });
    }

    if (action === 'delete_task' && body.id) {
      await env.DB.prepare('DELETE FROM admin_tasks WHERE id = ?').bind(String(body.id)).run();
      return json({ ok: true, deleted: true });
    }

    if (action === 'ai_generate_tasks') {
      const [unackAlerts, pendingJobs, openQueries, pendingVd, backupRow] = await Promise.all([
        safeFirst(env.DB, 'SELECT COUNT(*) AS n FROM security_alerts WHERE is_acknowledged = 0'),
        safeFirst(env.DB, "SELECT COUNT(*) AS n FROM gov_watcher_queue WHERE status = 'pending'"),
        safeFirst(env.DB, "SELECT COUNT(*) AS n FROM community_posts WHERE status IN ('pending','open')"),
        safeFirst(env.DB, "SELECT COUNT(*) AS n FROM vidya_daan_submissions WHERE status = 'pending'"),
        safeFirst(env.DB, 'SELECT COUNT(*) AS n FROM security_backups')
      ]);

      const snapshot = {
        unacknowledgedSecurityAlerts: Number(unackAlerts?.n || 0),
        pendingGovWatcherItems: Number(pendingJobs?.n || 0),
        openCommunityQueries: Number(openQueries?.n || 0),
        pendingVidyaDaanNotes: Number(pendingVd?.n || 0),
        savedR2Backups: Number(backupRow?.n || 0)
      };

      let providerUsed = 'deterministic_fallback';
      let suggested = [];

      try {
        const ai = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          structuredJson: true,
          maxTokens: 900,
          temperature: 0.2,
          systemPrompt: 'You are CSOdisha Studio Ops Planner. Return STRICT JSON: {"tasks":[{"title":"...","notes":"...","category":"...","priority":"high|medium|low","recurrence":"None|Daily|Weekly","linked_hub":"security:headers|security:backups|jobs:watcher|community:moderation|community:broadcasts|study-library:vidya_daan|lms:students"}]}. Create 3 concise, high-impact tasks based on live queue counts.',
          userPrompt: `Live CSOdisha Studio queue snapshot (${formatIstTimestamp(nowIso)}): ${JSON.stringify(snapshot)}`
        });
        if (ai && ai.ok && ai.parsed && Array.isArray(ai.parsed.tasks)) {
          providerUsed = ai.provider || providerUsed;
          suggested = ai.parsed.tasks.slice(0, 4);
        }
      } catch {}

      if (!suggested.length) {
        if (snapshot.unacknowledgedSecurityAlerts > 0) {
          suggested.push({ title: `Inspect ${snapshot.unacknowledgedSecurityAlerts} unacknowledged admin intrusion alert(s)`, notes: 'Review ASN/IP telemetry and block malicious sources.', category: 'Security & Compliance', priority: 'high', recurrence: 'None', linked_hub: 'security:headers' });
        }
        if (snapshot.pendingGovWatcherItems > 0) {
          suggested.push({ title: `Triage ${snapshot.pendingGovWatcherItems} new .gov.in Watcher circular(s)`, notes: 'Promote verified OPSC/OSSC/OSSSC alerts into Jobs or Exam Updates.', category: 'Jobs & Exams', priority: 'high', recurrence: 'None', linked_hub: 'jobs:watcher' });
        }
        if (snapshot.pendingVidyaDaanNotes > 0) {
          suggested.push({ title: `Review ${snapshot.pendingVidyaDaanNotes} CSO Vidya Daan student note submission(s)`, notes: 'Run $0 AI PII check & publish approved PDFs.', category: 'Study Library', priority: 'medium', recurrence: 'None', linked_hub: 'study-library:vidya_daan' });
        }
        if (!suggested.length) {
          suggested.push({ title: 'Run live 6-sitemap check & weekly R2 .json.gz vault verification', notes: 'Confirm all 6 XML sitemaps return HTTP 200 and backup diff is clean.', category: 'Operations', priority: 'medium', recurrence: 'Weekly', linked_hub: 'security:backups' });
        }
      }

      let created = 0;
      for (const s of suggested) {
        const title = String(s.title || '').trim().slice(0, 180);
        if (!title) continue;
        const tid = `tsk_ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        await env.DB.prepare(`
          INSERT INTO admin_tasks (id, title, notes, category, priority, status, due_at_ist, recurrence, linked_hub, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)
        `).bind(
          tid, title, String(s.notes || '').slice(0, 500),
          String(s.category || 'Operations').slice(0, 60),
          ['high', 'medium', 'low'].includes(s.priority) ? s.priority : 'medium',
          addDaysIst(nowIso, 1),
          ['None', 'Daily', 'Weekly', 'Monthly'].includes(s.recurrence) ? s.recurrence : 'None',
          String(s.linked_hub || 'overview').slice(0, 80),
          nowIso, nowIso
        ).run();
        created += 1;
      }

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'admin_tasks_ai',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: '/api/admin/tasks',
        summary: `Auto-generated ${created} operational task(s) from live Studio queues via ${providerUsed}.`
      });

      return json({ ok: true, created, provider: providerUsed, snapshot });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

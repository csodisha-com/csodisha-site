/**
 * CSO Vidya Daan Desk — Public Notes Donation Intake & Admin Studio Moderation API (v557)
 * Routes:
 *   POST     /api/public/vidya-daan/submit   (Public multipart intake <= 15 MB, magic-byte check, R2 CSO_FILES /files/vidya-daan/, CSO-VD* tracking ID)
 *   GET/POST /api/admin/vidya-daan           (requireAdmin HTTP 401 JSON + X-CSO-CSRF: 1 on POST)
 * Uses ONLY permanent $0 free-tier AI stack via studio-ai-router.js.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import {
  verifyMagicBytes,
  redactPiiText,
  formatIstTimestamp,
  appendTamperEvidentAudit,
  getClientIp
} from '../../_lib/security-waf-v556.js';

const NO_STORE = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};
const MAX_DONATION_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_EXT_RE = /\.(pdf|pptx|docx|jpg|jpeg|png)$/i;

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
export async function ensureVidyaDaanSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS vidya_daan_submissions (
          id TEXT PRIMARY KEY,
          tracking_id TEXT UNIQUE NOT NULL,
          donor_name TEXT NOT NULL,
          donor_email TEXT DEFAULT '',
          district TEXT DEFAULT 'Khordha',
          exam_track TEXT DEFAULT 'OSSC / OSSSC',
          subject TEXT DEFAULT 'Odisha GK',
          title_en TEXT NOT NULL,
          notes_text TEXT DEFAULT '',
          file_name TEXT DEFAULT '',
          r2_key TEXT DEFAULT '',
          file_url TEXT DEFAULT '',
          file_bytes INTEGER DEFAULT 0,
          dpdp_consent INTEGER DEFAULT 1,
          copyright_declared INTEGER DEFAULT 1,
          anti_sgi_attested INTEGER DEFAULT 1,
          status TEXT DEFAULT 'pending',
          ai_review_json TEXT DEFAULT '{}',
          published_target TEXT DEFAULT '',
          published_id TEXT DEFAULT '',
          created_at TEXT NOT NULL,
          created_ist TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_vidya_daan_status ON vidya_daan_submissions(status, created_at DESC)`)
      ]);
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

// ============================================================================
// PUBLIC INTAKE: POST /api/public/vidya-daan/submit
// ============================================================================
export async function handlePublicVidyaDaanSubmit(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  await ensureVidyaDaanSchema(env.DB);
  const nowIso = new Date().toISOString();
  const nowIst = formatIstTimestamp(nowIso);
  const ip = getClientIp(request);

  const ct = String(request.headers.get('Content-Type') || '').toLowerCase();
  let donorName = '', donorEmail = '', district = 'Khordha', examTrack = 'OSSC / OSSSC', subject = 'Odisha GK';
  let titleEn = '', notesText = '';
  let dpdpConsent = false, copyrightDeclared = false, antiSgiAttested = false;
  let uploadedFile = null;

  if (ct.includes('multipart/form-data')) {
    const form = await request.formData().catch(() => null);
    if (!form) return json({ ok: false, error: 'Invalid multipart upload.' }, 400);
    donorName = String(form.get('donorName') || form.get('name') || '').trim().slice(0, 100);
    donorEmail = String(form.get('donorEmail') || form.get('email') || '').trim().toLowerCase().slice(0, 140);
    district = String(form.get('district') || 'Khordha').trim().slice(0, 60);
    examTrack = String(form.get('examTrack') || 'OSSC / OSSSC').trim().slice(0, 80);
    subject = String(form.get('subject') || 'Odisha GK').trim().slice(0, 80);
    titleEn = String(form.get('title') || form.get('title_en') || '').trim().slice(0, 180);
    notesText = String(form.get('notes') || '').trim().slice(0, 3000);
    dpdpConsent = String(form.get('dpdpConsent')) === 'true' || String(form.get('dpdpConsent')) === '1';
    copyrightDeclared = String(form.get('copyrightDeclared')) === 'true' || String(form.get('copyrightDeclared')) === '1';
    antiSgiAttested = String(form.get('antiSgiAttested')) === 'true' || String(form.get('antiSgiAttested')) === '1';
    const f = form.get('file');
    if (f && typeof f !== 'string' && typeof f.arrayBuffer === 'function') {
      uploadedFile = f;
    }
  } else {
    const body = await request.json().catch(() => null);
    if (!body) return json({ ok: false, error: 'Invalid JSON payload.' }, 400);
    donorName = String(body.donorName || body.name || '').trim().slice(0, 100);
    donorEmail = String(body.donorEmail || body.email || '').trim().toLowerCase().slice(0, 140);
    district = String(body.district || 'Khordha').trim().slice(0, 60);
    examTrack = String(body.examTrack || 'OSSC / OSSSC').trim().slice(0, 80);
    subject = String(body.subject || 'Odisha GK').trim().slice(0, 80);
    titleEn = String(body.title || body.title_en || '').trim().slice(0, 180);
    notesText = String(body.notes || '').trim().slice(0, 3000);
    dpdpConsent = Boolean(body.dpdpConsent);
    copyrightDeclared = Boolean(body.copyrightDeclared);
    antiSgiAttested = Boolean(body.antiSgiAttested);
  }

  if (!donorName || !titleEn) {
    return json({ ok: false, error: 'Donor name and note title are required.' }, 400);
  }
  if (!dpdpConsent || !copyrightDeclared || !antiSgiAttested) {
    return json({ ok: false, error: 'Mandatory DPDP Rule 3 consent, copyright declaration, and anti-SGI attestation must all be checked.' }, 400);
  }

  const trackingId = `CSO-VD-${nowIso.slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  let r2Key = '';
  let fileUrl = '';
  let fileName = '';
  let fileBytes = 0;

  if (uploadedFile) {
    fileName = String(uploadedFile.name || 'notes.pdf').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    if (!ALLOWED_EXT_RE.test(fileName)) {
      return json({ ok: false, error: 'Only .pdf, .pptx, .docx, .jpg, and .png files are accepted for CSO Vidya Daan.' }, 400);
    }
    const ab = await uploadedFile.arrayBuffer();
    const bytes = new Uint8Array(ab);
    fileBytes = bytes.byteLength;
    if (fileBytes > MAX_DONATION_BYTES) {
      return json({ ok: false, error: 'File exceeds the 15 MB CSO Vidya Daan upload limit.' }, 400);
    }
    const magic = verifyMagicBytes(bytes, fileName, uploadedFile.type || '');
    if (!magic.ok) {
      return json({ ok: false, error: magic.reason || 'File failed Magic-Byte security verification.' }, 400);
    }
    if (env.CSO_FILES && typeof env.CSO_FILES.put === 'function') {
      r2Key = `vidya-daan/${trackingId}-${fileName}`;
      await env.CSO_FILES.put(r2Key, bytes, {
        httpMetadata: { contentType: uploadedFile.type || 'application/octet-stream' },
        customMetadata: { tracking_id: trackingId, donor: donorName.slice(0, 60) }
      });
      fileUrl = `/files/${r2Key}`;
    }
  }

  const id = `vd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  await env.DB.prepare(`
    INSERT INTO vidya_daan_submissions (
      id, tracking_id, donor_name, donor_email, district, exam_track, subject,
      title_en, notes_text, file_name, r2_key, file_url, file_bytes,
      dpdp_consent, copyright_declared, anti_sgi_attested, status,
      created_at, created_ist, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, 'pending', ?, ?, ?)
  `).bind(
    id, trackingId, donorName, donorEmail, district, examTrack, subject,
    titleEn, notesText, fileName, r2Key, fileUrl, fileBytes, nowIso, nowIst, nowIso
  ).run();

  await appendTamperEvidentAudit(env.DB, {
    eventType: 'vidya_daan_submit',
    severity: 'info',
    actor: donorEmail || donorName,
    ip,
    targetPath: trackingId,
    summary: `Received CSO Vidya Daan note donation "${titleEn}" (${fileBytes} bytes, R2=${r2Key || 'text-only'}).`
  });

  return json({
    ok: true,
    trackingId,
    id,
    fileUrl,
    message: `Thank you for donating to CSO Vidya Daan! Your tracking ID is ${trackingId}.`
  }, 201);
}

// ============================================================================
// ADMIN MODERATION API: GET/POST /api/admin/vidya-daan
// ============================================================================
export async function handleAdminVidyaDaanApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Admin authentication required' }, err?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureVidyaDaanSchema(env.DB);
  const nowIso = new Date().toISOString();
  const actorLabel = String(actor.email || actor.username || actor.id || 'Admin');
  const ip = getClientIp(request);

  if (request.method === 'GET') {
    const submissions = await safeAll(
      env.DB,
      'SELECT * FROM vidya_daan_submissions ORDER BY CASE status WHEN "pending" THEN 0 ELSE 1 END ASC, created_at DESC LIMIT 120'
    );
    return json({
      ok: true,
      syncedAt: nowIso,
      syncedIst: formatIstTimestamp(nowIso),
      kpis: {
        total: submissions.length,
        pending: submissions.filter((s) => s.status === 'pending').length,
        published: submissions.filter((s) => s.status === 'published').length
      },
      submissions
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    if (action === 'ai_review_submission' && body.id) {
      const sub = await safeFirst(env.DB, 'SELECT * FROM vidya_daan_submissions WHERE id = ?', [String(body.id)]);
      if (!sub) return json({ ok: false, error: 'Submission not found.' }, 404);

      const redactedNotes = redactPiiText(sub.notes_text || '');
      const piiDetected = redactedNotes !== String(sub.notes_text || '');
      let review = {
        qualityScore: 88,
        policyVerdict: 'clean',
        piiDetected,
        redactedSummaryEn: redactPiiText(`${sub.title_en} (${sub.exam_track} · ${sub.subject}) donated by ${sub.donor_name}.`),
        redactedSummaryOr: `${sub.exam_track} — ${sub.subject} ପାଇଁ CSO ବିଦ୍ୟାଦାନ ନୋଟ୍ସ।`,
        flashcards: [
          { front: `Key concept from ${sub.title_en}`, back: `Review ${sub.subject} syllabus highlights for ${sub.exam_track}.` }
        ],
        mcqs: [
          { q: `Which exam track is "${sub.title_en}" primarily aligned with?`, options: [sub.exam_track, 'Bank Clerk', 'GATE', 'NEET'], answer: 0 }
        ],
        provider: 'deterministic_fallback'
      };

      try {
        const ai = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          structuredJson: true,
          maxTokens: 1200,
          temperature: 0.2,
          systemPrompt: 'You review student-donated study notes for CSOdisha Vidya Daan. Return STRICT JSON: {"qualityScore":0-100,"policyVerdict":"clean|needs_edit|flag","redactedSummaryEn":"...","redactedSummaryOr":"Odia summary","flashcards":[{"front":"...","back":"..."},{"front":"...","back":"..."}],"mcqs":[{"q":"...","options":["A","B","C","D"],"answer":0}]}. Redact any phone/email/Aadhaar numbers.',
          userPrompt: `Review CSO Vidya Daan submission:\nTitle: ${sub.title_en}\nTrack: ${sub.exam_track}\nSubject: ${sub.subject}\nNotes: ${redactedNotes.slice(0, 1500)}`
        });
        if (ai && ai.ok && ai.parsed) {
          review = {
            ...review,
            ...ai.parsed,
            piiDetected,
            provider: ai.provider || review.provider
          };
        }
      } catch {}

      await env.DB.prepare('UPDATE vidya_daan_submissions SET notes_text = ?, ai_review_json = ?, updated_at = ? WHERE id = ?')
        .bind(redactedNotes, JSON.stringify(review), nowIso, sub.id).run();

      return json({ ok: true, id: sub.id, review });
    }

    if (action === 'approve_and_publish' && body.id) {
      const sub = await safeFirst(env.DB, 'SELECT * FROM vidya_daan_submissions WHERE id = ?', [String(body.id)]);
      if (!sub) return json({ ok: false, error: 'Submission not found.' }, 404);
      const target = body.target === 'student_lms' ? 'student_lms' : 'study_library';
      const pubId = `vdp_${Date.now().toString(36)}`;
      const slug = String(sub.title_en || 'vidya-daan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 56) + '-' + sub.tracking_id.slice(-4).toLowerCase();

      if (target === 'student_lms') {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO lms_resources (id, title, resource_type, exam_track, url, status, created_at, updated_at)
          VALUES (?, ?, 'ebook', ?, ?, 'published', ?, ?)
        `).bind(pubId, `${sub.title_en} (Vidya Daan)`, sub.exam_track, sub.file_url || '/study-library/', nowIso, nowIso).run().catch(() => {});
      } else {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO study_articles (id, slug, title_en, title_or, summary_en, summary_or, pdf_url, is_published, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'published', ?, ?)
        `).bind(
          pubId, slug, sub.title_en, `${sub.title_en} (ବିଦ୍ୟାଦାନ)`,
          redactPiiText(sub.notes_text || `Donated by ${sub.donor_name} (${sub.district}) under CSO Vidya Daan.`).slice(0, 320),
          `${sub.donor_name} ଙ୍କ ଦ୍ୱାରା CSO ବିଦ୍ୟାଦାନ ଅଧୀନରେ ଦାନ କରାଯାଇଥିବା ନୋଟ୍ସ।`,
          sub.file_url || '', nowIso, nowIso
        ).run().catch(() => {});
      }

      await env.DB.prepare("UPDATE vidya_daan_submissions SET status = 'published', published_target = ?, published_id = ?, updated_at = ? WHERE id = ?")
        .bind(target, pubId, nowIso, sub.id).run();
      await invalidateAllPublicCaches(request).catch(() => {});

      await appendTamperEvidentAudit(env.DB, {
        eventType: 'vidya_daan_publish',
        severity: 'info',
        actor: actorLabel,
        ip,
        targetPath: sub.tracking_id,
        summary: `Approved & published CSO Vidya Daan "${sub.title_en}" to ${target}.`
      });

      return json({ ok: true, id: sub.id, target, publishedId: pubId });
    }

    if (action === 'reject_submission' && body.id) {
      await env.DB.prepare("UPDATE vidya_daan_submissions SET status = 'rejected', updated_at = ? WHERE id = ?")
        .bind(nowIso, String(body.id)).run();
      return json({ ok: true, id: body.id, status: 'rejected' });
    }

    if (action === 'delete_submission' && body.id) {
      await env.DB.prepare('DELETE FROM vidya_daan_submissions WHERE id = ?').bind(String(body.id)).run();
      return json({ ok: true, deleted: true });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

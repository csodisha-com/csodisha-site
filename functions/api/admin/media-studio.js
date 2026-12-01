/**
 * Admin Studio — Media & PDF Vault Studio API (v531)
 * Route:
 *   GET  /api/admin/media-studio
 *   POST /api/admin/media-studio
 * Guarded by requireAdmin (clean HTTP 401, never 500) + X-CSO-CSRF: 1 on ALL POST mutations.
 * Reuses strict MIME allowlist, magic-byte validation & 15MB/3MB size caps from files.js.
 * Non-destructive companion table `media_studio_meta` — preserves 100% of existing media_files & R2 objects.
 */
import { requireAdmin } from './ai-providers.js';
import {
  validateUploadFile,
  ensureMediaFilesSchema,
  ALLOWED_FILE_RULES,
  HARD_BLOCKED_EXTENSIONS,
  MAX_DOC_BYTES,
  MAX_IMAGE_BYTES
} from './files.js';
import {
  invalidateAllPublicCaches,
  invalidateEdgePaths
} from '../../_lib/edge-cache-invalidator.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders }
  });
}

export const VAULT_FOLDERS = [
  { slug: 'jobs', label: 'Jobs' },
  { slug: 'exam-updates', label: 'Exam Updates' },
  { slug: 'schemes', label: 'Schemes' },
  { slug: 'study-pdfs', label: 'Study PDFs' },
  { slug: 'images', label: 'Images' },
  { slug: 'legal', label: 'Legal' },
  { slug: 'lms-ebooks', label: 'LMS Ebooks' }
];

const FOLDER_SLUG_MAP = new Map(VAULT_FOLDERS.map((f) => [f.slug, f.label]));
const FOLDER_LABEL_TO_SLUG = new Map(VAULT_FOLDERS.map((f) => [f.label.toLowerCase(), f.slug]));

function normalizeFolderSlug(raw, mimeType = '', fileKey = '') {
  const s = String(raw || '').trim().toLowerCase();
  if (FOLDER_SLUG_MAP.has(s)) return s;
  if (FOLDER_LABEL_TO_SLUG.has(s)) return FOLDER_LABEL_TO_SLUG.get(s);
  const slugified = s.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (FOLDER_SLUG_MAP.has(slugified)) return slugified;
  const k = String(fileKey || '').toLowerCase();
  if (k.startsWith('exam-updates/') || k.startsWith('exams/')) return 'exam-updates';
  if (k.startsWith('schemes/')) return 'schemes';
  if (k.startsWith('study-pdfs/') || k.startsWith('study-library/') || k.startsWith('guides/')) return String(mimeType || '').startsWith('image/') ? 'images' : 'study-pdfs';
  if (k.startsWith('lms/') || k.startsWith('lms-ebooks/')) return 'lms-ebooks';
  if (k.startsWith('legal/') || k.startsWith('about/')) return 'legal';
  if (k.startsWith('images/') || String(mimeType || '').startsWith('image/')) return 'images';
  return 'jobs';
}

function folderLabelFromSlug(slug) {
  return FOLDER_SLUG_MAP.get(slug) || 'Jobs';
}

function getCsoFilesBucket(env) {
  return (env && env.CSO_FILES && typeof env.CSO_FILES.put === 'function' && typeof env.CSO_FILES.get === 'function')
    ? env.CSO_FILES
    : null;
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res?.results) ? res.results : [];
  } catch {
    return [];
  }
}

function fmtBytes(n) {
  const b = Number(n || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function sha256Hex(uint8) {
  const digest = await crypto.subtle.digest('SHA-256', uint8);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

let metaSchemaReady = null;
export async function ensureMediaStudioMetaSchema(db) {
  if (!db) return;
  if (!metaSchemaReady) {
    metaSchemaReady = (async () => {
      await ensureMediaFilesSchema(db);
      await db.prepare(`CREATE TABLE IF NOT EXISTS media_studio_meta (
        file_key TEXT PRIMARY KEY,
        title_en TEXT DEFAULT '',
        title_or TEXT DEFAULT '',
        alt_text_en TEXT DEFAULT '',
        alt_text_or TEXT DEFAULT '',
        folder_slug TEXT DEFAULT 'jobs',
        sha256_hex TEXT DEFAULT '',
        is_pinned INTEGER DEFAULT 0,
        deleted_at TEXT DEFAULT '',
        updated_at TEXT
      )`).run();
    })().catch((e) => { metaSchemaReady = null; throw e; });
  }
  return metaSchemaReady;
}

// Fast batched cross-hub "Where Used" corpus loader (scans all core Bucket A hubs in parallel)
async function loadCrossHubCorpus(db) {
  const queries = [
    { hub: 'Jobs', table: 'job_articles', sql: "SELECT id, title_en AS title, COALESCE(banner_url, '') || ' ' || COALESCE(notification_pdf_url, '') || ' ' || COALESCE(body_en, '') || ' ' || COALESCE(body_or, '') || ' ' || COALESCE(structured_json, '') AS blob FROM job_articles LIMIT 500" },
    { hub: 'Exam Updates', table: 'exam_updates', sql: "SELECT id, title_en AS title, COALESCE(official_url, '') || ' ' || COALESCE(pdf_url, '') || ' ' || COALESCE(body_en, '') || ' ' || COALESCE(body_or, '') AS blob FROM exam_updates LIMIT 500" },
    { hub: 'Careers', table: 'careers_articles', sql: "SELECT id, title_en AS title, COALESCE(banner_url, '') || ' ' || COALESCE(body_en, '') || ' ' || COALESCE(body_or, '') || ' ' || COALESCE(roadmap_json, '') AS blob FROM careers_articles LIMIT 400" },
    { hub: 'Careers', table: 'career_qualification_paths', sql: "SELECT id, title_en AS title, COALESCE(official_pdf_url, '') || ' ' || COALESCE(summary_en, '') || ' ' || COALESCE(roadmap_steps_json, '') AS blob FROM career_qualification_paths LIMIT 400" },
    { hub: 'Schemes', table: 'scheme_articles', sql: "SELECT id, title_en AS title, COALESCE(banner_url, '') || ' ' || COALESCE(guideline_pdf_url, '') || ' ' || COALESCE(body_en, '') || ' ' || COALESCE(body_or, '') || ' ' || COALESCE(structured_json, '') AS blob FROM scheme_articles LIMIT 400" },
    { hub: 'Study Library', table: 'informative_guides', sql: "SELECT id, title_en AS title, COALESCE(cover_image, '') || ' ' || COALESCE(pdf_url, '') || ' ' || COALESCE(photos_json, '') || ' ' || COALESCE(pdfs_json, '') || ' ' || COALESCE(body_en, '') || ' ' || COALESCE(body_or, '') AS blob FROM informative_guides LIMIT 500" },
    { hub: 'Study Library', table: 'cso_current_affairs', sql: "SELECT id, title_en AS title, COALESCE(highlights_en, '') || ' ' || COALESCE(highlights_or, '') AS blob FROM cso_current_affairs LIMIT 300" },
    { hub: 'About & Legal', table: 'about_articles', sql: "SELECT id, title_en AS title, COALESCE(banner_url, '') || ' ' || COALESCE(body_en, '') || ' ' || COALESCE(body_or, '') || ' ' || COALESCE(structured_json, '') AS blob FROM about_articles LIMIT 200" },
    { hub: 'Student LMS', table: 'lms_resources', sql: "SELECT id, title AS title, COALESCE(pdf_url, '') || ' ' || COALESCE(description, '') AS blob FROM lms_resources LIMIT 400" },
    { hub: 'Student LMS', table: 'lms_materials', sql: "SELECT id, title AS title, COALESCE(file_url, '') || ' ' || COALESCE(pdf_url, '') AS blob FROM lms_materials LIMIT 400" },
    { hub: 'Student LMS', table: 'lms_courses', sql: "SELECT id, title AS title, COALESCE(thumbnail_url, '') || ' ' || COALESCE(description, '') AS blob FROM lms_courses LIMIT 200" },
    { hub: 'Community', table: 'community_posts', sql: "SELECT id, title_en AS title, COALESCE(body_en, '') || ' ' || COALESCE(body_or, '') || ' ' || COALESCE(attachment_url, '') || ' ' || COALESCE(media_url, '') AS blob FROM community_posts LIMIT 400" }
  ];

  const batches = await Promise.all(queries.map(async (q) => {
    const rows = await safeAll(db, q.sql);
    return rows.map((r) => ({
      hub: q.hub,
      table: q.table,
      id: String(r.id || ''),
      title: String(r.title || r.id || 'Untitled'),
      blob: String(r.blob || '')
    })).filter((r) => r.blob.length > 0);
  }));

  return batches.flat();
}

function findUsedInCorpus(corpus, fileKey, cleanUrl) {
  if (!fileKey && !cleanUrl) return [];
  const refs = [];
  const seen = new Set();
  for (const row of corpus) {
    const hit = (fileKey && row.blob.includes(fileKey)) || (cleanUrl && row.blob.includes(cleanUrl));
    if (!hit) continue;
    const dedupeKey = `${row.table}:${row.id}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    refs.push({ hub: row.hub, table: row.table, id: row.id, title: row.title });
    if (refs.length >= 25) break;
  }
  return refs;
}

function inferMimeFromKey(key) {
  const clean = String(key || '').toLowerCase();
  const idx = clean.lastIndexOf('.');
  const ext = idx > 0 ? clean.slice(idx + 1) : '';
  return (ALLOWED_FILE_RULES[ext] && ALLOWED_FILE_RULES[ext].canonicalMime) || 'application/octet-stream';
}

function inferMimeGroup(mime, fileKey) {
  const m = String(mime || '').toLowerCase();
  const k = String(fileKey || '').toLowerCase();
  if (m === 'application/pdf' || k.endsWith('.pdf')) return 'pdf';
  if (m.startsWith('image/') || /\.(?:webp|png|jpe?g)$/.test(k)) return 'image';
  return 'doc';
}

async function loadVaultInventory(db) {
  const schema = await ensureMediaFilesSchema(db);
  await ensureMediaStudioMetaSchema(db);

  const selectCols = schema.hasLegacyCols
    ? 'id, file_key, r2_key, original_name, original_filename, title_en, title_or, alt_or_caption_en, alt_or_caption_or, folder, mime_type, size_bytes, file_size_bytes, sha256_hash, public_url, uploaded_by, created_at, updated_at'
    : 'id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at';

  const [fileRows, metaRows, corpus] = await Promise.all([
    safeAll(db, `SELECT ${selectCols} FROM media_files ORDER BY created_at DESC LIMIT 600`),
    safeAll(db, 'SELECT * FROM media_studio_meta'),
    loadCrossHubCorpus(db)
  ]);

  const metaMap = new Map();
  for (const m of metaRows) metaMap.set(String(m.file_key || ''), m);

  const activeItems = [];
  const trashedItems = [];

  for (const r of fileRows) {
    const fileKey = String(r.file_key || r.r2_key || '').trim();
    if (!fileKey) continue;
    const meta = metaMap.get(fileKey) || null;
    const originalName = String(r.original_name || r.original_filename || fileKey.split('/').pop() || fileKey);
    const mimeType = String(r.mime_type || inferMimeFromKey(fileKey));
    const sizeBytes = Number(r.size_bytes || r.file_size_bytes || 0);
    const cleanUrl = r.file_key
      ? `/files/${r.file_key}`
      : (r.public_url ? String(r.public_url) : `/files/${fileKey}`);
    const folderSlugVal = normalizeFolderSlug(meta?.folder_slug || r.folder, mimeType, fileKey);
    const titleEn = String(meta?.title_en || r.title_en || originalName);
    const titleOr = String(meta?.title_or || r.title_or || '');
    const altTextEn = String(meta?.alt_text_en || r.alt_or_caption_en || '');
    const altTextOr = String(meta?.alt_text_or || r.alt_or_caption_or || '');
    const sha256 = String(meta?.sha256_hex || r.sha256_hash || '');
    const isPinned = Number(meta?.is_pinned || 0) ? 1 : 0;
    const deletedAt = String(meta?.deleted_at || '').trim();
    const usedIn = findUsedInCorpus(corpus, fileKey, cleanUrl);
    const isInUse = usedIn.length > 0;
    const mimeGroup = inferMimeGroup(mimeType, fileKey);

    const item = {
      id: String(r.id || fileKey),
      file_key: fileKey,
      original_name: originalName,
      title_en: titleEn,
      title_or: titleOr,
      alt_text_en: altTextEn,
      alt_text_or: altTextOr,
      folder_slug: folderSlugVal,
      folder_label: folderLabelFromSlug(folderSlugVal),
      mime_type: mimeType,
      mime_group: mimeGroup,
      size_bytes: sizeBytes,
      size_label: fmtBytes(sizeBytes),
      sha256_hex: sha256,
      is_pinned: isPinned,
      clean_url: cleanUrl,
      uploaded_by: String(r.uploaded_by || 'Admin'),
      created_at: String(r.created_at || ''),
      updated_at: String(meta?.updated_at || r.updated_at || r.created_at || ''),
      deleted_at: deletedAt,
      usedIn,
      isInUse
    };

    if (deletedAt) trashedItems.push(item);
    else activeItems.push(item);
  }

  activeItems.sort((a, b) => {
    if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
  trashedItems.sort((a, b) => String(b.deleted_at || '').localeCompare(String(a.deleted_at || '')));

  return { activeItems, trashedItems, schema };
}

export async function handleAdminMediaStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  const actorEmail = String(actor.email || actor.username || 'admin').slice(0, 120);
  const bucket = getCsoFilesBucket(env);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const { activeItems, trashedItems } = await loadVaultInventory(env.DB);
    const totalStorageBytes = activeItems.reduce((s, it) => s + Number(it.size_bytes || 0), 0);
    const inUseFiles = activeItems.filter((it) => it.isInUse).length;
    const unusedFiles = activeItems.length - inUseFiles;
    const missingOdiaMeta = activeItems.filter((it) => !String(it.title_or || '').trim()).length;

    const folderCounts = { all: activeItems.length, trash: trashedItems.length };
    for (const f of VAULT_FOLDERS) folderCounts[f.slug] = 0;
    for (const it of activeItems) {
      if (folderCounts[it.folder_slug] !== undefined) folderCounts[it.folder_slug] += 1;
    }

    return json({
      ok: true,
      syncedAt: nowIso,
      r2: { bound: Boolean(bucket), binding: 'CSO_FILES' },
      folders: VAULT_FOLDERS,
      limits: { docMaxBytes: MAX_DOC_BYTES, imageMaxBytes: MAX_IMAGE_BYTES },
      kpis: {
        totalFiles: activeItems.length,
        totalStorageBytes,
        totalStorageLabel: fmtBytes(totalStorageBytes),
        inUseFiles,
        unusedFiles,
        trashedFiles: trashedItems.length,
        missingOdiaMeta
      },
      folderCounts,
      items: activeItems,
      trashedItems
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    await ensureMediaStudioMetaSchema(env.DB);
    const schema = await ensureMediaFilesSchema(env.DB);
    const ct = String(request.headers.get('Content-Type') || '').toLowerCase();

    // ---------- MULTIPART ACTIONS: upload_file & replace_r2_blob ----------
    if (ct.includes('multipart/form-data')) {
      if (!bucket) {
        return json({ ok: false, error: 'Cloudflare R2 bucket CSO_FILES is not bound in this environment.' }, 503);
      }
      const form = await request.formData();
      const action = String(form.get('action') || 'upload_file');
      const file = form.get('file');
      if (!file || typeof file === 'string') {
        return json({ ok: false, error: 'Select a valid file to upload.' }, 400);
      }

      const ab = await file.arrayBuffer();
      const bytes = new Uint8Array(ab);
      let validated;
      try {
        validated = validateUploadFile({ name: file.name, type: file.type, size: file.size, bytes });
      } catch (valErr) {
        return json({ ok: false, error: valErr?.message || 'File failed security validation.' }, valErr?.status || 400);
      }

      const sha256 = await sha256Hex(bytes);

      // 1. IN-PLACE R2 FILE REPLACER (overwrites exact same file_key so live /files/:key URLs never break)
      if (action === 'replace_r2_blob') {
        const fileKey = String(form.get('file_key') || '').trim().replace(/^\/+/, '');
        if (!fileKey || fileKey.includes('..') || fileKey.includes('\\')) {
          return json({ ok: false, error: 'Valid file_key is required for in-place replacement.' }, 400);
        }
        const keyExt = fileKey.includes('.') ? fileKey.slice(fileKey.lastIndexOf('.') + 1).toLowerCase() : '';
        if (HARD_BLOCKED_EXTENSIONS.has(keyExt)) {
          return json({ ok: false, error: 'Target file_key uses a blocked extension.' }, 400);
        }

        await bucket.put(fileKey, ab, {
          httpMetadata: {
            contentType: validated.mimeType,
            cacheControl: 'public, max-age=31536000, immutable'
          },
          customMetadata: {
            original_name: validated.originalName,
            replaced_by: actorEmail,
            replaced_at: nowIso,
            sha256
          }
        });

        if (schema.hasLegacyCols) {
          await env.DB.prepare(
            `UPDATE media_files
             SET mime_type = ?, size_bytes = ?, file_size_bytes = ?, sha256_hash = ?, updated_at = ?
             WHERE file_key = ? OR r2_key = ?`
          ).bind(validated.mimeType, validated.sizeBytes, validated.sizeBytes, sha256, nowIso, fileKey, fileKey).run();
        } else {
          await env.DB.prepare(
            `UPDATE media_files SET mime_type = ?, size_bytes = ? WHERE file_key = ?`
          ).bind(validated.mimeType, validated.sizeBytes, fileKey).run();
        }

        await env.DB.prepare(
          `INSERT INTO media_studio_meta (file_key, sha256_hex, updated_at)
           VALUES (?, ?, ?)
           ON CONFLICT(file_key) DO UPDATE SET sha256_hex = excluded.sha256_hex, updated_at = excluded.updated_at`
        ).bind(fileKey, sha256, nowIso).run();

        await invalidateEdgePaths(request, [`/files/${fileKey}`]).catch(() => {});
        await invalidateAllPublicCaches(request, [`/files/${fileKey}`]).catch(() => {});

        return json({
          ok: true,
          replaced: true,
          file_key: fileKey,
          clean_url: `/files/${fileKey}`,
          mime_type: validated.mimeType,
          size_bytes: validated.sizeBytes,
          size_label: fmtBytes(validated.sizeBytes),
          sha256_hex: sha256,
          updated_at: nowIso
        }, 200, { 'X-CSO-Cache-Purged': '1' });
      }

      // 2. NEW UPLOAD TO R2 CSO_FILES + D1 media_files + media_studio_meta
      const folderSlugVal = normalizeFolderSlug(form.get('folder_slug') || form.get('folder'), validated.mimeType);
      const folderLabel = folderLabelFromSlug(folderSlugVal);
      const idBytes = new Uint8Array(6);
      crypto.getRandomValues(idBytes);
      const shortRand = Array.from(idBytes).map((b) => b.toString(16).padStart(2, '0')).join('');
      const now = new Date();
      const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
      const stem = validated.originalName.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'asset';
      const fileKey = `${folderSlugVal}/${ym}/${stem}-${shortRand}.${validated.ext}`;
      const fileId = `mf_${Date.now()}_${shortRand}`;
      const cleanUrl = `/files/${fileKey}`;

      await bucket.put(fileKey, ab, {
        httpMetadata: {
          contentType: validated.mimeType,
          cacheControl: 'public, max-age=31536000, immutable'
        },
        customMetadata: {
          original_name: validated.originalName,
          folder: folderLabel,
          uploaded_by: actorEmail,
          sha256
        }
      });

      if (schema.hasLegacyCols) {
        const legacyCat = validated.kind === 'image' ? 'image' : (validated.ext === 'pdf' ? 'pdf' : 'document');
        await env.DB.prepare(
          `INSERT INTO media_files (
            id, slug, file_category, storage_provider, r2_key, public_url, original_filename,
            title_en, mime_type, file_size_bytes, sha256_hash, status, uploaded_by, created_at, updated_at,
            file_key, original_name, folder, size_bytes
          ) VALUES (?, ?, ?, 'r2_primary', ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          fileId, fileId, legacyCat, fileKey, cleanUrl, validated.originalName,
          validated.originalName, validated.mimeType, validated.sizeBytes, sha256, actorEmail, nowIso, nowIso,
          fileKey, validated.originalName, folderLabel, validated.sizeBytes
        ).run();
      } else {
        await env.DB.prepare(
          `INSERT INTO media_files (id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(fileId, fileKey, validated.originalName, folderLabel, validated.mimeType, validated.sizeBytes, actorEmail, nowIso).run();
      }

      await env.DB.prepare(
        `INSERT INTO media_studio_meta (file_key, title_en, folder_slug, sha256_hex, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(file_key) DO UPDATE SET
           title_en = excluded.title_en,
           folder_slug = excluded.folder_slug,
           sha256_hex = excluded.sha256_hex,
           updated_at = excluded.updated_at`
      ).bind(fileKey, validated.originalName, folderSlugVal, sha256, nowIso).run();

      return json({
        ok: true,
        item: {
          id: fileId,
          file_key: fileKey,
          original_name: validated.originalName,
          folder_slug: folderSlugVal,
          folder_label: folderLabel,
          mime_type: validated.mimeType,
          size_bytes: validated.sizeBytes,
          size_label: fmtBytes(validated.sizeBytes),
          sha256_hex: sha256,
          clean_url: cleanUrl,
          created_at: nowIso
        }
      }, 201);
    }

    // ---------- JSON MUTATION ACTIONS ----------
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    // 3. SAVE BILINGUAL FILE METADATA
    if (action === 'save_file_meta') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      const titleEn = String(body.title_en || '').trim().slice(0, 200);
      const titleOr = String(body.title_or || '').trim().slice(0, 240);
      const altEn = String(body.alt_text_en || '').trim().slice(0, 300);
      const altOr = String(body.alt_text_or || '').trim().slice(0, 320);
      const folderSlugVal = normalizeFolderSlug(body.folder_slug || body.folder, '', fileKey);
      const folderLabel = folderLabelFromSlug(folderSlugVal);
      const isPinned = body.is_pinned ? 1 : 0;

      await env.DB.prepare(
        `INSERT INTO media_studio_meta (file_key, title_en, title_or, alt_text_en, alt_text_or, folder_slug, is_pinned, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(file_key) DO UPDATE SET
           title_en = excluded.title_en,
           title_or = excluded.title_or,
           alt_text_en = excluded.alt_text_en,
           alt_text_or = excluded.alt_text_or,
           folder_slug = excluded.folder_slug,
           is_pinned = excluded.is_pinned,
           updated_at = excluded.updated_at`
      ).bind(fileKey, titleEn, titleOr, altEn, altOr, folderSlugVal, isPinned, nowIso).run();

      if (schema.hasLegacyCols) {
        await env.DB.prepare(
          `UPDATE media_files
           SET folder = ?, title_en = ?, title_or = ?, alt_or_caption_en = ?, alt_or_caption_or = ?, updated_at = ?
           WHERE file_key = ? OR r2_key = ?`
        ).bind(folderLabel, titleEn || fileKey, titleOr, altEn, altOr, nowIso, fileKey, fileKey).run().catch(() => {});
      } else {
        await env.DB.prepare(
          `UPDATE media_files SET folder = ? WHERE file_key = ?`
        ).bind(folderLabel, fileKey).run().catch(() => {});
      }

      return json({ ok: true, file_key: fileKey, folder_slug: folderSlugVal, updated_at: nowIso });
    }

    // 4. RECONCILE R2 CSO_FILES BUCKET <-> D1 media_files (IDEMPOTENT)
    if (action === 'reconcile_r2_bucket') {
      if (!bucket || typeof bucket.list !== 'function') {
        return json({ ok: false, error: 'Cloudflare R2 bucket CSO_FILES is not bound or list() is unavailable.' }, 503);
      }

      const r2Objects = [];
      let cursor = undefined;
      let pages = 0;
      do {
        const listed = await bucket.list({ limit: 500, cursor });
        const objs = Array.isArray(listed?.objects) ? listed.objects : [];
        for (const o of objs) {
          if (o && o.key) r2Objects.push(o);
        }
        cursor = listed && listed.truncated ? listed.cursor : undefined;
        pages += 1;
      } while (cursor && pages < 5);

      const existingRows = await safeAll(
        env.DB,
        schema.hasLegacyCols
          ? "SELECT id, COALESCE(NULLIF(file_key, ''), r2_key) AS k, original_name, original_filename FROM media_files"
          : "SELECT id, file_key AS k, original_name FROM media_files"
      );
      const existingKeys = new Set(existingRows.map((r) => String(r.k || '').trim()).filter(Boolean));
      const r2KeySet = new Set(r2Objects.map((o) => String(o.key)));

      const indexedKeys = [];
      for (const obj of r2Objects) {
        const key = String(obj.key || '').trim();
        if (!key || key.startsWith('backups/') || existingKeys.has(key)) continue;
        const ext = key.includes('.') ? key.slice(key.lastIndexOf('.') + 1).toLowerCase() : '';
        if (HARD_BLOCKED_EXTENSIONS.has(ext)) continue;

        const origName = key.split('/').pop() || key;
        const mime = (obj.httpMetadata && obj.httpMetadata.contentType) || inferMimeFromKey(key);
        const sizeBytes = Number(obj.size || 0);
        const folderSlugVal = normalizeFolderSlug('', mime, key);
        const folderLabel = folderLabelFromSlug(folderSlugVal);
        const fileId = `mf_r2_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const createdIso = obj.uploaded ? new Date(obj.uploaded).toISOString() : nowIso;
        const cleanUrl = `/files/${key}`;

        if (schema.hasLegacyCols) {
          const legacyCat = mime.startsWith('image/') ? 'image' : (ext === 'pdf' ? 'pdf' : 'document');
          await env.DB.prepare(
            `INSERT OR IGNORE INTO media_files (
              id, slug, file_category, storage_provider, r2_key, public_url, original_filename,
              title_en, mime_type, file_size_bytes, status, uploaded_by, created_at, updated_at,
              file_key, original_name, folder, size_bytes
            ) VALUES (?, ?, ?, 'r2_primary', ?, ?, ?, ?, ?, ?, 'published', 'r2-reconciler', ?, ?, ?, ?, ?, ?)`
          ).bind(
            fileId, fileId, legacyCat, key, cleanUrl, origName,
            origName, mime, sizeBytes, createdIso, nowIso,
            key, origName, folderLabel, sizeBytes
          ).run().catch(() => {});
        } else {
          await env.DB.prepare(
            `INSERT OR IGNORE INTO media_files (id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'r2-reconciler', ?)`
          ).bind(fileId, key, origName, folderLabel, mime, sizeBytes, createdIso).run().catch(() => {});
        }

        await env.DB.prepare(
          `INSERT INTO media_studio_meta (file_key, title_en, folder_slug, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(file_key) DO NOTHING`
        ).bind(key, origName, folderSlugVal, nowIso).run().catch(() => {});

        existingKeys.add(key);
        indexedKeys.push(key);
      }

      const missingInR2 = existingRows
        .filter((r) => {
          const k = String(r.k || '').trim();
          return k && !r2KeySet.has(k);
        })
        .map((r) => ({
          id: String(r.id || ''),
          file_key: String(r.k || ''),
          original_name: String(r.original_name || r.original_filename || r.k || '')
        }));

      return json({
        ok: true,
        reconciledAt: nowIso,
        scannedR2Objects: r2Objects.length,
        indexedNewCount: indexedKeys.length,
        indexedKeys: indexedKeys.slice(0, 50),
        missingInR2Count: missingInR2.length,
        missingInR2: missingInR2.slice(0, 50)
      });
    }

    // 5. SOFT-TRASH FILE
    if (action === 'trash_file') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      await env.DB.prepare(
        `INSERT INTO media_studio_meta (file_key, deleted_at, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(file_key) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at`
      ).bind(fileKey, nowIso, nowIso).run();
      return json({ ok: true, trashed: true, file_key: fileKey });
    }

    // 6. RESTORE FILE FROM TRASH
    if (action === 'restore_file') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      await env.DB.prepare(
        `INSERT INTO media_studio_meta (file_key, deleted_at, updated_at)
         VALUES (?, '', ?)
         ON CONFLICT(file_key) DO UPDATE SET deleted_at = '', updated_at = excluded.updated_at`
      ).bind(fileKey, nowIso).run();
      return json({ ok: true, restored: true, file_key: fileKey });
    }

    // 7. PERMANENT DELETE (WITH CROSS-HUB 'WHERE USED' REFERENCE GUARD)
    if (action === 'delete_permanent') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      const corpus = await loadCrossHubCorpus(env.DB);
      const usedIn = findUsedInCorpus(corpus, fileKey, `/files/${fileKey}`);
      if (usedIn.length > 0 && !body.confirm_in_use) {
        return json({
          ok: false,
          code: 'FILE_IN_USE',
          error: `Blocked: "${fileKey}" is actively referenced in ${usedIn.length} live content record(s). Confirm force deletion to proceed.`,
          usedIn
        }, 409);
      }

      if (bucket && typeof bucket.delete === 'function') {
        await bucket.delete(fileKey).catch(() => {});
      }
      if (schema.hasLegacyCols) {
        await env.DB.prepare('DELETE FROM media_files WHERE file_key = ? OR r2_key = ?').bind(fileKey, fileKey).run();
      } else {
        await env.DB.prepare('DELETE FROM media_files WHERE file_key = ?').bind(fileKey).run();
      }
      await env.DB.prepare('DELETE FROM media_studio_meta WHERE file_key = ?').bind(fileKey).run();

      await invalidateEdgePaths(request, [`/files/${fileKey}`]).catch(() => {});
      await invalidateAllPublicCaches(request, [`/files/${fileKey}`]).catch(() => {});

      return json({ ok: true, deleted: true, file_key: fileKey, referencesAtDelete: usedIn.length }, 200, { 'X-CSO-Cache-Purged': '1' });
    }

    // 8. BULK ACTIONS (move_folder | trash | restore)
    if (action === 'bulk_action') {
      const op = String(body.op || '').trim();
      const keys = Array.isArray(body.file_keys) ? body.file_keys.map((k) => String(k || '').trim()).filter(Boolean).slice(0, 100) : [];
      if (!keys.length) return json({ ok: false, error: 'Select at least one file.' }, 400);
      if (!['move_folder', 'trash', 'restore'].includes(op)) {
        return json({ ok: false, error: `Unknown bulk op: ${op}` }, 400);
      }

      const targetSlug = op === 'move_folder' ? normalizeFolderSlug(body.folder_slug || body.folder) : '';
      const targetLabel = targetSlug ? folderLabelFromSlug(targetSlug) : '';
      let affected = 0;

      for (const k of keys) {
        if (op === 'move_folder') {
          await env.DB.prepare(
            `INSERT INTO media_studio_meta (file_key, folder_slug, updated_at)
             VALUES (?, ?, ?)
             ON CONFLICT(file_key) DO UPDATE SET folder_slug = excluded.folder_slug, updated_at = excluded.updated_at`
          ).bind(k, targetSlug, nowIso).run();
          if (schema.hasLegacyCols) {
            await env.DB.prepare('UPDATE media_files SET folder = ?, updated_at = ? WHERE file_key = ? OR r2_key = ?').bind(targetLabel, nowIso, k, k).run().catch(() => {});
          } else {
            await env.DB.prepare('UPDATE media_files SET folder = ? WHERE file_key = ?').bind(targetLabel, k).run().catch(() => {});
          }
          affected += 1;
        } else if (op === 'trash') {
          await env.DB.prepare(
            `INSERT INTO media_studio_meta (file_key, deleted_at, updated_at)
             VALUES (?, ?, ?)
             ON CONFLICT(file_key) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at`
          ).bind(k, nowIso, nowIso).run();
          affected += 1;
        } else if (op === 'restore') {
          await env.DB.prepare(
            `INSERT INTO media_studio_meta (file_key, deleted_at, updated_at)
             VALUES (?, '', ?)
             ON CONFLICT(file_key) DO UPDATE SET deleted_at = '', updated_at = excluded.updated_at`
          ).bind(k, nowIso).run();
          affected += 1;
        }
      }

      return json({ ok: true, op, affected, folder_slug: targetSlug });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

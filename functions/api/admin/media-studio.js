/**
 * Admin Studio — Media & PDF Vault Studio + Cloud Storage Folders & Link Manager API (v534)
 * Routes:
 *   GET/POST /api/admin/media-studio       (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET/HEAD /go/cloud/:slug               (Edge Cloud Router with access gates, expiry 410, mirror failover)
 *   GET      /api/public/media-cloud       (Public SWR verified cloud links)
 *   GET      /api/public/media-lite?key=.. (Public SWR low-data Lite Reader Markdown <= 25 KB)
 * Non-destructive companion tables — preserves 100% of existing media_files, studio_ai_logs,
 * Bucket A tables & R2 CSO_FILES objects.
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
import { requireCandidateSession } from '../../_lib/candidate-hub-governance.js';
import { verifyMagicBytes } from '../../_lib/security-waf-v556.js';
import { CSO_SHELL_HEAD_LINKS, CSO_SHELL_HEADER, CSO_SHELL_FOOTER } from '../../_lib/ssr-shell.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const PUBLIC_SWR_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

function json(data, status = 200, extraHeaders = {}, baseHeaders = NO_STORE_HEADERS) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...baseHeaders, ...extraHeaders }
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

export const CLOUD_PROVIDERS = {
  google_drive: 'Google Drive',
  mega: 'MEGA Cloud',
  dropbox: 'Dropbox',
  onedrive: 'OneDrive / SharePoint',
  oracle: 'Oracle Object Storage',
  internet_archive: 'Internet Archive',
  github: 'GitHub',
  custom: 'Custom Cloud'
};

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

async function safeFirst(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    return await stmt.first();
  } catch {
    return null;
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

function slugify(raw, fallback = 'cloud-pack') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  return s || fallback;
}

function safeExternalUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript)\s*:/i.test(s)) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    return u.toString().slice(0, 1200); // Preserves MEGA #decryption fragments cleanly
  } catch {
    return '';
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

/**
 * Auto-detects cloud provider, folder vs file kind, Google Drive direct/embed URLs,
 * Dropbox direct download URL (?dl=1), while strictly preserving MEGA # hash fragments.
 */
export function parseCloudUrl(rawUrl) {
  const cleanUrl = safeExternalUrl(rawUrl);
  if (!cleanUrl) return null;
  let u;
  try {
    u = new URL(cleanUrl);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  const path = u.pathname;
  let provider = 'custom';
  let itemKind = 'file';
  let directUrl = '';
  let embedUrl = '';
  let driveId = '';

  if (host === 'drive.google.com' || host === 'docs.google.com') {
    provider = 'google_drive';
    const folderMatch = path.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    const fileMatch = path.match(/\/(?:file|document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/);
    const paramId = u.searchParams.get('id') || '';
    if (folderMatch) {
      itemKind = 'folder';
      driveId = folderMatch[1];
      embedUrl = `https://drive.google.com/embeddedfolderview?id=${driveId}#list`;
      directUrl = cleanUrl;
    } else if (fileMatch || paramId) {
      itemKind = 'file';
      driveId = (fileMatch && fileMatch[1]) || paramId;
      directUrl = `https://drive.google.com/uc?export=download&id=${driveId}`;
      embedUrl = `https://drive.google.com/file/d/${driveId}/preview`;
    }
  } else if (host === 'mega.nz' || host === 'mega.co.nz' || host.endsWith('.mega.nz')) {
    provider = 'mega';
    itemKind = /\/folder\/|#F!/i.test(cleanUrl) ? 'folder' : 'file';
    directUrl = cleanUrl; // Preserve exact #decryptionKey fragment
  } else if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) {
    provider = 'dropbox';
    itemKind = /\/(?:sh|scl\/fo)\//i.test(path) ? 'folder' : 'file';
    const du = new URL(cleanUrl);
    du.searchParams.set('dl', '1');
    directUrl = du.toString();
  } else if (host === '1drv.ms' || host === 'onedrive.live.com' || host.endsWith('.sharepoint.com')) {
    provider = 'onedrive';
    itemKind = /\/:f:|folder/i.test(cleanUrl) ? 'folder' : 'file';
    directUrl = cleanUrl;
  } else if (/^objectstorage\.[a-z0-9-]+\.oraclecloud\.com$/i.test(host)) {
    provider = 'oracle';
    itemKind = path.endsWith('/') ? 'folder' : 'file';
    directUrl = cleanUrl;
  } else if (host === 'archive.org' || host.endsWith('.archive.org')) {
    provider = 'internet_archive';
    itemKind = /\/details\//i.test(path) ? 'folder' : 'file';
    directUrl = cleanUrl;
  } else if (host === 'github.com' || host === 'raw.githubusercontent.com') {
    provider = 'github';
    itemKind = /\/tree\//i.test(path) ? 'folder' : 'file';
    directUrl = cleanUrl;
  } else {
    itemKind = path.endsWith('/') ? 'folder' : 'file';
    directUrl = cleanUrl;
  }

  return {
    target_url: cleanUrl,
    provider,
    provider_label: CLOUD_PROVIDERS[provider] || 'Custom Cloud',
    item_kind: itemKind,
    direct_url: directUrl,
    embed_url: embedUrl,
    drive_id: driveId
  };
}

let schemaReady = null;
export async function ensureMediaVaultSchema(db) {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      await ensureMediaFilesSchema(db);
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS media_studio_meta (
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
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS media_cloud_links (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          provider TEXT NOT NULL DEFAULT 'google_drive',
          item_kind TEXT NOT NULL DEFAULT 'folder',
          title_en TEXT NOT NULL,
          title_or TEXT DEFAULT '',
          description_en TEXT DEFAULT '',
          description_or TEXT DEFAULT '',
          target_url TEXT NOT NULL,
          direct_url TEXT DEFAULT '',
          embed_url TEXT DEFAULT '',
          mirror_url TEXT DEFAULT '',
          auto_failover INTEGER DEFAULT 1,
          access_gate TEXT DEFAULT 'public',
          archive_password TEXT DEFAULT '',
          expires_at TEXT DEFAULT '',
          folder_slug TEXT DEFAULT 'Study PDFs',
          exam_track TEXT DEFAULT '',
          size_label TEXT DEFAULT '',
          items_count_label TEXT DEFAULT '',
          contents_json TEXT DEFAULT '[]',
          click_count INTEGER DEFAULT 0,
          last_checked_at TEXT DEFAULT '',
          last_http_status INTEGER DEFAULT 0,
          health_note TEXT DEFAULT '',
          is_pinned INTEGER DEFAULT 0,
          is_enabled INTEGER DEFAULT 1,
          deleted_at TEXT DEFAULT '',
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS media_extracted_text (
          asset_key TEXT PRIMARY KEY,
          source_kind TEXT NOT NULL DEFAULT 'r2',
          markdown_text TEXT DEFAULT '',
          byte_length INTEGER DEFAULT 0,
          pii_warning TEXT DEFAULT '',
          authenticity_note TEXT DEFAULT '',
          updated_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS media_revisions (
          id TEXT PRIMARY KEY,
          entity_kind TEXT NOT NULL,
          entity_key TEXT NOT NULL,
          label TEXT NOT NULL,
          snapshot_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`)
      ]);
      // Additive column for inline vs attachment disposition control
      await db.prepare("ALTER TABLE media_studio_meta ADD COLUMN disposition_mode TEXT DEFAULT 'inline'").run().catch(() => {});
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

async function saveMediaRevision(db, entityKind, entityKey, label, snapshot) {
  if (!db || !entityKey) return;
  const id = `mrev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare(
    'INSERT INTO media_revisions (id, entity_kind, entity_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(id, String(entityKind), String(entityKey), String(label || 'Snapshot').slice(0, 140), JSON.stringify(snapshot || {}), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM media_revisions
    WHERE entity_kind = ? AND entity_key = ? AND id NOT IN (
      SELECT id FROM media_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(entityKind), String(entityKey), String(entityKind), String(entityKey)).run().catch(() => {});
}

// Fast batched cross-hub "Where Used" corpus loader across all core Bucket A hubs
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

function findUsedInCorpus(corpus, needles = []) {
  const valid = needles.filter((n) => typeof n === 'string' && n.trim().length >= 5);
  if (!valid.length) return [];
  const refs = [];
  const seen = new Set();
  for (const row of corpus) {
    let hit = false;
    for (const n of valid) {
      if (row.blob.includes(n)) { hit = true; break; }
    }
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
  if (/\.(?:pptx?|odp)$/.test(k) || m.includes('powerpoint') || m.includes('presentation')) return 'ppt';
  if (/\.(?:docx?|rtf)$/.test(k) || m.includes('msword') || m.includes('wordprocessingml')) return 'doc';
  if (/\.(?:xlsx?|csv)$/.test(k) || m.includes('excel') || m.includes('spreadsheet') || m.startsWith('text/csv')) return 'sheet';
  return 'doc';
}

export function inferFormatLabel(mime, fileKey) {
  const k = String(fileKey || '').toLowerCase();
  const m = String(mime || '').toLowerCase();
  if (k.endsWith('.pdf') || m === 'application/pdf') return 'PDF';
  if (k.endsWith('.pptx') || k.endsWith('.ppt') || m.includes('powerpoint') || m.includes('presentation')) return 'PPT';
  if (k.endsWith('.docx') || k.endsWith('.doc') || m.includes('msword') || m.includes('wordprocessingml')) return 'DOC';
  if (k.endsWith('.xlsx') || k.endsWith('.xls') || m.includes('excel') || m.includes('spreadsheet')) return 'Excel';
  if (k.endsWith('.csv') || m.startsWith('text/csv')) return 'CSV';
  if (m.startsWith('image/') || /\.(?:webp|png|jpe?g)$/.test(k)) return 'Photo';
  return 'File';
}

async function loadVaultState(db) {
  const schema = await ensureMediaFilesSchema(db);
  await ensureMediaVaultSchema(db);

  const selectCols = schema.hasLegacyCols
    ? 'id, file_key, r2_key, original_name, original_filename, title_en, title_or, alt_or_caption_en, alt_or_caption_or, folder, mime_type, size_bytes, file_size_bytes, sha256_hash, public_url, uploaded_by, created_at, updated_at'
    : 'id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at';

  const [fileRows, metaRows, liteRows, cloudRows, corpus] = await Promise.all([
    safeAll(db, `SELECT ${selectCols} FROM media_files ORDER BY created_at DESC LIMIT 600`),
    safeAll(db, 'SELECT * FROM media_studio_meta'),
    safeAll(db, 'SELECT asset_key, byte_length, pii_warning, authenticity_note, updated_at FROM media_extracted_text'),
    safeAll(db, 'SELECT * FROM media_cloud_links ORDER BY is_pinned DESC, updated_at DESC LIMIT 400'),
    loadCrossHubCorpus(db)
  ]);

  const metaMap = new Map();
  for (const m of metaRows) metaMap.set(String(m.file_key || ''), m);
  const liteMap = new Map();
  for (const l of liteRows) liteMap.set(String(l.asset_key || ''), l);

  const shaCounts = new Map();
  const activeItems = [];
  const trashedItems = [];

  for (const r of fileRows) {
    const fileKey = String(r.file_key || r.r2_key || '').trim();
    if (!fileKey) continue;
    const meta = metaMap.get(fileKey) || null;
    const lite = liteMap.get(fileKey) || null;
    const originalName = String(r.original_name || r.original_filename || fileKey.split('/').pop() || fileKey);
    const mimeType = String(r.mime_type || inferMimeFromKey(fileKey));
    const sizeBytes = Number(r.size_bytes || r.file_size_bytes || 0);
    const cleanUrl = r.file_key
      ? `/files/${r.file_key}`
      : (r.public_url ? String(r.public_url) : `/files/${fileKey}`);
    const folderSlugVal = normalizeFolderSlug(meta?.folder_slug || r.folder, mimeType, fileKey);
    const sha256 = String(meta?.sha256_hex || r.sha256_hash || '');
    const deletedAt = String(meta?.deleted_at || '').trim();
    if (sha256 && !deletedAt) shaCounts.set(sha256, (shaCounts.get(sha256) || 0) + 1);
    const usedIn = findUsedInCorpus(corpus, [fileKey, cleanUrl]);

    const item = {
      id: String(r.id || fileKey),
      file_key: fileKey,
      original_name: originalName,
      title_en: String(meta?.title_en || r.title_en || originalName),
      title_or: String(meta?.title_or || r.title_or || ''),
      alt_text_en: String(meta?.alt_text_en || r.alt_or_caption_en || ''),
      alt_text_or: String(meta?.alt_text_or || r.alt_or_caption_or || ''),
      folder_slug: folderSlugVal,
      folder_label: folderLabelFromSlug(folderSlugVal),
      mime_type: mimeType,
      mime_group: inferMimeGroup(mimeType, fileKey),
      format_label: inferFormatLabel(mimeType, fileKey),
      size_bytes: sizeBytes,
      size_label: fmtBytes(sizeBytes),
      sha256_hex: sha256,
      disposition_mode: meta?.disposition_mode === 'attachment' ? 'attachment' : 'inline',
      has_lite_text: Boolean(lite && Number(lite.byte_length || 0) > 0),
      lite_byte_length: Number(lite?.byte_length || 0),
      pii_warning: String(lite?.pii_warning || ''),
      authenticity_note: String(lite?.authenticity_note || ''),
      is_pinned: Number(meta?.is_pinned || 0) ? 1 : 0,
      clean_url: cleanUrl,
      uploaded_by: String(r.uploaded_by || 'Admin'),
      created_at: String(r.created_at || ''),
      updated_at: String(meta?.updated_at || r.updated_at || r.created_at || ''),
      deleted_at: deletedAt,
      usedIn,
      isInUse: usedIn.length > 0
    };

    if (deletedAt) trashedItems.push(item);
    else activeItems.push(item);
  }

  for (const it of activeItems) {
    it.isDuplicate = Boolean(it.sha256_hex && (shaCounts.get(it.sha256_hex) || 0) > 1);
  }

  activeItems.sort((a, b) => {
    if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
  trashedItems.sort((a, b) => String(b.deleted_at || '').localeCompare(String(a.deleted_at || '')));

  const nowMs = Date.now();
  const activeCloudLinks = [];
  const trashedCloudLinks = [];

  for (const c of cloudRows) {
    const slug = String(c.slug || '');
    const goUrl = `/go/cloud/${slug}`;
    const usedIn = findUsedInCorpus(corpus, [goUrl, c.target_url]);
    const expMs = c.expires_at ? Date.parse(String(c.expires_at)) : NaN;
    const isExpired = !isNaN(expMs) && expMs < nowMs;
    const isExpiringSoon = !isNaN(expMs) && expMs >= nowMs && expMs <= nowMs + 7 * 86400000;
    const isBroken = Number(c.last_http_status || 0) >= 400;
    const obj = {
      ...c,
      provider_label: CLOUD_PROVIDERS[c.provider] || 'Custom Cloud',
      go_url: goUrl,
      contents: parseJson(c.contents_json, []),
      usedIn,
      isInUse: usedIn.length > 0,
      isExpired,
      isExpiringSoon,
      isBroken
    };
    if (String(c.deleted_at || '').trim()) trashedCloudLinks.push(obj);
    else activeCloudLinks.push(obj);
  }

  return { activeItems, trashedItems, activeCloudLinks, trashedCloudLinks, schema };
}

async function probeSingleCloudLink(link) {
  const target = safeExternalUrl(link.target_url);
  if (!target) {
    return { status: 400, note: 'Invalid target URL' };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    let res = await fetch(target, { method: 'HEAD', redirect: 'follow', signal: ctrl.signal });
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(target, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
    }
    clearTimeout(timer);
    const finalUrl = String(res.url || '').toLowerCase();
    let status = res.status;
    let note = 'Healthy';
    if (finalUrl.includes('accounts.google.com') || finalUrl.includes('login.live.com') || finalUrl.includes('login.microsoftonline.com')) {
      status = 403;
      note = 'Private / login wall detected — set link sharing to Anyone with link';
    } else if (status === 429) {
      note = 'Rate-limited / quota exceeded (HTTP 429) — mirror failover recommended';
    } else if (status >= 400) {
      note = `HTTP ${status} error — check link or activate mirror`;
    } else if (link.provider === 'google_drive' && res.headers.get('content-type')?.includes('text/html') && link.item_kind === 'file') {
      const sample = await res.text().catch(() => '');
      if (/download quota exceeded|too many users have viewed/i.test(sample)) {
        status = 429;
        note = 'Google Drive download quota exceeded — mirror failover active';
      }
    }
    return { status, note };
  } catch (err) {
    clearTimeout(timer);
    return { status: 504, note: `Probe timeout/network error: ${String(err?.message || 'unreachable').slice(0, 90)}` };
  }
}

function renderStatusHtml(title, message, status) {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} — Common Sense Odisha</title>${CSO_SHELL_HEAD_LINKS}</head><body>${CSO_SHELL_HEADER}<main id="main-content" class="container cso-detail-page"><section class="cso-detail-card"><h1>${esc(title)}</h1><p>${esc(message)}</p><p><a href="/">Return to Common Sense Odisha →</a></p></section></main>${CSO_SHELL_FOOTER}</body></html>`;
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, max-age=0' }
  });
}

// ============================================================================
// PUBLIC EDGE ROUTER: GET/HEAD /go/cloud/:slug
// ============================================================================
export async function handlePublicCloudRedirect(request, env, ctx, rawSlug) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  if (!env || !env.DB) return renderStatusHtml('Service Unavailable', 'Database binding unavailable.', 503);

  const slug = String(rawSlug || '').trim().replace(/^\/+|\/+$/g, '').slice(0, 120);
  if (!slug || !/^[a-z0-9._-]+$/i.test(slug)) {
    return renderStatusHtml('Cloud Link Not Found', 'The requested cloud folder or file link is invalid.', 404);
  }

  await ensureMediaVaultSchema(env.DB);
  const row = await safeFirst(
    env.DB,
    "SELECT * FROM media_cloud_links WHERE slug = ? AND is_enabled = 1 AND COALESCE(deleted_at, '') = '' LIMIT 1",
    [slug]
  );
  if (!row) {
    const wantsJson = String(request.headers.get('accept') || '').includes('application/json');
    if (wantsJson) return json({ ok: false, error: 'Cloud link not found or disabled' }, 404);
    return renderStatusHtml('Cloud Archive Not Found', 'This CSOdisha cloud archive link does not exist or has been archived.', 404);
  }

  // Enforce 3-tier access gate
  if (row.access_gate === 'students_only') {
    let studentOk = false;
    try {
      const s = await requireCandidateSession(request, env);
      studentOk = Boolean(s && s.session);
    } catch {
      studentOk = false;
    }
    if (!studentOk) {
      const origin = new URL(request.url).origin;
      return Response.redirect(`${origin}/candidate-hub/?next=${encodeURIComponent(`/go/cloud/${slug}`)}`, 302);
    }
  } else if (row.access_gate === 'admin_only') {
    let adminOk = false;
    try {
      const a = await requireAdmin(request, env);
      adminOk = Boolean(a);
    } catch {
      adminOk = false;
    }
    if (!adminOk) {
      return json({ ok: false, error: 'Admin authorization required for this cloud archive.' }, 401);
    }
  }

  // Check Oracle PAR / share expiry
  if (row.expires_at) {
    const expMs = Date.parse(String(row.expires_at));
    if (!isNaN(expMs) && expMs < Date.now()) {
      const wantsJson = String(request.headers.get('accept') || '').includes('application/json');
      if (wantsJson) return json({ ok: false, code: 'ARCHIVE_EXPIRED', error: 'This cloud archive share link has expired and is being refreshed.' }, 410);
      return renderStatusHtml('Archive Expired / Updating', `"${row.title_en}" expired on ${String(row.expires_at).slice(0, 10)}. CSOdisha Editorial is refreshing the archive link.`, 410);
    }
  }

  // Primary + Mirror automatic anti-quota failover
  const useMirror = Number(row.auto_failover) === 1 && Number(row.last_http_status || 0) >= 400 && safeExternalUrl(row.mirror_url);
  const destUrl = useMirror ? safeExternalUrl(row.mirror_url) : safeExternalUrl(row.target_url);
  if (!destUrl) {
    return renderStatusHtml('Invalid Destination', 'No valid destination URL is configured for this cloud archive.', 404);
  }

  const bump = env.DB.prepare('UPDATE media_cloud_links SET click_count = click_count + 1 WHERE id = ?').bind(row.id).run().catch(() => {});
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(bump);

  const res = Response.redirect(destUrl, 302);
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-store, max-age=0');
  headers.set('X-CSO-Cloud-Failover', useMirror ? 'mirror' : 'primary');
  return new Response(null, { status: 302, headers });
}

// ============================================================================
// PUBLIC ENDPOINTS: GET /api/public/media-cloud & GET /api/public/media-lite
// ============================================================================
export async function handlePublicMediaCloudApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_SWR_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405, {}, PUBLIC_SWR_HEADERS);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  await ensureMediaVaultSchema(env.DB);
  const url = new URL(request.url);
  const folder = String(url.searchParams.get('folder') || '').trim();
  const track = String(url.searchParams.get('exam_track') || '').trim();

  const rows = await safeAll(
    env.DB,
    `SELECT id, slug, provider, item_kind, title_en, title_or, description_en, description_or,
            embed_url, access_gate, archive_password, expires_at, folder_slug, exam_track,
            size_label, items_count_label, contents_json, click_count, is_pinned, updated_at
     FROM media_cloud_links
     WHERE is_enabled = 1 AND COALESCE(deleted_at, '') = '' AND access_gate != 'admin_only'
     ORDER BY is_pinned DESC, updated_at DESC LIMIT 200`
  );

  const items = rows
    .filter((r) => (!folder || String(r.folder_slug || '').toLowerCase() === folder.toLowerCase()))
    .filter((r) => (!track || String(r.exam_track || '').toLowerCase().includes(track.toLowerCase())))
    .map((r) => ({
      ...r,
      provider_label: CLOUD_PROVIDERS[r.provider] || 'Custom Cloud',
      go_url: `/go/cloud/${r.slug}`,
      contents: parseJson(r.contents_json, [])
    }));

  return json({ ok: true, total: items.length, items, syncedAt: new Date().toISOString() }, 200, {}, PUBLIC_SWR_HEADERS);
}

export async function handlePublicMediaLiteApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_SWR_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405, {}, PUBLIC_SWR_HEADERS);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  const key = String(new URL(request.url).searchParams.get('key') || '').trim().replace(/^\/+/, '');
  if (!key) return json({ ok: false, error: 'Missing ?key= parameter' }, 400, {}, PUBLIC_SWR_HEADERS);

  await ensureMediaVaultSchema(env.DB);
  const row = await safeFirst(
    env.DB,
    'SELECT asset_key, source_kind, markdown_text, byte_length, authenticity_note, updated_at FROM media_extracted_text WHERE asset_key = ?',
    [key]
  );
  if (!row || !row.markdown_text) {
    return json({ ok: false, error: 'Lite Reader text not available for this asset yet.' }, 404, {}, PUBLIC_SWR_HEADERS);
  }

  return json({
    ok: true,
    asset_key: row.asset_key,
    source_kind: row.source_kind,
    markdown_text: String(row.markdown_text).slice(0, 25000),
    byte_length: Number(row.byte_length || 0),
    authenticity_note: row.authenticity_note || '',
    updated_at: row.updated_at
  }, 200, {}, PUBLIC_SWR_HEADERS);
}

// ============================================================================
// V554 HELPERS: SHA-256 UNUSED DUPLICATE PLANNER & OFFICE XML (.PPTX/.DOCX/.XLSX) FALLBACK
// ============================================================================
function computeUnusedDuplicates(activeItems) {
  const byHash = new Map();
  for (const it of (activeItems || [])) {
    const h = String(it.sha256_hex || '').trim().toLowerCase();
    if (!h) continue;
    if (!byHash.has(h)) byHash.set(h, []);
    byHash.get(h).push(it);
  }
  const unusedDuplicates = [];
  for (const [, group] of byHash.entries()) {
    if (group.length < 2) continue;
    const sorted = group.slice().sort((a, b) => {
      if (Boolean(a.isInUse) !== Boolean(b.isInUse)) return a.isInUse ? -1 : 1;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });
    const keeper = sorted[0];
    for (let i = 1; i < sorted.length; i += 1) {
      const cand = sorted[i];
      if (!cand.isInUse && cand.file_key !== keeper.file_key) {
        unusedDuplicates.push(cand);
      }
    }
  }
  const reclaimableBytes = unusedDuplicates.reduce((s, it) => s + Number(it.size_bytes || 0), 0);
  return {
    items: unusedDuplicates,
    count: unusedDuplicates.length,
    reclaimableBytes,
    reclaimableLabel: fmtBytes(reclaimableBytes)
  };
}

async function inflateRawBytes(compressedBytes) {
  if (typeof DecompressionStream !== 'function') return null;
  try {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

async function extractOfficeXmlFallback(ab, fileName, ext) {
  const bytes = new Uint8Array(ab);
  if (bytes.length < 30 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) return '';
  const view = new DataView(ab);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const entries = [];

  // Locate ZIP End of Central Directory (EOCD)
  let eocdOffset = -1;
  const searchStart = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= searchStart; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return '';

  const cdCount = view.getUint16(eocdOffset + 10, true);
  let cdOff = view.getUint32(eocdOffset + 16, true);
  for (let i = 0; i < cdCount && cdOff + 46 <= bytes.length; i += 1) {
    if (view.getUint32(cdOff, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOff + 10, true);
    const compSize = view.getUint32(cdOff + 20, true);
    const nameLen = view.getUint16(cdOff + 28, true);
    const extraLen = view.getUint16(cdOff + 30, true);
    const commentLen = view.getUint16(cdOff + 32, true);
    const localOff = view.getUint32(cdOff + 42, true);
    const name = decoder.decode(bytes.subarray(cdOff + 46, cdOff + 46 + nameLen));
    cdOff += 46 + nameLen + extraLen + commentLen;

    const isTarget =
      (ext === 'pptx' && /^ppt\/slides\/slide\d+\.xml$/i.test(name)) ||
      (ext === 'docx' && /^word\/document\.xml$/i.test(name)) ||
      (ext === 'xlsx' && /^xl\/(?:sharedStrings|worksheets\/sheet\d+)\.xml$/i.test(name));
    if (!isTarget) continue;

    if (localOff + 30 > bytes.length || view.getUint32(localOff, true) !== 0x04034b50) continue;
    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > bytes.length) continue;

    const rawSlice = bytes.subarray(dataStart, dataStart + compSize);
    let plainBytes = null;
    if (method === 0) plainBytes = rawSlice;
    else if (method === 8) plainBytes = await inflateRawBytes(rawSlice);
    if (!plainBytes) continue;

    const xml = decoder.decode(plainBytes);
    entries.push({ name, xml });
    if (entries.length >= 60) break;
  }

  if (!entries.length) return '';
  entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  if (ext === 'pptx') {
    const out = [`# ${fileName} (Lite Slide Text)`];
    for (const ent of entries) {
      const numMatch = ent.name.match(/slide(\d+)\.xml/i);
      const slideNum = numMatch ? numMatch[1] : '?';
      const chunks = [];
      const re = /<a:t[^>]*>([\s\S]*?)<\/a:t>/gi;
      let m;
      while ((m = re.exec(ent.xml)) !== null) {
        const txt = decodeXmlEntities(m[1]);
        if (txt) chunks.push(txt);
      }
      if (chunks.length) {
        out.push('', `## Slide ${slideNum}`, chunks.join(' '));
      }
    }
    return out.length > 1 ? out.join('\n') : '';
  }

  if (ext === 'docx') {
    const paras = [];
    const pRe = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/gi;
    let pm;
    while ((pm = pRe.exec(entries[0].xml)) !== null) {
      const runs = [];
      const tRe = /<w:t[^>]*>([\s\S]*?)<\/w:t>/gi;
      let tm;
      while ((tm = tRe.exec(pm[1])) !== null) {
        const txt = decodeXmlEntities(tm[1]);
        if (txt) runs.push(txt);
      }
      if (runs.length) paras.push(runs.join(''));
    }
    return paras.length ? `# ${fileName} (Lite Document Text)\n\n${paras.join('\n\n')}` : '';
  }

  if (ext === 'xlsx') {
    const tokens = [];
    for (const ent of entries) {
      const tRe = /<t[^>]*>([\s\S]*?)<\/t>/gi;
      let tm;
      while ((tm = tRe.exec(ent.xml)) !== null) {
        const txt = decodeXmlEntities(tm[1]);
        if (txt) tokens.push(txt);
      }
    }
    return tokens.length ? `# ${fileName} (Lite Spreadsheet Text)\n\n${tokens.slice(0, 400).join(' | ')}` : '';
  }

  return '';
}

// ============================================================================
// ADMIN ENDPOINT: GET & POST /api/admin/media-studio (+ /media, /media-vault)
// ============================================================================
export async function handleAdminMediaStudioApi(request, env, ctx) {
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
    const url = new URL(request.url);
    const reqKind = String(url.searchParams.get('entityKind') || '').trim();
    const reqKey = String(url.searchParams.get('entityKey') || '').trim();

    const [{ activeItems, trashedItems, activeCloudLinks, trashedCloudLinks }, revisions] = await Promise.all([
      loadVaultState(env.DB),
      (reqKind && reqKey)
        ? safeAll(env.DB, 'SELECT id, entity_kind, entity_key, label, created_at FROM media_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5', [reqKind, reqKey])
        : Promise.resolve([])
    ]);

    const totalStorageBytes = activeItems.reduce((s, it) => s + Number(it.size_bytes || 0), 0);
    const inUseR2 = activeItems.filter((it) => it.isInUse).length;
    const inUseCloud = activeCloudLinks.filter((c) => c.isInUse).length;
    const brokenOrExpiring = activeCloudLinks.filter((c) => c.isBroken || c.isExpired || c.isExpiringSoon).length;
    const totalCloudClicks = activeCloudLinks.reduce((s, c) => s + Number(c.click_count || 0), 0);
    const dupSummary = computeUnusedDuplicates(activeItems);
    const largeUnoptimizedImages = activeItems.filter((it) => (
      /^image\/(?:png|jpeg|jpg)$/i.test(String(it.mime_type || '')) && Number(it.size_bytes || 0) > 400 * 1024
    )).length;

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
      providers: CLOUD_PROVIDERS,
      limits: { docMaxBytes: MAX_DOC_BYTES, imageMaxBytes: MAX_IMAGE_BYTES },
      kpis: {
        totalR2Files: activeItems.length,
        totalCloudLinks: activeCloudLinks.length,
        totalFiles: activeItems.length + activeCloudLinks.length,
        totalStorageBytes,
        totalStorageLabel: fmtBytes(totalStorageBytes),
        activeReferenced: inUseR2 + inUseCloud,
        inUseFiles: inUseR2,
        unusedFiles: activeItems.length - inUseR2,
        brokenOrExpiring,
        totalCloudClicks,
        trashedFiles: trashedItems.length,
        trashedCloudLinks: trashedCloudLinks.length,
        missingOdiaMeta: activeItems.filter((it) => !String(it.title_or || '').trim()).length,
        unusedDuplicateCount: dupSummary.count,
        reclaimableDuplicateBytes: dupSummary.reclaimableBytes,
        reclaimableDuplicateLabel: dupSummary.reclaimableLabel,
        largeUnoptimizedImages
      },
      folderCounts,
      items: activeItems,
      files: activeItems,
      trashedItems,
      cloudLinks: activeCloudLinks,
      trashedCloudLinks,
      revisions
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    await ensureMediaVaultSchema(env.DB);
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
      if (!file || typeof file === 'string') return json({ ok: false, error: 'Select a valid file to upload.' }, 400);

      const ab = await file.arrayBuffer();
      const bytes = new Uint8Array(ab);
      const magicCheck = verifyMagicBytes(bytes, file.name, file.type);
      if (!magicCheck.ok) {
        return json({ ok: false, error: magicCheck.reason || 'File rejected by Magic-Byte Upload Guard.' }, 400);
      }
      let validated;
      try {
        validated = validateUploadFile({ name: file.name, type: file.type, size: file.size, bytes });
      } catch (valErr) {
        return json({ ok: false, error: valErr?.message || 'File failed security validation.' }, valErr?.status || 400);
      }

      const sha256 = await sha256Hex(bytes);

      if (action === 'replace_r2_blob') {
        const fileKey = String(form.get('file_key') || '').trim().replace(/^\/+/, '');
        if (!fileKey || fileKey.includes('..') || fileKey.includes('\\')) {
          return json({ ok: false, error: 'Valid file_key is required for in-place replacement.' }, 400);
        }
        const keyExt = fileKey.includes('.') ? fileKey.slice(fileKey.lastIndexOf('.') + 1).toLowerCase() : '';
        if (HARD_BLOCKED_EXTENSIONS.has(keyExt)) {
          return json({ ok: false, error: 'Target file_key uses a blocked extension.' }, 400);
        }

        const prevMeta = await safeFirst(env.DB, 'SELECT * FROM media_studio_meta WHERE file_key = ?', [fileKey]);
        if (prevMeta) await saveMediaRevision(env.DB, 'r2_file', fileKey, 'Before R2 blob replace', prevMeta);

        await bucket.put(fileKey, ab, {
          httpMetadata: { contentType: validated.mimeType, cacheControl: 'public, max-age=31536000, immutable' },
          customMetadata: { original_name: validated.originalName, replaced_by: actorEmail, replaced_at: nowIso, sha256 }
        });

        if (schema.hasLegacyCols) {
          await env.DB.prepare(
            'UPDATE media_files SET mime_type = ?, size_bytes = ?, file_size_bytes = ?, sha256_hash = ?, updated_at = ? WHERE file_key = ? OR r2_key = ?'
          ).bind(validated.mimeType, validated.sizeBytes, validated.sizeBytes, sha256, nowIso, fileKey, fileKey).run();
        } else {
          await env.DB.prepare('UPDATE media_files SET mime_type = ?, size_bytes = ? WHERE file_key = ?').bind(validated.mimeType, validated.sizeBytes, fileKey).run();
        }

        await env.DB.prepare(
          `INSERT INTO media_studio_meta (file_key, sha256_hex, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(file_key) DO UPDATE SET sha256_hex = excluded.sha256_hex, updated_at = excluded.updated_at`
        ).bind(fileKey, sha256, nowIso).run();

        await invalidateEdgePaths(request, [`/files/${fileKey}`]).catch(() => {});
        await invalidateAllPublicCaches(request, [`/files/${fileKey}`]).catch(() => {});

        return json({
          ok: true, replaced: true, file_key: fileKey, clean_url: `/files/${fileKey}`,
          mime_type: validated.mimeType, size_bytes: validated.sizeBytes, size_label: fmtBytes(validated.sizeBytes),
          sha256_hex: sha256, updated_at: nowIso
        }, 200, { 'X-CSO-Cache-Purged': '1' });
      }

      // Check SHA-256 duplicate before uploading
      const dupRow = await safeFirst(env.DB, "SELECT file_key, title_en FROM media_studio_meta WHERE sha256_hex = ? AND COALESCE(deleted_at, '') = '' LIMIT 1", [sha256]);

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
        httpMetadata: { contentType: validated.mimeType, cacheControl: 'public, max-age=31536000, immutable' },
        customMetadata: { original_name: validated.originalName, folder: folderLabel, uploaded_by: actorEmail, sha256 }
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
          'INSERT INTO media_files (id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(fileId, fileKey, validated.originalName, folderLabel, validated.mimeType, validated.sizeBytes, actorEmail, nowIso).run();
      }

      await env.DB.prepare(
        `INSERT INTO media_studio_meta (file_key, title_en, folder_slug, sha256_hex, disposition_mode, updated_at)
         VALUES (?, ?, ?, ?, 'inline', ?)
         ON CONFLICT(file_key) DO UPDATE SET title_en = excluded.title_en, folder_slug = excluded.folder_slug, sha256_hex = excluded.sha256_hex, updated_at = excluded.updated_at`
      ).bind(fileKey, validated.originalName, folderSlugVal, sha256, nowIso).run();

      await invalidateAllPublicCaches(request, [cleanUrl]).catch(() => {});

      return json({
        ok: true,
        duplicateOf: dupRow ? { file_key: dupRow.file_key, title_en: dupRow.title_en } : null,
        item: {
          id: fileId, file_key: fileKey, original_name: validated.originalName, folder_slug: folderSlugVal,
          folder_label: folderLabel, mime_type: validated.mimeType, size_bytes: validated.sizeBytes,
          size_label: fmtBytes(validated.sizeBytes), sha256_hex: sha256, clean_url: cleanUrl, created_at: nowIso
        }
      }, 201, { 'X-CSO-Cache-Purged': '1' });
    }

    // ---------- JSON MUTATION ACTIONS ----------
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    // 1. SAVE R2 FILE METADATA (+ 5-version rollback snapshot)
    if (action === 'save_file_meta') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      const prev = await safeFirst(env.DB, 'SELECT * FROM media_studio_meta WHERE file_key = ?', [fileKey]);
      if (prev) await saveMediaRevision(env.DB, 'r2_file', fileKey, `Saved metadata (${prev.title_en || fileKey})`, prev);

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
           title_en = excluded.title_en, title_or = excluded.title_or, alt_text_en = excluded.alt_text_en,
           alt_text_or = excluded.alt_text_or, folder_slug = excluded.folder_slug, is_pinned = excluded.is_pinned, updated_at = excluded.updated_at`
      ).bind(fileKey, titleEn, titleOr, altEn, altOr, folderSlugVal, isPinned, nowIso).run();

      if (schema.hasLegacyCols) {
        await env.DB.prepare(
          'UPDATE media_files SET folder = ?, title_en = ?, title_or = ?, alt_or_caption_en = ?, alt_or_caption_or = ?, updated_at = ? WHERE file_key = ? OR r2_key = ?'
        ).bind(folderLabel, titleEn || fileKey, titleOr, altEn, altOr, nowIso, fileKey, fileKey).run().catch(() => {});
      } else {
        await env.DB.prepare('UPDATE media_files SET folder = ? WHERE file_key = ?').bind(folderLabel, fileKey).run().catch(() => {});
      }
      await invalidateAllPublicCaches(request).catch(() => {});
      return json({ ok: true, file_key: fileKey, folder_slug: folderSlugVal, updated_at: nowIso });
    }

    // 2. TOGGLE INLINE vs ATTACHMENT DISPOSITION
    if (action === 'toggle_disposition') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      const nextMode = body.disposition_mode === 'attachment' ? 'attachment' : 'inline';
      await env.DB.prepare(
        `INSERT INTO media_studio_meta (file_key, disposition_mode, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(file_key) DO UPDATE SET disposition_mode = excluded.disposition_mode, updated_at = excluded.updated_at`
      ).bind(fileKey, nextMode, nowIso).run();
      await invalidateEdgePaths(request, [`/files/${fileKey}`]).catch(() => {});
      return json({ ok: true, file_key: fileKey, disposition_mode: nextMode });
    }

    // 3. EXTRACT LITE READER MARKDOWN (env.AI.toMarkdown across PDF, PPT/PPTX, DOC/DOCX, XLS/XLSX/CSV + PII & .gov.in Authenticity Scan)
    if (action === 'extract_lite_text') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      if (!bucket) return json({ ok: false, error: 'R2 CSO_FILES bucket unavailable' }, 503);
      const obj = await bucket.get(fileKey);
      if (!obj) return json({ ok: false, error: `R2 object not found: ${fileKey}` }, 404);

      const ab = await obj.arrayBuffer();
      const fileName = fileKey.split('/').pop() || 'document.pdf';
      const mime = (obj.httpMetadata && obj.httpMetadata.contentType) || inferMimeFromKey(fileKey);
      const fmtLabel = inferFormatLabel(mime, fileKey);
      let mdText = '';

      if (env.AI && typeof env.AI.toMarkdown === 'function') {
        try {
          const out = await env.AI.toMarkdown([{ name: fileName, blob: new Blob([ab], { type: mime }) }]);
          const first = Array.isArray(out) ? out[0] : out;
          mdText = String(first?.data || first?.markdown || '').trim();
        } catch {
          mdText = '';
        }
      }
      if (!mdText && /\.(?:pptx|docx|xlsx)$/i.test(fileName)) {
        const officeExt = fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase();
        mdText = await extractOfficeXmlFallback(ab, fileName, officeExt).catch(() => '');
      }
      if (!mdText && (mime.startsWith('text/') || fileKey.toLowerCase().endsWith('.csv'))) {
        const rawText = new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(ab)).slice(0, 24000);
        if (fileKey.toLowerCase().endsWith('.csv') || mime.includes('csv')) {
          const lines = rawText.split(/\r?\n/).filter((l) => l.trim()).slice(0, 120);
          if (lines.length >= 1) {
            const cells = (line) => line.split(',').map((c) => c.replace(/^"|"$/g, '').replace(/\|/g, '/').trim());
            const hdr = cells(lines[0]);
            const rowsMd = [
              `# ${fileName} (Lite CSV View)`,
              '',
              `| ${hdr.join(' | ')} |`,
              `| ${hdr.map(() => '---').join(' | ')} |`,
              ...lines.slice(1).map((l) => `| ${cells(l).join(' | ')} |`)
            ];
            mdText = rowsMd.join('\n');
          }
        } else {
          mdText = rawText;
        }
      }
      if (!mdText) {
        mdText = `# ${fileName}\n\n*Low-data Lite Reader preview unavailable — Workers AI toMarkdown returned empty text for this ${fmtLabel} asset (${fmtBytes(ab.byteLength)}). Use Direct Download for full offline reading.*`;
      }
      const cleanMd = mdText.slice(0, 25000);
      const piiFlags = [];
      if (/\b\d{4}\s?\d{4}\s?\d{4}\b/.test(cleanMd)) piiFlags.push('Potential 12-digit Aadhaar pattern');
      if (/\b(?:\+91[\s-]?)?[6-9]\d{9}\b/.test(cleanMd)) piiFlags.push('Phone number pattern detected');
      const piiWarning = piiFlags.join(' · ');
      const govMatches = cleanMd.match(/https?:\/\/[^\s)]+\.(?:gov|nic|ac)\.in/gi) || [];
      const authenticityNote = govMatches.length
        ? `Verified official reference(s) found: ${[...new Set(govMatches)].slice(0, 3).join(', ')}`
        : 'No explicit .gov.in URL found inside document text — confirm source manually.';

      await env.DB.prepare(
        `INSERT INTO media_extracted_text (asset_key, source_kind, markdown_text, byte_length, pii_warning, authenticity_note, updated_at)
         VALUES (?, 'r2', ?, ?, ?, ?, ?)
         ON CONFLICT(asset_key) DO UPDATE SET
           markdown_text = excluded.markdown_text, byte_length = excluded.byte_length,
           pii_warning = excluded.pii_warning, authenticity_note = excluded.authenticity_note, updated_at = excluded.updated_at`
      ).bind(fileKey, cleanMd, cleanMd.length, piiWarning, authenticityNote, nowIso).run();

      await invalidateEdgePaths(request, [`/api/public/media-lite?key=${encodeURIComponent(fileKey)}`]).catch(() => {});

      return json({
        ok: true,
        asset_key: fileKey,
        byte_length: cleanMd.length,
        pii_warning: piiWarning,
        authenticity_note: authenticityNote,
        preview: cleanMd.slice(0, 600)
      });
    }

    // 4. RECONCILE R2 BUCKET <-> D1
    if (action === 'reconcile_r2_bucket') {
      if (!bucket || typeof bucket.list !== 'function') {
        return json({ ok: false, error: 'Cloudflare R2 bucket CSO_FILES is not bound or list() is unavailable.' }, 503);
      }
      const r2Objects = [];
      let cursor = undefined;
      let pages = 0;
      do {
        const listed = await bucket.list({ limit: 500, cursor });
        for (const o of (listed?.objects || [])) if (o && o.key) r2Objects.push(o);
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
            `INSERT OR IGNORE INTO media_files (id, slug, file_category, storage_provider, r2_key, public_url, original_filename, title_en, mime_type, file_size_bytes, status, uploaded_by, created_at, updated_at, file_key, original_name, folder, size_bytes)
             VALUES (?, ?, ?, 'r2_primary', ?, ?, ?, ?, ?, ?, 'published', 'r2-reconciler', ?, ?, ?, ?, ?, ?)`
          ).bind(fileId, fileId, legacyCat, key, cleanUrl, origName, origName, mime, sizeBytes, createdIso, nowIso, key, origName, folderLabel, sizeBytes).run().catch(() => {});
        } else {
          await env.DB.prepare(
            "INSERT OR IGNORE INTO media_files (id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, 'r2-reconciler', ?)"
          ).bind(fileId, key, origName, folderLabel, mime, sizeBytes, createdIso).run().catch(() => {});
        }
        await env.DB.prepare(
          'INSERT INTO media_studio_meta (file_key, title_en, folder_slug, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(file_key) DO NOTHING'
        ).bind(key, origName, folderSlugVal, nowIso).run().catch(() => {});
        existingKeys.add(key);
        indexedKeys.push(key);
      }

      const missingInR2 = existingRows
        .filter((r) => { const k = String(r.k || '').trim(); return k && !r2KeySet.has(k); })
        .map((r) => ({ id: String(r.id || ''), file_key: String(r.k || ''), original_name: String(r.original_name || r.original_filename || r.k || '') }));

      return json({
        ok: true, reconciledAt: nowIso, scannedR2Objects: r2Objects.length,
        indexedNewCount: indexedKeys.length, indexedKeys: indexedKeys.slice(0, 50),
        missingInR2Count: missingInR2.length, missingInR2: missingInR2.slice(0, 50)
      });
    }

    // 5. TRASH / RESTORE / DELETE / BULK / PURGE DUPLICATES / EMPTY TRASH / $0 AI ENRICH FOR R2 FILES
    if (action === 'trash_file') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      await env.DB.prepare(
        'INSERT INTO media_studio_meta (file_key, deleted_at, updated_at) VALUES (?, ?, ?) ON CONFLICT(file_key) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at'
      ).bind(fileKey, nowIso, nowIso).run();
      await invalidateAllPublicCaches(request, [`/files/${fileKey}`]).catch(() => {});
      return json({ ok: true, trashed: true, file_key: fileKey }, 200, { 'X-CSO-Cache-Purged': '1' });
    }
    if (action === 'restore_file' || action === 'restore_item') {
      if (body.kind === 'cloud_link' && body.id) {
        const cid = String(body.id || '').trim();
        await env.DB.prepare("UPDATE media_cloud_links SET deleted_at = '', updated_at = ? WHERE id = ?").bind(nowIso, cid).run();
        await invalidateAllPublicCaches(request, ['/api/public/media-cloud']).catch(() => {});
        return json({ ok: true, restored: true, kind: 'cloud_link', id: cid }, 200, { 'X-CSO-Cache-Purged': '1' });
      }
      const keyList = Array.isArray(body.file_keys || body.ids)
        ? (body.file_keys || body.ids).map((k) => String(k || '').trim()).filter(Boolean).slice(0, 100)
        : [String(body.file_key || body.id || '').trim()].filter(Boolean);
      if (!keyList.length) return json({ ok: false, error: 'Missing file_key' }, 400);
      for (const fk of keyList) {
        await env.DB.prepare(
          "INSERT INTO media_studio_meta (file_key, deleted_at, updated_at) VALUES (?, '', ?) ON CONFLICT(file_key) DO UPDATE SET deleted_at = '', updated_at = excluded.updated_at"
        ).bind(fk, nowIso).run();
      }
      await invalidateAllPublicCaches(request, keyList.map((k) => `/files/${k}`)).catch(() => {});
      return json({ ok: true, restored: true, restoredCount: keyList.length, file_key: keyList[0], file_keys: keyList }, 200, { 'X-CSO-Cache-Purged': '1' });
    }
    if (action === 'delete_permanent') {
      const fileKey = String(body.file_key || '').trim();
      if (!fileKey) return json({ ok: false, error: 'Missing file_key' }, 400);
      const corpus = await loadCrossHubCorpus(env.DB);
      const usedIn = findUsedInCorpus(corpus, [fileKey, `/files/${fileKey}`]);
      if (usedIn.length > 0 && !body.confirm_in_use && !body.force) {
        return json({ ok: false, code: 'FILE_IN_USE', error: `Blocked: "${fileKey}" is referenced in ${usedIn.length} live record(s). Confirm force deletion.`, usedIn }, 409);
      }
      if (bucket && typeof bucket.delete === 'function') await bucket.delete(fileKey).catch(() => {});
      if (schema.hasLegacyCols) await env.DB.prepare('DELETE FROM media_files WHERE file_key = ? OR r2_key = ?').bind(fileKey, fileKey).run();
      else await env.DB.prepare('DELETE FROM media_files WHERE file_key = ?').bind(fileKey).run();
      await env.DB.prepare('DELETE FROM media_studio_meta WHERE file_key = ?').bind(fileKey).run();
      await env.DB.prepare('DELETE FROM media_extracted_text WHERE asset_key = ?').bind(fileKey).run().catch(() => {});
      await invalidateEdgePaths(request, [`/files/${fileKey}`]).catch(() => {});
      await invalidateAllPublicCaches(request, [`/files/${fileKey}`]).catch(() => {});
      return json({ ok: true, deleted: true, file_key: fileKey }, 200, { 'X-CSO-Cache-Purged': '1' });
    }
    if (action === 'purge_unused_duplicates') {
      const { activeItems } = await loadVaultState(env.DB);
      const plan = computeUnusedDuplicates(activeItems);
      const permanent = Boolean(body.permanent === true && body.confirm === true);
      if (!plan.count) {
        return json({
          ok: true,
          mode: permanent ? 'permanent' : 'trash',
          trashedCount: 0,
          deletedCount: 0,
          reclaimedBytes: 0,
          reclaimedLabel: '0 B',
          affectedKeys: []
        });
      }
      let trashedCount = 0;
      let deletedCount = 0;
      let reclaimedBytes = 0;
      const affectedKeys = [];
      for (const dup of plan.items) {
        const fk = String(dup.file_key || '').trim();
        if (!fk || dup.isInUse) continue;
        if (permanent) {
          if (bucket && typeof bucket.delete === 'function') await bucket.delete(fk).catch(() => {});
          if (schema.hasLegacyCols) await env.DB.prepare('DELETE FROM media_files WHERE file_key = ? OR r2_key = ?').bind(fk, fk).run();
          else await env.DB.prepare('DELETE FROM media_files WHERE file_key = ?').bind(fk).run();
          await env.DB.prepare('DELETE FROM media_studio_meta WHERE file_key = ?').bind(fk).run();
          await env.DB.prepare('DELETE FROM media_extracted_text WHERE asset_key = ?').bind(fk).run().catch(() => {});
          deletedCount += 1;
        } else {
          await env.DB.prepare(
            'INSERT INTO media_studio_meta (file_key, deleted_at, updated_at) VALUES (?, ?, ?) ON CONFLICT(file_key) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at'
          ).bind(fk, nowIso, nowIso).run();
          trashedCount += 1;
        }
        reclaimedBytes += Number(dup.size_bytes || 0);
        affectedKeys.push(fk);
      }
      const paths = affectedKeys.map((k) => `/files/${k}`);
      if (permanent) await invalidateEdgePaths(request, paths).catch(() => {});
      await invalidateAllPublicCaches(request, paths).catch(() => {});
      return json({
        ok: true,
        mode: permanent ? 'permanent' : 'trash',
        trashedCount,
        deletedCount,
        reclaimedBytes,
        reclaimedLabel: fmtBytes(reclaimedBytes),
        affectedKeys
      }, 200, { 'X-CSO-Cache-Purged': '1' });
    }
    if (action === 'empty_trash') {
      if (body.confirm !== true) {
        return json({ ok: false, error: 'Explicit confirmation (confirm: true) is required to permanently empty Trash.' }, 400);
      }
      const { trashedItems } = await loadVaultState(env.DB);
      const force = Boolean(body.force === true);
      let deletedCount = 0;
      let skippedInUseCount = 0;
      let reclaimedBytes = 0;
      const purgedPaths = [];
      for (const item of trashedItems) {
        const fk = String(item.file_key || '').trim();
        if (!fk) continue;
        if (item.isInUse && !force) {
          skippedInUseCount += 1;
          continue;
        }
        if (bucket && typeof bucket.delete === 'function') await bucket.delete(fk).catch(() => {});
        if (schema.hasLegacyCols) await env.DB.prepare('DELETE FROM media_files WHERE file_key = ? OR r2_key = ?').bind(fk, fk).run();
        else await env.DB.prepare('DELETE FROM media_files WHERE file_key = ?').bind(fk).run();
        await env.DB.prepare('DELETE FROM media_studio_meta WHERE file_key = ?').bind(fk).run();
        await env.DB.prepare('DELETE FROM media_extracted_text WHERE asset_key = ?').bind(fk).run().catch(() => {});
        deletedCount += 1;
        reclaimedBytes += Number(item.size_bytes || 0);
        purgedPaths.push(`/files/${fk}`);
      }
      if (purgedPaths.length) {
        await invalidateEdgePaths(request, purgedPaths).catch(() => {});
        await invalidateAllPublicCaches(request, purgedPaths).catch(() => {});
      }
      return json({
        ok: true,
        emptied: true,
        deletedCount,
        skippedInUseCount,
        reclaimedBytes,
        reclaimedLabel: fmtBytes(reclaimedBytes)
      }, 200, { 'X-CSO-Cache-Purged': '1' });
    }
    if (action === 'bulk_action') {
      const op = String(body.op || '').trim();
      const rawKeys = Array.isArray(body.file_keys) ? body.file_keys : (Array.isArray(body.ids) ? body.ids : []);
      const keys = rawKeys.map((k) => String(k || '').trim()).filter(Boolean).slice(0, 100);
      if (!keys.length) return json({ ok: false, error: 'Select at least one file.' }, 400);
      const targetSlug = op === 'move_folder' ? normalizeFolderSlug(body.folder_slug || body.folder) : '';
      const targetLabel = targetSlug ? folderLabelFromSlug(targetSlug) : '';
      const corpus = op === 'delete_permanent' ? await loadCrossHubCorpus(env.DB) : null;
      const force = Boolean(body.force === true);
      let affected = 0;
      let skippedInUse = 0;
      for (const k of keys) {
        if (op === 'move_folder') {
          await env.DB.prepare('INSERT INTO media_studio_meta (file_key, folder_slug, updated_at) VALUES (?, ?, ?) ON CONFLICT(file_key) DO UPDATE SET folder_slug = excluded.folder_slug, updated_at = excluded.updated_at').bind(k, targetSlug, nowIso).run();
          if (schema.hasLegacyCols) await env.DB.prepare('UPDATE media_files SET folder = ?, updated_at = ? WHERE file_key = ? OR r2_key = ?').bind(targetLabel, nowIso, k, k).run().catch(() => {});
          else await env.DB.prepare('UPDATE media_files SET folder = ? WHERE file_key = ?').bind(targetLabel, k).run().catch(() => {});
          affected += 1;
        } else if (op === 'trash') {
          await env.DB.prepare('INSERT INTO media_studio_meta (file_key, deleted_at, updated_at) VALUES (?, ?, ?) ON CONFLICT(file_key) DO UPDATE SET deleted_at = excluded.deleted_at, updated_at = excluded.updated_at').bind(k, nowIso, nowIso).run();
          affected += 1;
        } else if (op === 'restore') {
          await env.DB.prepare("INSERT INTO media_studio_meta (file_key, deleted_at, updated_at) VALUES (?, '', ?) ON CONFLICT(file_key) DO UPDATE SET deleted_at = '', updated_at = excluded.updated_at").bind(k, nowIso).run();
          affected += 1;
        } else if (op === 'delete_permanent') {
          const usedIn = corpus ? findUsedInCorpus(corpus, [k, `/files/${k}`]) : [];
          if (usedIn.length > 0 && !force) {
            skippedInUse += 1;
            continue;
          }
          if (bucket && typeof bucket.delete === 'function') await bucket.delete(k).catch(() => {});
          if (schema.hasLegacyCols) await env.DB.prepare('DELETE FROM media_files WHERE file_key = ? OR r2_key = ?').bind(k, k).run();
          else await env.DB.prepare('DELETE FROM media_files WHERE file_key = ?').bind(k).run();
          await env.DB.prepare('DELETE FROM media_studio_meta WHERE file_key = ?').bind(k).run();
          await env.DB.prepare('DELETE FROM media_extracted_text WHERE asset_key = ?').bind(k).run().catch(() => {});
          affected += 1;
        }
      }
      const paths = keys.map((k) => `/files/${k}`);
      if (op === 'delete_permanent') await invalidateEdgePaths(request, paths).catch(() => {});
      await invalidateAllPublicCaches(request, paths).catch(() => {});
      return json({ ok: true, op, affected, skippedInUse }, 200, { 'X-CSO-Cache-Purged': '1' });
    }
    if (action === 'ai_enrich_media') {
      const fileKey = String(body.file_key || '').trim();
      const rawName = String(body.original_name || body.title_en || (fileKey ? fileKey.split('/').pop() : '') || 'Odisha Civic Document').trim();
      const folderHint = String(body.folder_slug || 'jobs').trim();
      const mimeHint = String(body.mime_type || (fileKey ? inferMimeFromKey(fileKey) : 'application/pdf')).trim();
      let extractedSnippet = String(body.extracted_text || '').trim();
      if (!extractedSnippet && fileKey) {
        const liteRow = await safeFirst(env.DB, 'SELECT markdown_text FROM media_extracted_text WHERE asset_key = ?', [fileKey]);
        if (liteRow && liteRow.markdown_text) extractedSnippet = String(liteRow.markdown_text).slice(0, 2600);
      }
      const cleanStem = rawName
        .replace(/\.[a-z0-9]{2,5}$/i, '')
        .replace(/-[a-f0-9]{8,12}$/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim() || 'CSOdisha Official Resource';

      const t0 = Date.now();
      let providerUsed = 'deterministic_fallback';
      let modelUsed = 'local_rules';
      let result = null;
      try {
        const aiRes = await invokeStudioAi(env, {
          task: 'suggest_and_draft',
          structuredJson: true,
          maxTokens: 900,
          temperature: 0.2,
          systemPrompt: 'You are CSOdisha.com Bilingual Media Metadata Specialist for Odisha citizens & exam aspirants. Return STRICT JSON only with keys: title_en, title_or, alt_text_en, alt_text_or, seo_slug, summary_en, summary_or. Keep official acronyms (OPSC, OSSC, OSSSC, OAVS, SAMS, DBT, PDF, PPTX) intact in English and Odia. Make alt_text concise, WCAG-accessible, and descriptive (<=180 chars).',
          userPrompt: `Generate bilingual English + Odia metadata, accessible alt-text, SEO slug, and concise 1-sentence summary for this Media Vault asset:\n- File Key: ${fileKey || 'draft'}\n- Original Filename: ${rawName}\n- Folder: ${folderHint}\n- MIME Type: ${mimeHint}\n- Extracted Lite Text Context:\n${extractedSnippet || '(No extracted text yet — infer accurately from filename and folder context.)'}`
        });
        if (aiRes && aiRes.ok) {
          providerUsed = aiRes.provider || providerUsed;
          modelUsed = aiRes.model || modelUsed;
          const parsed = aiRes.json && typeof aiRes.json === 'object'
            ? aiRes.json
            : parseJson(String(aiRes.text || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim(), null);
          if (parsed && (parsed.title_en || parsed.alt_text_en)) {
            result = parsed;
          }
        }
      } catch {
        result = null;
      }

      const fallbackTitleEn = cleanStem.replace(/\b\w/g, (ch) => ch.toUpperCase()).slice(0, 160);
      const isImg = /^image\//i.test(mimeHint);
      const enriched = {
        title_en: String(result?.title_en || fallbackTitleEn).trim().slice(0, 200),
        title_or: String(result?.title_or || `${fallbackTitleEn} — CSOdisha ଓଡ଼ିଶା ସୂଚନା`).trim().slice(0, 240),
        alt_text_en: String(result?.alt_text_en || (isImg ? `Official CSOdisha visual for ${fallbackTitleEn}` : `Verified ${inferFormatLabel(mimeHint, rawName)} document: ${fallbackTitleEn} (CSOdisha)`)).trim().slice(0, 280),
        alt_text_or: String(result?.alt_text_or || `${fallbackTitleEn} ସମ୍ପର୍କିତ CSOdisha ଯାଞ୍ଚିତ ଦସ୍ତାବେଜ`).trim().slice(0, 300),
        seo_slug: slugify(result?.seo_slug || result?.title_en || fallbackTitleEn, 'csodisha-asset'),
        summary_en: String(result?.summary_en || `Verified ${inferFormatLabel(mimeHint, rawName)} resource for ${fallbackTitleEn} stored in CSOdisha Media Vault.`).trim().slice(0, 320),
        summary_or: String(result?.summary_or || `${fallbackTitleEn} ପାଇଁ CSOdisha ମିଡିଆ ଭଲ୍ଟରେ ସଂରକ୍ଷିତ ଯାଞ୍ଚିତ ଦସ୍ତାବେଜ।`).trim().slice(0, 340)
      };

      if (body.save === true && fileKey) {
        const folderSlugVal = normalizeFolderSlug(folderHint, mimeHint, fileKey);
        await env.DB.prepare(
          `INSERT INTO media_studio_meta (file_key, title_en, title_or, alt_text_en, alt_text_or, folder_slug, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(file_key) DO UPDATE SET
             title_en = excluded.title_en, title_or = excluded.title_or,
             alt_text_en = excluded.alt_text_en, alt_text_or = excluded.alt_text_or,
             updated_at = excluded.updated_at`
        ).bind(fileKey, enriched.title_en, enriched.title_or, enriched.alt_text_en, enriched.alt_text_or, folderSlugVal, nowIso).run().catch(() => {});
        await invalidateAllPublicCaches(request, [`/files/${fileKey}`]).catch(() => {});
      }

      const logId = `ai_med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(
        `INSERT INTO studio_ai_logs (id, hub_slug, action_mode, provider_used, model_used, summary, issues_found, applied_count, latency_ms, created_at)
         VALUES (?, 'media-vault', 'ai_enrich_media', ?, ?, ?, 0, ?, ?, ?)`
      ).bind(logId, providerUsed, modelUsed, `Enriched bilingual title & alt-text for ${rawName.slice(0, 90)}`, body.save ? 1 : 0, Date.now() - t0, nowIso).run().catch(() => {});

      return json({
        ok: true,
        file_key: fileKey,
        provider: providerUsed,
        model: modelUsed,
        ...enriched
      });
    }

    // ---------- CLOUD STORAGE FOLDERS & LINKS ACTIONS (v534) ----------

    // 6. SAVE CLOUD LINK (Create or Update with auto-detection, Drive embed/direct, Dropbox dl=1, MEGA # preserved)
    if (action === 'save_cloud_link') {
      const c = body.link || body;
      const parsed = parseCloudUrl(c.target_url);
      if (!parsed) return json({ ok: false, error: 'Valid https:// cloud folder or file URL is required.' }, 400);

      const titleEn = String(c.title_en || '').trim().slice(0, 220);
      if (titleEn.length < 2) return json({ ok: false, error: 'English title is required.' }, 400);

      const id = String(c.id || '').trim() || `cld_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const existing = c.id ? await safeFirst(env.DB, 'SELECT * FROM media_cloud_links WHERE id = ?', [id]) : null;
      if (existing) await saveMediaRevision(env.DB, 'cloud_link', id, `Updated "${existing.title_en}"`, existing);

      let slug = slugify(c.slug || titleEn, 'cloud-archive');
      const dupSlug = await safeFirst(env.DB, 'SELECT id FROM media_cloud_links WHERE slug = ? AND id != ?', [slug, id]);
      if (dupSlug) slug = `${slug.slice(0, 68)}-${Math.random().toString(36).slice(2, 6)}`;

      const provider = CLOUD_PROVIDERS[c.provider] ? c.provider : parsed.provider;
      const itemKind = c.item_kind === 'file' || c.item_kind === 'folder' ? c.item_kind : parsed.item_kind;
      const directUrl = safeExternalUrl(c.direct_url) || parsed.direct_url;
      const embedUrl = safeExternalUrl(c.embed_url) || parsed.embed_url;
      const mirrorUrl = safeExternalUrl(c.mirror_url);
      const accessGate = ['public', 'students_only', 'admin_only'].includes(String(c.access_gate)) ? String(c.access_gate) : 'public';
      const contentsArr = Array.isArray(c.contents) ? c.contents.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 60) : parseJson(c.contents_json, []);

      await env.DB.prepare(`
        INSERT INTO media_cloud_links (
          id, slug, provider, item_kind, title_en, title_or, description_en, description_or,
          target_url, direct_url, embed_url, mirror_url, auto_failover, access_gate,
          archive_password, expires_at, folder_slug, exam_track, size_label, items_count_label,
          contents_json, is_pinned, is_enabled, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          slug = excluded.slug, provider = excluded.provider, item_kind = excluded.item_kind,
          title_en = excluded.title_en, title_or = excluded.title_or, description_en = excluded.description_en,
          description_or = excluded.description_or, target_url = excluded.target_url, direct_url = excluded.direct_url,
          embed_url = excluded.embed_url, mirror_url = excluded.mirror_url, auto_failover = excluded.auto_failover,
          access_gate = excluded.access_gate, archive_password = excluded.archive_password, expires_at = excluded.expires_at,
          folder_slug = excluded.folder_slug, exam_track = excluded.exam_track, size_label = excluded.size_label,
          items_count_label = excluded.items_count_label, contents_json = excluded.contents_json,
          is_pinned = excluded.is_pinned, is_enabled = excluded.is_enabled, updated_at = excluded.updated_at
      `).bind(
        id, slug, provider, itemKind, titleEn, String(c.title_or || '').trim().slice(0, 240),
        String(c.description_en || '').trim().slice(0, 600), String(c.description_or || '').trim().slice(0, 640),
        parsed.target_url, directUrl, embedUrl, mirrorUrl, c.auto_failover === false || c.auto_failover === 0 ? 0 : 1,
        accessGate, String(c.archive_password || '').trim().slice(0, 80), String(c.expires_at || '').trim().slice(0, 32),
        String(c.folder_slug || 'Study PDFs').trim().slice(0, 60), String(c.exam_track || '').trim().slice(0, 80),
        String(c.size_label || '').trim().slice(0, 40), String(c.items_count_label || '').trim().slice(0, 40),
        JSON.stringify(contentsArr), c.is_pinned ? 1 : 0, c.is_enabled === false || c.is_enabled === 0 ? 0 : 1, nowIso
      ).run();

      await invalidateAllPublicCaches(request, ['/api/public/media-cloud', `/go/cloud/${slug}`]).catch(() => {});
      return json({ ok: true, id, slug, go_url: `/go/cloud/${slug}`, provider, item_kind: itemKind });
    }

    // 7. BATCH IMPORT CLOUD LINKS (Deduplicates target_url & Google Drive IDs)
    if (action === 'batch_import_cloud_links') {
      const incoming = Array.isArray(body.items) ? body.items.slice(0, 60) : [];
      if (!incoming.length) return json({ ok: false, error: 'Provide at least one cloud URL to import.' }, 400);

      const existing = await safeAll(env.DB, 'SELECT target_url FROM media_cloud_links');
      const existingUrls = new Set(existing.map((r) => String(r.target_url || '').trim()));
      const existingDriveIds = new Set();
      for (const r of existing) {
        const p = parseCloudUrl(r.target_url);
        if (p && p.drive_id) existingDriveIds.add(p.drive_id);
      }

      let imported = 0;
      let skippedDuplicates = 0;
      for (const item of incoming) {
        const parsed = parseCloudUrl(item.target_url || item.url);
        if (!parsed) continue;
        if (existingUrls.has(parsed.target_url) || (parsed.drive_id && existingDriveIds.has(parsed.drive_id))) {
          skippedDuplicates += 1;
          continue;
        }
        const id = `cld_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const titleEn = String(item.title_en || item.title || `${parsed.provider_label} ${parsed.item_kind}`).trim().slice(0, 220);
        let slug = slugify(item.slug || titleEn, 'cloud-pack');
        const dupSlug = await safeFirst(env.DB, 'SELECT id FROM media_cloud_links WHERE slug = ?', [slug]);
        if (dupSlug) slug = `${slug.slice(0, 68)}-${Math.random().toString(36).slice(2, 6)}`;

        await env.DB.prepare(`
          INSERT INTO media_cloud_links (
            id, slug, provider, item_kind, title_en, title_or, description_en,
            target_url, direct_url, embed_url, mirror_url, access_gate, archive_password,
            folder_slug, exam_track, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', ?, ?, ?, ?)
        `).bind(
          id, slug, parsed.provider, parsed.item_kind, titleEn, String(item.title_or || '').trim().slice(0, 240),
          String(item.description_en || '').trim().slice(0, 500), parsed.target_url, parsed.direct_url, parsed.embed_url,
          safeExternalUrl(item.mirror_url), String(item.archive_password || '').trim().slice(0, 80),
          String(item.folder_slug || 'Study PDFs').trim().slice(0, 60), String(item.exam_track || '').trim().slice(0, 80), nowIso
        ).run();

        existingUrls.add(parsed.target_url);
        if (parsed.drive_id) existingDriveIds.add(parsed.drive_id);
        imported += 1;
      }

      await invalidateAllPublicCaches(request, ['/api/public/media-cloud']).catch(() => {});
      return json({ ok: true, imported, skippedDuplicates });
    }

    // 8. VERIFY CLOUD LINKS (Single id or all enabled links)
    if (action === 'verify_cloud_links') {
      const targetId = String(body.id || '').trim();
      const targets = targetId
        ? await safeAll(env.DB, 'SELECT * FROM media_cloud_links WHERE id = ?', [targetId])
        : await safeAll(env.DB, "SELECT * FROM media_cloud_links WHERE is_enabled = 1 AND COALESCE(deleted_at, '') = '' ORDER BY updated_at DESC LIMIT 30");

      const results = [];
      for (const lnk of targets) {
        const res = await probeSingleCloudLink(lnk);
        await env.DB.prepare('UPDATE media_cloud_links SET last_http_status = ?, health_note = ?, last_checked_at = ? WHERE id = ?')
          .bind(res.status, res.note, nowIso, lnk.id).run();
        results.push({ id: lnk.id, slug: lnk.slug, status: res.status, note: res.note });
      }
      return json({ ok: true, checked: results.length, broken: results.filter((r) => r.status >= 400).length, results });
    }

    // 9. PROMOTE MIRROR URL -> PRIMARY TARGET URL
    if (action === 'promote_mirror') {
      const id = String(body.id || '').trim();
      const row = await safeFirst(env.DB, 'SELECT * FROM media_cloud_links WHERE id = ?', [id]);
      if (!row) return json({ ok: false, error: 'Cloud link not found' }, 404);
      const nextPrimary = safeExternalUrl(row.mirror_url);
      if (!nextPrimary) return json({ ok: false, error: 'No valid mirror URL configured to promote.' }, 400);
      await saveMediaRevision(env.DB, 'cloud_link', id, 'Before promoting mirror URL', row);
      const parsed = parseCloudUrl(nextPrimary);
      await env.DB.prepare(
        `UPDATE media_cloud_links
         SET target_url = ?, mirror_url = ?, provider = ?, direct_url = ?, embed_url = ?, last_http_status = 200, health_note = 'Mirror promoted to primary', updated_at = ?
         WHERE id = ?`
      ).bind(nextPrimary, row.target_url, parsed ? parsed.provider : row.provider, parsed ? parsed.direct_url : nextPrimary, parsed ? parsed.embed_url : '', nowIso, id).run();
      await invalidateAllPublicCaches(request, ['/api/public/media-cloud', `/go/cloud/${row.slug}`]).catch(() => {});
      return json({ ok: true, id, target_url: nextPrimary });
    }

    // 10. CACHE CLOUD PDF TO R2 (<= 15 MB single PDF -> CSO_FILES + media_files)
    if (action === 'cache_cloud_pdf_to_r2') {
      if (!bucket) return json({ ok: false, error: 'R2 CSO_FILES bucket unavailable' }, 503);
      const id = String(body.id || '').trim();
      const row = await safeFirst(env.DB, 'SELECT * FROM media_cloud_links WHERE id = ?', [id]);
      if (!row) return json({ ok: false, error: 'Cloud link not found' }, 404);
      const srcUrl = safeExternalUrl(row.direct_url || row.target_url);
      if (!srcUrl) return json({ ok: false, error: 'No direct download URL available' }, 400);

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 14000);
      let resp;
      try {
        resp = await fetch(srcUrl, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!resp || !resp.ok) return json({ ok: false, error: `Could not fetch cloud PDF (HTTP ${resp ? resp.status : 0})` }, 502);
      const ab = await resp.arrayBuffer();
      if (ab.byteLength > MAX_DOC_BYTES) return json({ ok: false, error: 'Cloud PDF exceeds the 15 MB R2 limit.' }, 413);
      const bytes = new Uint8Array(ab);
      let validated;
      try {
        validated = validateUploadFile({ name: `${slugify(row.title_en, 'cloud-doc')}.pdf`, type: 'application/pdf', size: ab.byteLength, bytes });
      } catch (valErr) {
        return json({ ok: false, error: `Remote file is not a valid public PDF (${valErr?.message || 'signature mismatch'}).` }, 400);
      }

      const sha256 = await sha256Hex(bytes);
      const ym = `${nowIso.slice(0, 7)}`;
      const rand = Math.random().toString(36).slice(2, 8);
      const folderSlugVal = normalizeFolderSlug(row.folder_slug, 'application/pdf');
      const fileKey = `${folderSlugVal}/${ym}/${slugify(row.title_en, 'cloud-pdf')}-${rand}.pdf`;
      const fileId = `mf_cld_${Date.now()}_${rand}`;
      const cleanUrl = `/files/${fileKey}`;

      await bucket.put(fileKey, ab, {
        httpMetadata: { contentType: 'application/pdf', cacheControl: 'public, max-age=31536000, immutable' },
        customMetadata: { original_name: validated.originalName, cached_from_cloud: row.slug, sha256 }
      });

      if (schema.hasLegacyCols) {
        await env.DB.prepare(
          `INSERT INTO media_files (id, slug, file_category, storage_provider, r2_key, public_url, original_filename, title_en, title_or, mime_type, file_size_bytes, sha256_hash, status, uploaded_by, created_at, updated_at, file_key, original_name, folder, size_bytes)
           VALUES (?, ?, 'pdf', 'r2_primary', ?, ?, ?, ?, ?, 'application/pdf', ?, ?, 'published', ?, ?, ?, ?, ?, ?, ?)`
        ).bind(fileId, fileId, fileKey, cleanUrl, validated.originalName, row.title_en, row.title_or || '', validated.sizeBytes, sha256, actorEmail, nowIso, nowIso, fileKey, validated.originalName, folderLabelFromSlug(folderSlugVal), validated.sizeBytes).run();
      } else {
        await env.DB.prepare(
          'INSERT INTO media_files (id, file_key, original_name, folder, mime_type, size_bytes, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(fileId, fileKey, validated.originalName, folderLabelFromSlug(folderSlugVal), 'application/pdf', validated.sizeBytes, actorEmail, nowIso).run();
      }
      await env.DB.prepare(
        `INSERT INTO media_studio_meta (file_key, title_en, title_or, folder_slug, sha256_hex, updated_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(file_key) DO UPDATE SET title_en = excluded.title_en, sha256_hex = excluded.sha256_hex, updated_at = excluded.updated_at`
      ).bind(fileKey, row.title_en, row.title_or || '', folderSlugVal, sha256, nowIso).run();

      // Also save R2 cached copy as mirror URL on the cloud link for instant failover
      const origin = new URL(request.url).origin;
      await env.DB.prepare('UPDATE media_cloud_links SET mirror_url = COALESCE(NULLIF(mirror_url, ""), ?), size_label = ?, updated_at = ? WHERE id = ?')
        .bind(`${origin}${cleanUrl}`, fmtBytes(validated.sizeBytes), nowIso, row.id).run();

      return json({ ok: true, file_key: fileKey, clean_url: cleanUrl, size_label: fmtBytes(validated.sizeBytes), sha256_hex: sha256 });
    }

    // 11. 1-CLICK PUBLISH TO STUDY LIBRARY OR STUDENT LMS
    if (action === 'publish_to_hub') {
      const targetHub = body.target_hub === 'student_lms' ? 'student_lms' : 'study_library';
      const titleEn = String(body.title_en || 'Vault Study Resource').trim().slice(0, 200);
      const titleOr = String(body.title_or || '').trim().slice(0, 220);
      const assetUrl = String(body.asset_url || '').trim().slice(0, 500);
      const summaryEn = String(body.description_en || `Verified CSOdisha Vault resource: ${titleEn}`).trim().slice(0, 400);
      if (!assetUrl) return json({ ok: false, error: 'Missing asset_url to publish.' }, 400);

      if (targetHub === 'student_lms') {
        const resId = `lms_v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        await env.DB.prepare(
          `INSERT INTO lms_resources (id, title, title_or, resource_type, exam_track, pdf_url, description, status, created_at, updated_at)
           VALUES (?, ?, ?, 'ebook', ?, ?, ?, 'published', ?, ?)`
        ).bind(resId, titleEn, titleOr, String(body.exam_track || 'Odisha General'), assetUrl, summaryEn, nowIso, nowIso).run();
        await invalidateAllPublicCaches(request, ['/api/public/lms-live']).catch(() => {});
        return json({ ok: true, target_hub: 'student_lms', id: resId, live_url: '/candidate-hub/' });
      }

      const gId = `guide_v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const gSlug = `${slugify(titleEn, 'study-resource')}-${Math.random().toString(36).slice(2, 5)}`;
      await env.DB.prepare(
        `INSERT INTO informative_guides (id, slug, category, study_section, title_en, title_or, summary_en, body_en, pdf_url, status, created_at, updated_at)
         VALUES (?, ?, 'study-notes', 'notes', ?, ?, ?, ?, ?, 'published', ?, ?)`
      ).bind(gId, gSlug, titleEn, titleOr, summaryEn, `${summaryEn}\n\nAccess Resource: ${assetUrl}`, assetUrl, nowIso, nowIso).run();
      await invalidateAllPublicCaches(request, ['/api/public/study-live', '/study-library/']).catch(() => {});
      return json({ ok: true, target_hub: 'study_library', id: gId, slug: gSlug, live_url: `/study-library/${gSlug}` });
    }

    // 12. CLOUD LINK TOGGLE / PIN / TRASH / RESTORE / PERMANENT DELETE / BULK / ROLLBACK
    if (action === 'toggle_cloud_link' || action === 'pin_cloud_link') {
      const id = String(body.id || '').trim();
      const row = await safeFirst(env.DB, 'SELECT * FROM media_cloud_links WHERE id = ?', [id]);
      if (!row) return json({ ok: false, error: 'Cloud link not found' }, 404);
      if (action === 'toggle_cloud_link') {
        const nextVal = Number(row.is_enabled) === 1 ? 0 : 1;
        await env.DB.prepare('UPDATE media_cloud_links SET is_enabled = ?, updated_at = ? WHERE id = ?').bind(nextVal, nowIso, id).run();
        await invalidateAllPublicCaches(request, ['/api/public/media-cloud', `/go/cloud/${row.slug}`]).catch(() => {});
        return json({ ok: true, id, is_enabled: nextVal });
      }
      const nextPin = Number(row.is_pinned) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE media_cloud_links SET is_pinned = ?, updated_at = ? WHERE id = ?').bind(nextPin, nowIso, id).run();
      return json({ ok: true, id, is_pinned: nextPin });
    }
    if (action === 'trash_cloud_link') {
      const id = String(body.id || '').trim();
      await env.DB.prepare('UPDATE media_cloud_links SET deleted_at = ?, is_enabled = 0, updated_at = ? WHERE id = ?').bind(nowIso, nowIso, id).run();
      await invalidateAllPublicCaches(request, ['/api/public/media-cloud']).catch(() => {});
      return json({ ok: true, trashed: true, id });
    }
    if (action === 'restore_cloud_link') {
      const id = String(body.id || '').trim();
      await env.DB.prepare("UPDATE media_cloud_links SET deleted_at = '', is_enabled = 1, updated_at = ? WHERE id = ?").bind(nowIso, id).run();
      await invalidateAllPublicCaches(request, ['/api/public/media-cloud']).catch(() => {});
      return json({ ok: true, restored: true, id });
    }
    if (action === 'delete_cloud_link_permanent') {
      const id = String(body.id || '').trim();
      const row = await safeFirst(env.DB, 'SELECT * FROM media_cloud_links WHERE id = ?', [id]);
      if (!row) return json({ ok: false, error: 'Cloud link not found' }, 404);
      const corpus = await loadCrossHubCorpus(env.DB);
      const usedIn = findUsedInCorpus(corpus, [`/go/cloud/${row.slug}`, row.target_url]);
      if (usedIn.length > 0 && !body.force && !body.confirm_in_use) {
        return json({ ok: false, code: 'CLOUD_LINK_IN_USE', error: `Blocked: /go/cloud/${row.slug} is referenced in ${usedIn.length} live hub record(s). Confirm force delete.`, usedIn }, 409);
      }
      await env.DB.prepare('DELETE FROM media_cloud_links WHERE id = ?').bind(id).run();
      await invalidateAllPublicCaches(request, ['/api/public/media-cloud', `/go/cloud/${row.slug}`]).catch(() => {});
      return json({ ok: true, deleted: true, id });
    }
    if (action === 'bulk_cloud_action') {
      const op = String(body.op || '').trim();
      const ids = Array.isArray(body.ids) ? body.ids.map(String).filter(Boolean).slice(0, 100) : [];
      if (!ids.length) return json({ ok: false, error: 'Select at least one cloud link.' }, 400);
      let affected = 0;
      for (const id of ids) {
        if (op === 'trash') await env.DB.prepare('UPDATE media_cloud_links SET deleted_at = ?, is_enabled = 0, updated_at = ? WHERE id = ?').bind(nowIso, nowIso, id).run();
        else if (op === 'restore') await env.DB.prepare("UPDATE media_cloud_links SET deleted_at = '', is_enabled = 1, updated_at = ? WHERE id = ?").bind(nowIso, id).run();
        else if (op === 'enable') await env.DB.prepare('UPDATE media_cloud_links SET is_enabled = 1, updated_at = ? WHERE id = ?').bind(nowIso, id).run();
        else if (op === 'disable') await env.DB.prepare('UPDATE media_cloud_links SET is_enabled = 0, updated_at = ? WHERE id = ?').bind(nowIso, id).run();
        affected += 1;
      }
      await invalidateAllPublicCaches(request, ['/api/public/media-cloud']).catch(() => {});
      return json({ ok: true, op, affected });
    }
    if (action === 'rollback_revision') {
      const revId = String(body.revision_id || '').trim();
      const rev = await safeFirst(env.DB, 'SELECT * FROM media_revisions WHERE id = ?', [revId]);
      if (!rev) return json({ ok: false, error: 'Revision snapshot not found' }, 404);
      const snap = parseJson(rev.snapshot_json, {});
      if (rev.entity_kind === 'cloud_link' && snap.id) {
        await env.DB.prepare(
          `UPDATE media_cloud_links SET title_en = ?, title_or = ?, description_en = ?, description_or = ?, target_url = ?, mirror_url = ?, access_gate = ?, archive_password = ?, expires_at = ?, folder_slug = ?, updated_at = ? WHERE id = ?`
        ).bind(snap.title_en || '', snap.title_or || '', snap.description_en || '', snap.description_or || '', snap.target_url || '', snap.mirror_url || '', snap.access_gate || 'public', snap.archive_password || '', snap.expires_at || '', snap.folder_slug || 'Study PDFs', nowIso, snap.id).run();
        await invalidateAllPublicCaches(request, ['/api/public/media-cloud', `/go/cloud/${snap.slug || ''}`]).catch(() => {});
        return json({ ok: true, rolledBack: true, entity_kind: 'cloud_link', id: snap.id });
      }
      if (rev.entity_kind === 'r2_file' && snap.file_key) {
        await env.DB.prepare(
          `UPDATE media_studio_meta SET title_en = ?, title_or = ?, alt_text_en = ?, alt_text_or = ?, folder_slug = ?, is_pinned = ?, updated_at = ? WHERE file_key = ?`
        ).bind(snap.title_en || '', snap.title_or || '', snap.alt_text_en || '', snap.alt_text_or || '', snap.folder_slug || 'jobs', Number(snap.is_pinned || 0), nowIso, snap.file_key).run();
        return json({ ok: true, rolledBack: true, entity_kind: 'r2_file', file_key: snap.file_key });
      }
      return json({ ok: false, error: 'Unsupported revision snapshot format' }, 400);
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

// ============================================================================
// PUBLIC BROKEN-LINK FEEDBACK: POST /api/public/media-report (IP Rate-Limited)
// ============================================================================
const REPORT_IP_WINDOW = new Map();

export async function handlePublicMediaReportApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  const ip = String(request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown').split(',')[0].trim().slice(0, 64);
  const nowMs = Date.now();
  const prev = REPORT_IP_WINDOW.get(ip) || { count: 0, resetAt: nowMs + 600000 };
  if (nowMs > prev.resetAt) {
    prev.count = 0;
    prev.resetAt = nowMs + 600000;
  }
  if (prev.count >= 5) {
    return json({ ok: false, error: 'Too many broken-link reports from this IP. Please try again in a few minutes.' }, 429);
  }
  prev.count += 1;
  REPORT_IP_WINDOW.set(ip, prev);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON payload' }, 400);
  }

  const rawUrl = String(body.url || body.asset_url || '').trim().slice(0, 500);
  const rawSlug = String(body.slug || body.cloud_slug || '').trim().slice(0, 120);
  const reason = String(body.reason || 'Broken or inaccessible study link').trim().slice(0, 240);
  const pagePath = String(body.page_path || '').trim().slice(0, 240);
  if (!rawUrl && !rawSlug) return json({ ok: false, error: 'Provide url or slug to report.' }, 400);

  await ensureMediaVaultSchema(env.DB);
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS media_broken_reports (
    id TEXT PRIMARY KEY,
    cloud_slug TEXT DEFAULT '',
    asset_url TEXT DEFAULT '',
    page_path TEXT DEFAULT '',
    reason TEXT DEFAULT '',
    reporter_ip TEXT DEFAULT '',
    created_at TEXT NOT NULL
  )`).run().catch(() => {});

  const nowIso = new Date().toISOString();
  const tenMinAgo = new Date(nowMs - 600000).toISOString();
  const dbCountRow = await safeFirst(
    env.DB,
    'SELECT COUNT(*) AS c FROM media_broken_reports WHERE reporter_ip = ? AND created_at >= ?',
    [ip, tenMinAgo]
  );
  if (Number(dbCountRow?.c || 0) >= 5) {
    return json({ ok: false, error: 'Rate limit reached for broken-link reports.' }, 429);
  }

  let matchedSlug = rawSlug;
  if (!matchedSlug && rawUrl.startsWith('/go/cloud/')) {
    matchedSlug = rawUrl.slice('/go/cloud/'.length).replace(/\/+$/, '');
  }

  const repId = `mbr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await env.DB.prepare(
    'INSERT INTO media_broken_reports (id, cloud_slug, asset_url, page_path, reason, reporter_ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(repId, matchedSlug, rawUrl, pagePath, reason, ip, nowIso).run().catch(() => {});

  let flaggedCloud = false;
  if (matchedSlug) {
    const res = await env.DB.prepare(
      "UPDATE media_cloud_links SET health_note = ?, updated_at = ? WHERE slug = ? AND COALESCE(deleted_at, '') = ''"
    ).bind(`User reported broken (${nowIso.slice(0, 10)}): ${reason.slice(0, 140)}`, nowIso, matchedSlug).run().catch(() => null);
    flaggedCloud = Boolean(res && res.meta && Number(res.meta.changes || 0) > 0);
  } else if (rawUrl) {
    const res = await env.DB.prepare(
      "UPDATE media_cloud_links SET health_note = ?, updated_at = ? WHERE (target_url = ? OR direct_url = ?) AND COALESCE(deleted_at, '') = ''"
    ).bind(`User reported broken (${nowIso.slice(0, 10)}): ${reason.slice(0, 140)}`, nowIso, rawUrl, rawUrl).run().catch(() => null);
    flaggedCloud = Boolean(res && res.meta && Number(res.meta.changes || 0) > 0);
  }

  return json({
    ok: true,
    reportId: repId,
    flaggedCloud,
    message: 'Thank you! Link flagged for CSOdisha Editorial verification.'
  });
}

// ============================================================================
// DAILY CRON AUTO-OPS (0 2 * * * UTC): Probe up to 25 enabled media_cloud_links
// ============================================================================
export async function runDailyCloudLinkCron(env) {
  if (!env || !env.DB) return { ok: false, checked: 0, broken: 0, failovers: 0 };
  const t0 = Date.now();
  await ensureMediaVaultSchema(env.DB);
  const nowIso = new Date().toISOString();

  const targets = await safeAll(
    env.DB,
    `SELECT * FROM media_cloud_links
     WHERE is_enabled = 1 AND COALESCE(deleted_at, '') = ''
     ORDER BY COALESCE(last_checked_at, '') ASC, updated_at DESC
     LIMIT 25`
  );

  let checked = 0;
  let broken = 0;
  let failovers = 0;

  for (const lnk of targets) {
    const res = await probeSingleCloudLink(lnk);
    checked += 1;
    const isErr = Number(res.status || 0) >= 400;
    const hasMirror = Boolean(safeExternalUrl(lnk.mirror_url));
    if (isErr) broken += 1;
    if (isErr && hasMirror) failovers += 1;

    const nextAutoFailover = (isErr && hasMirror) ? 1 : Number(lnk.auto_failover ?? 1);
    const note = (isErr && hasMirror)
      ? `${res.note} — auto-failover to mirror active`
      : res.note;

    await env.DB.prepare(
      'UPDATE media_cloud_links SET last_http_status = ?, health_note = ?, last_checked_at = ?, auto_failover = ? WHERE id = ?'
    ).bind(res.status, note, nowIso, nextAutoFailover, lnk.id).run().catch(() => {});
  }

  const latencyMs = Date.now() - t0;
  const summary = `Daily Cloud Link Cron: probed ${checked} link(s), ${broken} broken/quota-limited, ${failovers} auto-failover(s) active.`;

  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS studio_ai_logs (
    id TEXT PRIMARY KEY,
    hub_slug TEXT NOT NULL,
    action_mode TEXT NOT NULL,
    provider_used TEXT DEFAULT '',
    model_used TEXT DEFAULT '',
    summary TEXT NOT NULL,
    issues_found INTEGER DEFAULT 0,
    applied_count INTEGER DEFAULT 0,
    latency_ms INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  )`).run().catch(() => {});

  const logId = `cron_cld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await env.DB.prepare(
    `INSERT INTO studio_ai_logs (id, hub_slug, action_mode, provider_used, model_used, summary, issues_found, applied_count, latency_ms, created_at)
     VALUES (?, 'media-vault', 'daily_link_cron', 'worker_cron', '0 2 * * *', ?, ?, ?, ?, ?)`
  ).bind(logId, summary, broken, failovers, latencyMs, nowIso).run().catch(() => {});

  return { ok: true, checked, broken, failovers, latencyMs, summary };
}

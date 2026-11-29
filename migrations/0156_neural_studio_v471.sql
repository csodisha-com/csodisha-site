-- v471 Neural Studio & Site-Wide Operations Schema (additive, non-destructive)

CREATE TABLE IF NOT EXISTS custom_modules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_or TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_or TEXT NOT NULL DEFAULT '',
  template_type TEXT NOT NULL DEFAULT 'notice-feed',
  mount_mode TEXT NOT NULL DEFAULT 'standalone',
  parent_hub TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '📄',
  status TEXT NOT NULL DEFAULT 'draft',
  config_json TEXT NOT NULL DEFAULT '{}',
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_custom_modules_status_mount ON custom_modules (status, mount_mode);

CREATE TABLE IF NOT EXISTS custom_module_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module_id INTEGER NOT NULL,
  slug TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_or TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  summary_or TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_or TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'published',
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(module_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_custom_module_items_mod_status ON custom_module_items (module_id, status, sort_order);

CREATE TABLE IF NOT EXISTS content_revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id TEXT NOT NULL,
  version_no INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL DEFAULT '',
  post_type TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  snapshot_json TEXT NOT NULL,
  edited_by TEXT NOT NULL DEFAULT '',
  change_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_redirects (
  old_route TEXT PRIMARY KEY,
  new_route TEXT NOT NULL,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS search_zero_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  query_text TEXT NOT NULL,
  pillar TEXT NOT NULL DEFAULT 'all',
  hit_count INTEGER NOT NULL DEFAULT 1,
  resolved_slug TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_search_zero_query_pillar ON search_zero_results (query_text, pillar);
CREATE INDEX IF NOT EXISTS idx_search_zero_status_hits ON search_zero_results (status, hit_count DESC);

CREATE TABLE IF NOT EXISTS user_reports_suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_type TEXT NOT NULL DEFAULT 'error',
  page_url TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  contact_hint TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_user_reports_status ON user_reports_suggestions (status, id DESC);

CREATE TABLE IF NOT EXISTS site_urgent_notice (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text_en TEXT NOT NULL DEFAULT '',
  text_or TEXT NOT NULL DEFAULT '',
  link_url TEXT NOT NULL DEFAULT '',
  expires_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO site_urgent_notice (id, text_en, text_or, link_url, is_active) VALUES (1, '', '', '', 0);

ALTER TABLE job_articles ADD COLUMN deleted_at TEXT;
ALTER TABLE job_articles ADD COLUMN corrigendum_json TEXT NOT NULL DEFAULT '';

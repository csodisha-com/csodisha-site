-- v477 Study Library Ecosystem: CSO School Desk (Nursery-12), Subject Notes, GK, PDF-First Current Affairs,
-- Syllabus & Pattern, PYQs, Starter Kits & CSO Vidya Daan (additive, zero Bucket A data loss).
-- Note: informative_guides already has faqs_json & deleted_at from migration 0158.

-- 1. Additive Study Library metadata columns on informative_guides
ALTER TABLE informative_guides ADD COLUMN study_section TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN school_stage TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN school_class_label TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN school_stream TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN school_board TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN school_resource_kind TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN edition_tag TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN exam_board TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN subject_tag TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN district_tag TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN paper_year TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN issue_month TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN ca_edition_type TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN page_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE informative_guides ADD COLUMN file_size_label TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN marking_scheme_en TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN marking_scheme_or TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN pdf_url TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN topics_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE informative_guides ADD COLUMN flashcards_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE informative_guides ADD COLUMN corrigendum_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE informative_guides ADD COLUMN contributor_name TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN contributor_district TEXT NOT NULL DEFAULT '';
ALTER TABLE informative_guides ADD COLUMN contributor_role TEXT NOT NULL DEFAULT '';

-- 2. Non-destructive backfill of study_section & clean defaults for existing Bucket A Study Library guides
UPDATE informative_guides
SET
  study_section = CASE
    WHEN NULLIF(study_section, '') IS NOT NULL THEN study_section
    WHEN LOWER(COALESCE(category, '')) = 'odisha-gk' THEN 'gk'
    WHEN LOWER(COALESCE(slug, '')) LIKE '%syllabus%' OR LOWER(COALESCE(title_en, '')) LIKE '%syllabus%' THEN 'syllabus'
    WHEN LOWER(COALESCE(slug, '')) LIKE '%pyq%' OR LOWER(COALESCE(title_en, '')) LIKE '%previous year%' THEN 'pyqs'
    WHEN LOWER(COALESCE(slug, '')) LIKE '%current-affairs%' THEN 'current-affairs'
    WHEN LOWER(COALESCE(category, '')) = 'exam-strategy' THEN 'notes'
    ELSE ''
  END,
  exam_board = CASE
    WHEN NULLIF(exam_board, '') IS NOT NULL THEN exam_board
    WHEN LOWER(title_en) LIKE '%opsc%' THEN 'OPSC'
    WHEN LOWER(title_en) LIKE '%osssc%' THEN 'OSSSC'
    WHEN LOWER(title_en) LIKE '%ossc%' THEN 'OSSC'
    WHEN LOWER(title_en) LIKE '%bse%' OR LOWER(title_en) LIKE '%osstet%' OR LOWER(title_en) LIKE '%otet%' THEN 'BSE Odisha'
    WHEN LOWER(title_en) LIKE '%oavs%' THEN 'OAVS'
    WHEN LOWER(title_en) LIKE '%ctet%' OR LOWER(title_en) LIKE '%cbse%' THEN 'CBSE / CTET'
    WHEN LOWER(title_en) LIKE '%ugc net%' OR LOWER(title_en) LIKE '%nta%' THEN 'NTA / UGC NET'
    ELSE 'Odisha & Central'
  END,
  subject_tag = CASE
    WHEN NULLIF(subject_tag, '') IS NOT NULL THEN subject_tag
    WHEN LOWER(COALESCE(category, '')) = 'odisha-gk' THEN 'Odisha GK & History'
    WHEN LOWER(title_en) LIKE '%ctet%' OR LOWER(title_en) LIKE '%osstet%' OR LOWER(title_en) LIKE '%oavs%' THEN 'Pedagogy & Teaching'
    ELSE 'General Studies'
  END,
  edition_tag = CASE
    WHEN NULLIF(edition_tag, '') IS NOT NULL THEN edition_tag
    ELSE '2026-27 Verified'
  END
WHERE LOWER(COALESCE(category, '')) IN ('odisha-gk', 'exam-strategy', 'study-notes', 'study-library', 'syllabus', 'pyqs', 'school');

CREATE INDEX IF NOT EXISTS idx_ig_v477_study_sec ON informative_guides (study_section, status, deleted_at, updated_at);
CREATE INDEX IF NOT EXISTS idx_ig_v477_school ON informative_guides (school_stage, school_board, school_stream, status, deleted_at);

-- 3. CSO Vidya Daan — Community Share & Request Staging Table
CREATE TABLE IF NOT EXISTS study_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_type TEXT NOT NULL DEFAULT 'share',
  study_section TEXT NOT NULL DEFAULT 'notes',
  school_stage TEXT NOT NULL DEFAULT '',
  school_class_label TEXT NOT NULL DEFAULT '',
  school_board TEXT NOT NULL DEFAULT '',
  exam_board TEXT NOT NULL DEFAULT '',
  subject_tag TEXT NOT NULL DEFAULT '',
  paper_year TEXT NOT NULL DEFAULT '',
  variation_tag TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL,
  title_or TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  notes_body TEXT NOT NULL DEFAULT '',
  pdf_r2_key TEXT NOT NULL DEFAULT '',
  pdf_filename TEXT NOT NULL DEFAULT '',
  pdf_size_bytes INTEGER NOT NULL DEFAULT 0,
  contributor_name TEXT NOT NULL DEFAULT '',
  contributor_district TEXT NOT NULL DEFAULT '',
  contributor_role TEXT NOT NULL DEFAULT '',
  contributor_contact TEXT NOT NULL DEFAULT '',
  fulfills_request_id INTEGER DEFAULT NULL,
  upvote_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  published_slug TEXT NOT NULL DEFAULT '',
  submitter_ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_study_sub_type_status ON study_submissions (submission_type, status, upvote_count DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_study_sub_ip ON study_submissions (submitter_ip_hash, created_at);

-- 4. Quick Exam & School Starter Kits (Presets) Table
CREATE TABLE IF NOT EXISTS study_presets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  preset_key TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_or TEXT NOT NULL DEFAULT '',
  subtitle_en TEXT NOT NULL DEFAULT '',
  subtitle_or TEXT NOT NULL DEFAULT '',
  badge_label TEXT NOT NULL DEFAULT '',
  target_url TEXT NOT NULL DEFAULT '/study-library/',
  filter_section TEXT NOT NULL DEFAULT '',
  filter_query TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  deleted_at TEXT DEFAULT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_study_presets_status ON study_presets (status, deleted_at, sort_order);

-- 5. Idempotent Seed of 6 Default Starter Kits (OSSSC Combined, OSSC CGL, BSE Class 10, CHSE +2, OPSC OCS, Balvatika-Class 5)
INSERT OR IGNORE INTO study_presets (
  preset_key, title_en, title_or, subtitle_en, subtitle_or, badge_label, target_url, filter_section, filter_query, sort_order, status
) VALUES
('osssc-combined', 'OSSSC Combined Starter Kit', 'OSSSC କମ୍ବାଇଣ୍ଡ୍ ଷ୍ଟାର୍ଟର୍ କିଟ୍',
 'RI, ARI, Amin, ICDS & Forest Guard: Syllabus, Odia Grammar, Odisha GK & PYQs.',
 'RI, ARI, ଅମିନ, ICDS ଓ ଫରେଷ୍ଟ ଗାର୍ଡ: ସିଲାବସ୍, ଓଡ଼ିଆ ବ୍ୟାକରଣ, ଓଡ଼ିଶା GK ଓ PYQ।',
 'Competitive', '/study-library/notes/?exam_board=OSSSC', 'notes', 'OSSSC', 1, 'published'),

('ossc-cgl', 'OSSC CGL Starter Kit', 'OSSC CGL ଷ୍ଟାର୍ଟର୍ କିଟ୍',
 'Arithmetic, Data Interpretation, Reasoning, Computer Practical & Odisha Current Affairs.',
 'ଗଣିତ, DI, ରିଜନିଂ, କମ୍ପ୍ୟୁଟର ପ୍ରାକ୍ଟିକାଲ୍ ଓ ଓଡ଼ିଶା କରେଣ୍ଟ ଆଫେୟାର୍ସ।',
 'Competitive', '/study-library/notes/?exam_board=OSSC', 'notes', 'OSSC', 2, 'published'),

('bse-class-10', 'BSE Odisha Class 10 Board Kit', 'BSE ଓଡ଼ିଶା ଦଶମ ଶ୍ରେଣୀ ବୋର୍ଡ କିଟ୍',
 'SCERT / BSE Class 10 Odia Medium & English Textbooks, Chapter Notes & Sample Papers.',
 'SCERT / BSE ଦଶମ ଶ୍ରେଣୀ ପାଠ୍ୟପୁସ୍ତକ, ଅଧ୍ୟାୟ ନୋଟ୍ସ ଓ ନମୁନା ପ୍ରଶ୍ନପତ୍ର।',
 'School Board', '/study-library/school/?stage=secondary-9-12&board=scert-bse', 'school', 'Class 10', 3, 'published'),

('chse-plus-2', 'CHSE +2 Science / Commerce / Arts Kit', 'CHSE +୨ ବିଜ୍ଞାନ / ବାଣିଜ୍ୟ / କଳା କିଟ୍',
 'CHSE Odisha +2 Textbooks, Chapter Summaries, Past Board Papers & e-Medhabruti links.',
 'CHSE ଓଡ଼ିଶା +୨ ପାଠ୍ୟପୁସ୍ତକ, ଅଧ୍ୟାୟ ସାରାଂଶ ଓ ବିଗତ ବର୍ଷର ପ୍ରଶ୍ନପତ୍ର।',
 '+2 Higher Sec', '/study-library/school/?stage=secondary-9-12&board=chse', 'school', 'CHSE', 4, 'published'),

('opsc-ocs', 'OPSC OCS / OAS Foundation Kit', 'OPSC OCS / OAS ଫାଉଣ୍ଡେସନ୍ କିଟ୍',
 'Odisha History, Geography, Polity, Mains Strategy, Cut-Off Benchmarks & Monthly CA PDFs.',
 'ଓଡ଼ିଶା ଇତିହାସ, ଭୂଗୋଳ, ରାଜନୀତି, କଟ୍-ଅଫ୍ ଓ ମାସିକ କରେଣ୍ଟ ଆଫେୟାର୍ସ PDF।',
 'Civil Services', '/study-library/gk/?exam_board=OPSC', 'gk', 'OPSC', 5, 'published'),

('balvatika-class-5', 'Balvatika – Class 5 Foundational Kit', 'ବାଳବାଟିକା – ପଞ୍ଚମ ଶ୍ରେଣୀ ମୌଳିକ କିଟ୍',
 'NEP 5+3+3+4 Foundational & Preparatory SCERT/NCERT Textbooks, FLN & Bagless Worksheets.',
 'NEP 5+3+3+4 ବାଳବାଟିକା–୫ମ ଶ୍ରେଣୀ ପାଠ୍ୟପୁସ୍ତକ, FLN ଓ କାର୍ଯ୍ୟପତ୍ରିକା।',
 'NEP 5+3+3+4', '/study-library/school/?stage=foundational-n-2', 'school', 'Balvatika', 6, 'published');

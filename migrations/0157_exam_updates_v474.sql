-- v474 Dedicated Exam Updates Engine (additive, non-destructive)

CREATE TABLE IF NOT EXISTS exam_updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL DEFAULT 'exam-dates',
  title_en TEXT NOT NULL,
  title_or TEXT DEFAULT '',
  conducting_body TEXT DEFAULT '',
  advt_notice_no TEXT DEFAULT '',
  exam_event_date TEXT DEFAULT '',
  stage_status_en TEXT DEFAULT '',
  stage_status_or TEXT DEFAULT '',
  key_action_en TEXT DEFAULT '',
  key_action_or TEXT DEFAULT '',
  summary_en TEXT DEFAULT '',
  summary_or TEXT DEFAULT '',
  details_json TEXT DEFAULT '{}',
  official_url TEXT DEFAULT '',
  pdf_url TEXT DEFAULT '',
  corrigendum_json TEXT DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'published',
  deleted_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_exam_updates_cat_status ON exam_updates (status, category, deleted_at, id DESC);
CREATE INDEX IF NOT EXISTS idx_exam_updates_slug ON exam_updates (slug);

INSERT OR IGNORE INTO exam_updates (
  slug,
  category,
  title_en,
  title_or,
  conducting_body,
  advt_notice_no,
  exam_event_date,
  stage_status_en,
  stage_status_or,
  key_action_en,
  key_action_or,
  summary_en,
  summary_or,
  details_json,
  official_url,
  pdf_url,
  corrigendum_json,
  status
)
SELECT
  slug,
  CASE lifecycle_stage
    WHEN 'admit_card' THEN 'admit-cards'
    WHEN 'result' THEN 'results'
    WHEN 'answer_key' THEN 'answer-keys'
    ELSE 'exam-dates'
  END AS category,
  title_en,
  COALESCE(title_or, ''),
  COALESCE(organisation_en, ''),
  COALESCE(advt_number, ''),
  COALESCE(exam_date, ''),
  CASE lifecycle_stage
    WHEN 'admit_card' THEN 'Admit Card / Exam Schedule Released'
    WHEN 'result' THEN 'Result Declared'
    WHEN 'answer_key' THEN 'Answer Key Released'
    ELSE 'Exam Date Announced'
  END AS stage_status_en,
  CASE lifecycle_stage
    WHEN 'admit_card' THEN 'ଆଡମିଟ୍ କାର୍ଡ / ପରୀକ୍ଷା ସୂଚୀ ପ୍ରକାଶିତ'
    WHEN 'result' THEN 'ଫଳାଫଳ ପ୍ରକାଶିତ'
    WHEN 'answer_key' THEN 'ଉତ୍ତର ସଙ୍କେତ ପ୍ରକାଶିତ'
    ELSE 'ପରୀକ୍ଷା ତାରିଖ ଘୋଷିତ'
  END AS stage_status_or,
  CASE lifecycle_stage
    WHEN 'admit_card' THEN 'Download Admit Card / City Slip'
    WHEN 'result' THEN 'Check Result / Scorecard'
    WHEN 'answer_key' THEN 'Download Answer Key PDF'
    ELSE 'View Exam Schedule'
  END AS key_action_en,
  CASE lifecycle_stage
    WHEN 'admit_card' THEN 'ଆଡମିଟ୍ କାର୍ଡ / ସିଟି ସ୍ଲିପ୍ ଡାଉନଲୋଡ୍ କରନ୍ତୁ'
    WHEN 'result' THEN 'ଫଳାଫଳ / ସ୍କୋରକାର୍ଡ ଦେଖନ୍ତୁ'
    WHEN 'answer_key' THEN 'ଉତ୍ତର ସଙ୍କେତ PDF ଡାଉନଲୋଡ୍ କରନ୍ତୁ'
    ELSE 'ପରୀକ୍ଷା ସୂଚୀ ଦେଖନ୍ତୁ'
  END AS key_action_or,
  COALESCE(summary_en, ''),
  COALESCE(summary_or, ''),
  '{}',
  COALESCE(NULLIF(official_apply_url, ''), NULLIF(official_website_url, ''), ''),
  COALESCE(notification_pdf_url, ''),
  COALESCE(NULLIF(corrigendum_json, ''), '{}'),
  'published'
FROM job_articles
WHERE is_published = 1
  AND deleted_at IS NULL
  AND lifecycle_stage IN ('result', 'admit_card', 'answer_key', 'exam_date', 'exam_update');

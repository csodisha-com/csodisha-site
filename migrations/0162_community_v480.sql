-- v480 Community & Citizen Desk (strictly additive — zero destructive statements, zero Bucket A mutations)
-- Existing community_posts table (from 0141) is preserved and extended with additive v480 columns.

ALTER TABLE community_posts ADD COLUMN ticket_code TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN lang TEXT NOT NULL DEFAULT 'en';
ALTER TABLE community_posts ADD COLUMN district_slug TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN author_name TEXT NOT NULL DEFAULT 'Odisha Aspirant';
ALTER TABLE community_posts ADD COLUMN title TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN body TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN shift_label TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN exam_date TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN category_code TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN toughest_section TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN difficulty_rating INTEGER NOT NULL DEFAULT 3;
ALTER TABLE community_posts ADD COLUMN good_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE community_posts ADD COLUMN status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE community_posts ADD COLUMN is_district_helper INTEGER NOT NULL DEFAULT 0;
ALTER TABLE community_posts ADD COLUMN helper_district TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN upvotes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE community_posts ADD COLUMN admin_reply TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN replied_by TEXT NOT NULL DEFAULT '';
ALTER TABLE community_posts ADD COLUMN deleted_at TEXT;

CREATE INDEX IF NOT EXISTS idx_comm_posts_v480_status ON community_posts(status, deleted_at, is_pinned, created_at);
CREATE INDEX IF NOT EXISTS idx_comm_posts_v480_type ON community_posts(post_type, exam_tag, district_slug);
CREATE INDEX IF NOT EXISTS idx_comm_posts_v480_ticket ON community_posts(ticket_code);

CREATE TABLE IF NOT EXISTS community_replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT 'Odisha Aspirant',
  is_official INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_comm_replies_post ON community_replies(post_id, status, deleted_at);

CREATE TABLE IF NOT EXISTS citizen_corrections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_code TEXT NOT NULL UNIQUE,
  page_url TEXT NOT NULL DEFAULT '',
  issue_type TEXT NOT NULL DEFAULT 'outdated-date',
  details TEXT NOT NULL,
  contact_optional TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_citizen_corr_status ON citizen_corrections(status, created_at);
CREATE INDEX IF NOT EXISTS idx_citizen_corr_ticket ON citizen_corrections(ticket_code);

CREATE TABLE IF NOT EXISTS community_channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform TEXT NOT NULL DEFAULT 'telegram',
  region_or_exam TEXT NOT NULL DEFAULT 'All Odisha',
  title_en TEXT NOT NULL,
  title_or TEXT NOT NULL DEFAULT '',
  handle_or_url TEXT NOT NULL UNIQUE,
  member_badge TEXT NOT NULL DEFAULT 'Verified Channel',
  is_verified INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 10,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_comm_channels_sort ON community_channels(deleted_at, sort_order);

CREATE TABLE IF NOT EXISTS community_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  display_name TEXT NOT NULL,
  district_slug TEXT NOT NULL DEFAULT 'khordha',
  primary_track TEXT NOT NULL DEFAULT 'OSSC / OSSSC',
  alert_mode TEXT NOT NULL DEFAULT 'telegram',
  contact_handle TEXT NOT NULL DEFAULT '',
  erasure_token_hash TEXT NOT NULL DEFAULT '',
  consent_version TEXT NOT NULL DEFAULT 'DPDP-2025-v1',
  consent_granted_at TEXT NOT NULL DEFAULT (datetime('now')),
  retention_until TEXT NOT NULL DEFAULT (datetime('now', '+365 days')),
  is_volunteer_helper INTEGER NOT NULL DEFAULT 0,
  volunteer_approved INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_comm_members_status ON community_members(status, deleted_at, district_slug);
CREATE INDEX IF NOT EXISTS idx_comm_members_token ON community_members(erasure_token_hash);

-- Seed 6 approved Odisha exam Q&As, multi-shift CBT reviews, logistics tips & topper booklists
INSERT OR IGNORE INTO community_posts (
  id, slug, author_user_id, author_display_name, post_type, district_tag, exam_tag,
  title_en, body_en, moderation_status, is_pinned,
  ticket_code, lang, district_slug, author_name, title, body,
  shift_label, exam_date, category_code, toughest_section, difficulty_rating, good_attempts,
  status, is_district_helper, helper_district, upvotes, admin_reply, replied_by
) VALUES
(
  'v480-seed-1', 'osssc-ri-ari-amin-sebc-validity-2026', 'seed', 'Subham Mohanty', 'doubt', 'khordha', 'OSSSC-CRE',
  'Is a 2024 e-District SEBC Certificate valid for OSSSC RI/ARI/AMIN Document Verification?',
  'I applied for OSSSC Combined Recruitment with my 2024 SEBC certificate issued via Odisha e-District. Do I need a fresh non-creamy layer certificate dated within 1 year before DV?',
  'published', 1,
  'CSO-Q10001', 'en', 'khordha', 'Subham Mohanty',
  'Is a 2024 e-District SEBC Certificate valid for OSSSC RI/ARI/AMIN Document Verification?',
  'I applied for OSSSC Combined Recruitment with my 2024 SEBC certificate issued via Odisha e-District. Do I need a fresh non-creamy layer certificate dated within 1 year before DV?',
  '', '', 'SEBC', '', 3, 0,
  'approved', 0, '', 24,
  'For Odisha State SEBC claims, OSSSC requires an SEBC certificate issued within 3 years prior to the closing date of online application (or as specified in the advertisement). Keep your e-District QR-verified PDF and original receipt ready at DV.',
  'CSO Editorial Mentor'
),
(
  'v480-seed-2', 'ossc-cgl-2026-shift-1-cbt-review', 'seed', 'Priyanka Sahoo', 'review', 'cuttack', 'OSSC-CGL',
  'OSSC CGL Prelims CBT Shift-1 Review: Arithmetic lengthy, DI & Computer scoring',
  'Attempted 118 with ~90% accuracy. Data Interpretation had 3 clean pie/bar sets, while Time-Speed-Distance and Mensuration took extra time. Current Affairs focused on Odisha Budget 2026 & Subhadra Yojana.',
  'published', 1,
  'CSO-Q10002', 'en', 'cuttack', 'Priyanka Sahoo',
  'OSSC CGL Prelims CBT Shift-1 Review: Arithmetic lengthy, DI & Computer scoring',
  'Attempted 118 with ~90% accuracy. Data Interpretation had 3 clean pie/bar sets, while Time-Speed-Distance and Mensuration took extra time. Current Affairs focused on Odisha Budget 2026 & Subhadra Yojana.',
  'Shift 1 (09:00 AM)', '2026-10-18', 'UR', 'Arithmetic', 4, 114,
  'approved', 1, 'Cuttack', 31,
  'Logged into the OSSC CGL Shift-1 difficulty tracker. Normalisation usually rewards lengthy Arithmetic shifts by +3 to +5 marks.',
  'CSO Exam Desk'
),
(
  'v480-seed-3', 'ossc-cgl-2026-shift-2-cbt-review', 'seed', 'Rakesh Naik', 'review', 'sambalpur', 'OSSC-CGL',
  'OSSC CGL Prelims CBT Shift-2 Review: Reasoning puzzles moderate, Computer easy',
  'Shift 2 felt slightly faster in Arithmetic than Shift 1, but seating arrangement and blood-relation puzzles needed careful reading. 108–112 net attempts look safe for SEBC.',
  'published', 0,
  'CSO-Q10003', 'en', 'sambalpur', 'Rakesh Naik',
  'OSSC CGL Prelims CBT Shift-2 Review: Reasoning puzzles moderate, Computer easy',
  'Shift 2 felt slightly faster in Arithmetic than Shift 1, but seating arrangement and blood-relation puzzles needed careful reading. 108–112 net attempts look safe for SEBC.',
  'Shift 2 (02:00 PM)', '2026-10-18', 'SEBC', 'Reasoning', 3, 110,
  'approved', 0, '', 19,
  '', ''
),
(
  'v480-seed-4', 'bbsr-patia-ion-digital-zone-travel-tips', 'seed', 'Debashis Panda', 'logistics', 'khordha', 'OPSC-OAS',
  'Exam-Center Logistics: Reaching iON Digital Zone Patia / Infocity from Bhubaneswar Station',
  'Mo Bus Route 11 and Route 18 depart every 12 minutes from Master Canteen towards KIIT Square / Infocity (fare Rs 20–25, takes 45 mins in morning rush). Leave by 07:15 AM for a 09:00 AM gate close; locker counters charge Rs 20 for bags.',
  'published', 1,
  'CSO-Q10004', 'en', 'khordha', 'Debashis Panda',
  'Exam-Center Logistics: Reaching iON Digital Zone Patia / Infocity from Bhubaneswar Station',
  'Mo Bus Route 11 and Route 18 depart every 12 minutes from Master Canteen towards KIIT Square / Infocity (fare Rs 20–25, takes 45 mins in morning rush). Leave by 07:15 AM for a 09:00 AM gate close; locker counters charge Rs 20 for bags.',
  '', '', 'UR', '', 2, 0,
  'approved', 1, 'Khordha', 42,
  'Verified with local Khordha District Helper. Always carry 2 extra passport photos and original Aadhaar/Voter ID.',
  'CSO Logistics Desk'
),
(
  'v480-seed-5', 'opsc-oas-topper-booklist-odia-medium', 'seed', 'Smita Dash', 'story', 'puri', 'OPSC-OAS',
  'How I cleared OPSC OCS Prelims & Mains from Puri with self-study & SCERT/NCERT notes',
  'I stuck to a tight 6-book list: Laxmikanth Polity, Spectrum Modern India, Odisha Yearbook + SCERT Class 8–10 History/Geography, and daily 2-hour Odia/English answer writing. Solving 10 years of OPSC PYQs boosted my GS Paper-I score by 38 marks.',
  'published', 1,
  'CSO-Q10005', 'en', 'puri', 'Smita Dash',
  'How I cleared OPSC OCS Prelims & Mains from Puri with self-study & SCERT/NCERT notes',
  'I stuck to a tight 6-book list: Laxmikanth Polity, Spectrum Modern India, Odisha Yearbook + SCERT Class 8–10 History/Geography, and daily 2-hour Odia/English answer writing. Solving 10 years of OPSC PYQs boosted my GS Paper-I score by 38 marks.',
  '', '', 'UR', '', 3, 0,
  'approved', 1, 'Puri', 56,
  'Congratulations Smita! Your concise SCERT + PYQ strategy is pinned for first-time Odisha Civil Services aspirants.',
  'CSO Editorial Mentor'
),
(
  'v480-seed-6', 'osssc-forest-guard-pet-running-odia-tip', 'seed', 'ବିଶ୍ୱଜିତ୍ ବେହେରା', 'doubt', 'balasore', 'OSSSC-CRE',
  'ଓଡ଼ିଶା ଫରେଷ୍ଟ ଗାର୍ଡ / ପୋଲିସ୍ PET ୨୫ କି.ମି. ଚାଲିବା ଅଭ୍ୟାସ କିପରି କରିବେ?',
  'ମୋର ଲିଖିତ ପରୀକ୍ଷା ସ୍କୋର୍ ଭଲ ଅଛି, କିନ୍ତୁ ୪ ଘଣ୍ଟାରେ ୨୫ କି.ମି. ଚାଲିବା ପାଇଁ କେଉଁ ସମୟରେ ଅଭ୍ୟାସ କରିବା ଉଚିତ୍ ଓ କେଉଁ ଜୋତା ଭଲ ହେବ?',
  'published', 0,
  'CSO-Q10006', 'or', 'balasore', 'ବିଶ୍ୱଜିତ୍ ବେହେରା',
  'ଓଡ଼ିଶା ଫରେଷ୍ଟ ଗାର୍ଡ / ପୋଲିସ୍ PET ୨୫ କି.ମି. ଚାଲିବା ଅଭ୍ୟାସ କିପରି କରିବେ?',
  'ମୋର ଲିଖିତ ପରୀକ୍ଷା ସ୍କୋର୍ ଭଲ ଅଛି, କିନ୍ତୁ ୪ ଘଣ୍ଟାରେ ୨୫ କି.ମି. ଚାଲିବା ପାଇଁ କେଉଁ ସମୟରେ ଅଭ୍ୟାସ କରିବା ଉଚିତ୍ ଓ କେଉଁ ଜୋତା ଭଲ ହେବ?',
  '', '', 'SC', '', 3, 0,
  'approved', 0, '', 17,
  'ପ୍ରଥମ ୨ ସପ୍ତାହ ସକାଳ ୫ଟାରେ ୮–୧୨ କି.ମି. ଦ୍ରୁତ ଚାଲିବା ଅଭ୍ୟାସ କରନ୍ତୁ ଓ ତୃତୀୟ ସପ୍ତାହରୁ ୧୮–୨୫ କି.ମି. ଟାଇମ୍-ଟ୍ରାଏଲ୍ ଦିଅନ୍ତୁ। ହାଲୁକା କୁସନ୍ ସ୍ପୋର୍ଟ୍ସ ଜୋତା ଓ ORS ସାଙ୍ଗରେ ରଖନ୍ତୁ।',
  'CSO PET Mentor'
);

-- Seed verified CSOdisha official alert channels
INSERT OR IGNORE INTO community_channels (platform, region_or_exam, title_en, title_or, handle_or_url, member_badge, is_verified, sort_order) VALUES
('telegram', 'All Odisha Jobs & PDFs', 'CSOdisha Official Telegram Alerts', 'CSOdisha ଅଫିସିଆଲ୍ ଟେଲିଗ୍ରାମ୍', 'https://t.me/csodisha', 'Official Alert Channel', 1, 10),
('whatsapp', 'Instant Job & Result Pings', 'CSOdisha Official WhatsApp Channel', 'CSOdisha ଅଫିସିଆଲ୍ ହ୍ୱାଟସ୍‌ଆପ୍', 'https://whatsapp.com/channel/0029Vb9aQYZ1Hspy0nfzRe0w', 'Verified Broadcast', 1, 20),
('youtube', 'Syllabus, PYQ & Scheme Explainers', 'Common Sense Odisha YouTube', 'CSOdisha ୟୁଟ୍ୟୁବ୍ ଚ୍ୟାନେଲ୍', 'https://www.youtube.com/@CSOdisha', 'Video Walkthroughs', 1, 30),
('x', 'Live Exam Dates & Breaking Notices', 'CSOdisha on X (Twitter)', 'CSOdisha X (ଟୁଇଟର୍)', 'https://x.com/csodisha', 'Fast Notice Desk', 1, 40),
('instagram', 'Visual Infographics & Daily GK', 'CSOdisha Official Instagram', 'CSOdisha ଇନଷ୍ଟାଗ୍ରାମ୍', 'https://www.instagram.com/csodisha.official/', 'Daily GK & Reels', 1, 50),
('facebook', 'District Schemes & Citizen Updates', 'Common Sense Odisha Facebook Page', 'CSOdisha ଫେସବୁକ୍ ପେଜ୍', 'https://www.facebook.com/profile.php?id=61596187936770', 'Citizen Updates', 1, 60);

-- Seed 3 approved public Verified District Helpers (zero private contact data)
INSERT OR IGNORE INTO community_members (
  display_name, district_slug, primary_track, alert_mode, contact_handle,
  erasure_token_hash, consent_version, is_volunteer_helper, volunteer_approved, status
)
SELECT 'Debashis Panda', 'khordha', 'OPSC / OSSC', 'telegram', '', '', 'DPDP-2025-v1', 1, 1, 'active'
WHERE NOT EXISTS (SELECT 1 FROM community_members WHERE display_name = 'Debashis Panda' AND district_slug = 'khordha');

INSERT OR IGNORE INTO community_members (
  display_name, district_slug, primary_track, alert_mode, contact_handle,
  erasure_token_hash, consent_version, is_volunteer_helper, volunteer_approved, status
)
SELECT 'Priyanka Sahoo', 'cuttack', 'OSSC CGL', 'telegram', '', '', 'DPDP-2025-v1', 1, 1, 'active'
WHERE NOT EXISTS (SELECT 1 FROM community_members WHERE display_name = 'Priyanka Sahoo' AND district_slug = 'cuttack');

INSERT OR IGNORE INTO community_members (
  display_name, district_slug, primary_track, alert_mode, contact_handle,
  erasure_token_hash, consent_version, is_volunteer_helper, volunteer_approved, status
)
SELECT 'Smita Dash', 'puri', 'OPSC OAS', 'whatsapp', '', '', 'DPDP-2025-v1', 1, 1, 'active'
WHERE NOT EXISTS (SELECT 1 FROM community_members WHERE display_name = 'Smita Dash' AND district_slug = 'puri');

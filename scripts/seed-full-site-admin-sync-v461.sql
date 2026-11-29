-- v461 Idempotent Full-Site Content Sync into Cloudflare D1 (cso-database)

-- Mirrors 18 Career Roadmaps, Odisha Special 30-District Atlas & GK, 7 Exam Tracks/Syllabi, 4 Results/Admissions Guides & 12 Schemes/Scholarships

INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-track-civil-services', 'track', 1, '', 'civil-services', 'Civil Services', 'ସିଭିଲ୍ ସର୍ଭିସେସ୍', '🏛️', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-track-engineering-it', 'track', 1, '', 'engineering-it', 'Engineering / IT', 'ଇଞ୍ଜିନିୟରିଂ ଓ ଆଇଟି', '💻', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-track-banking-finance', 'track', 1, '', 'banking-finance', 'Banking & Finance', 'ବ୍ୟାଙ୍କିଂ ଓ ଅର୍ଥନୀତି', '🏦', '', '', 3, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-track-healthcare', 'track', 1, '', 'healthcare', 'Healthcare', 'ସ୍ୱାସ୍ଥ୍ୟସେବା', '🩺', '', '', 4, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-track-agriculture', 'track', 1, '', 'agriculture', 'Agriculture', 'କୃଷି ଓ ଆନୁଷଙ୍ଗିକ', '🌾', '', '', 5, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-track-pathways', 'track', 1, '', 'pathways', 'Career Stage & Pathways', 'କ୍ୟାରିୟର ପର୍ଯ୍ୟାୟ ଓ ମାର୍ଗଦର୍ଶନ', '🧭', '', '', 6, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-odisha-state-pcs', 'subtrack', 2, 'ctax-track-civil-services', 'odisha-state-pcs', 'Odisha State Civil Services (OPSC)', 'ଓଡ଼ିଶା ରାଜ୍ୟ ପ୍ରଶାସନିକ ସେବା (OPSC)', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-union-civil-services', 'subtrack', 2, 'ctax-track-civil-services', 'union-civil-services', 'Union Civil Services (UPSC)', 'କେନ୍ଦ୍ର ଲୋକସେବା (UPSC)', '', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-psu-gate-engineering', 'subtrack', 2, 'ctax-track-engineering-it', 'psu-gate-engineering', 'GATE, PSU & State Engineering', 'GATE, PSU ଓ ରାଜ୍ୟ ଇଞ୍ଜିନିୟରିଂ', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-software-ai-cloud', 'subtrack', 2, 'ctax-track-engineering-it', 'software-ai-cloud', 'Software, AI & Cloud IT', 'ସଫ୍ଟୱେର୍, AI ଓ କ୍ଲାଉଡ୍ ଆଇଟି', '', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-public-sector-banks', 'subtrack', 2, 'ctax-track-banking-finance', 'public-sector-banks', 'Public Sector & Regulatory Banks', 'ସରକାରୀ ବ୍ୟାଙ୍କ ଓ ନିୟାମକ ସଂସ୍ଥା', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-insurance-finance', 'subtrack', 2, 'ctax-track-banking-finance', 'insurance-finance', 'Insurance, Accounting & Finance', 'ବୀମା, ଆକାଉଣ୍ଟିଂ ଓ ଅର୍ଥନୀତି', '', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-medical-doctors', 'subtrack', 2, 'ctax-track-healthcare', 'medical-doctors', 'Medical, Dental & AYUSH Cadre', 'ଡାକ୍ତରୀ, ଦନ୍ତ ଓ ଆୟୁଷ ସେବା', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-nursing-allied', 'subtrack', 2, 'ctax-track-healthcare', 'nursing-allied', 'Nursing, Pharmacy & Allied Health', 'ନର୍ସିଂ, ଫାର୍ମାସୀ ଓ ସ୍ୱାସ୍ଥ୍ୟ ସହାୟକ', '', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-agri-officers', 'subtrack', 2, 'ctax-track-agriculture', 'agri-officers', 'Agricultural & Allied State Officers', 'କୃଷି ଓ ଆନୁଷଙ୍ଗିକ ଅଧିକାରୀ', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-agri-research-ouat', 'subtrack', 2, 'ctax-track-agriculture', 'agri-research-ouat', 'OUAT, ICAR & Agri-Tech Research', 'OUAT, ICAR ଓ କୃଷି ଗବେଷଣା', '', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-school-college-tracks', 'subtrack', 2, 'ctax-track-pathways', 'school-college-tracks', 'After 10th / 12th & Degree Streams', 'ଦଶମ / ଦ୍ୱାଦଶ ଓ ସ୍ନାତକ ମାର୍ଗ', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-sub-skill-apprenticeship', 'subtrack', 2, 'ctax-track-pathways', 'skill-apprenticeship', 'Skill India, ITI & Apprenticeships', 'ଦକ୍ଷତା ବିକାଶ, ITI ଓ ଆପ୍ରେଣ୍ଟିସ୍', '', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-oas-ops-ofs', 'role_stream', 3, 'ctax-sub-odisha-state-pcs', 'oas-ops-ofs', 'OAS / OPS / OFS Group-A Officer', 'OAS / OPS / OFS ଗ୍ରୁପ୍-ଏ ଅଧିକାରୀ', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-ors-otds', 'role_stream', 3, 'ctax-sub-odisha-state-pcs', 'ors-otds', 'ORS / OTS / Group-B Executive', 'ORS / OTS / ଗ୍ରୁପ୍-ବି ଅଧିକାରୀ', '', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-ias-ips-ifs', 'role_stream', 3, 'ctax-sub-union-civil-services', 'ias-ips-ifs', 'IAS / IPS / IFS All-India Services', 'IAS / IPS / IFS ସର୍ବଭାରତୀୟ ସେବା', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-opsc-aee-je', 'role_stream', 3, 'ctax-sub-psu-gate-engineering', 'opsc-aee-je', 'OPSC AEE & OSSC Junior Engineer', 'OPSC AEE ଓ OSSC ଜୁନିୟର ଇଞ୍ଜିନିୟର', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-fullstack-ai-eng', 'role_stream', 3, 'ctax-sub-software-ai-cloud', 'fullstack-ai-eng', 'Full-Stack, Data & AI Engineer', 'ଫୁଲ୍-ଷ୍ଟାକ୍, ଡାଟା ଓ AI ଇଞ୍ଜିନିୟର', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-rbi-sbi-ibps-po', 'role_stream', 3, 'ctax-sub-public-sector-banks', 'rbi-sbi-ibps-po', 'RBI Grade B / SBI PO / IBPS PO', 'RBI ଗ୍ରେଡ୍-ବି / SBI PO / IBPS PO', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-nabard-lic-ca', 'role_stream', 3, 'ctax-sub-insurance-finance', 'nabard-lic-ca', 'NABARD Grade A / LIC AAO / CA', 'NABARD ଗ୍ରେଡ୍-ଏ / LIC AAO / CA', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-omhs-medical-officer', 'role_stream', 3, 'ctax-sub-medical-doctors', 'omhs-medical-officer', 'OPSC Medical Officer (OMHS)', 'OPSC ମେଡିକାଲ୍ ଅଫିସର୍ (OMHS)', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-osssc-nursing-pharma', 'role_stream', 3, 'ctax-sub-nursing-allied', 'osssc-nursing-pharma', 'OSSSC Nursing Officer & Pharmacist', 'OSSSC ନର୍ସିଂ ଅଫିସର୍ ଓ ଫାର୍ମାସିଷ୍ଟ', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-opsc-aao-aho', 'role_stream', 3, 'ctax-sub-agri-officers', 'opsc-aao-aho', 'OPSC AAO / AHO / Soil Conservation', 'OPSC AAO / AHO / ମୃତ୍ତିକା ସଂରକ୍ଷଣ', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-plus2-entrance-guide', 'role_stream', 3, 'ctax-sub-school-college-tracks', 'plus2-entrance-guide', 'JEE / NEET / CUET / CLAT Track', 'JEE / NEET / CUET / CLAT ମାର୍ଗ', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-role-nats-naps-iti', 'role_stream', 3, 'ctax-sub-skill-apprenticeship', 'nats-naps-iti', 'NATS / NAPS & Odisha Skill Centres', 'NATS / NAPS ଓ ଓଡ଼ିଶା ଦକ୍ଷତା କେନ୍ଦ୍ର', '', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-region-odisha', 'region', 1, '', 'odisha', 'Odisha', 'ଓଡ଼ିଶା', '📍', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-region-central', 'region', 1, '', 'central', 'Central', 'କେନ୍ଦ୍ର ସରକାର', '🇮🇳', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-region-all-india', 'region', 1, '', 'all-india', 'All Over India', 'ସମଗ୍ର ଭାରତ', '🌏', '', '', 3, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-stage-after-10th-12th', 'stage', 1, '', 'after-10th-12th', 'After 10th / 12th', 'ଦଶମ / ଦ୍ୱାଦଶ ପରେ', '🎒', '', '', 1, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-stage-graduate', 'stage', 1, '', 'graduate', 'Graduate', 'ସ୍ନାତକ', '🎓', '', '', 2, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-stage-postgraduate', 'stage', 1, '', 'postgraduate', 'Postgraduate', 'ସ୍ନାତକୋତ୍ତର', '📘', '', '', 3, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-stage-internship-apprenticeship', 'stage', 1, '', 'internship-apprenticeship', 'Internship & Apprenticeship', 'ଇଣ୍ଟର୍ନସିପ୍ ଓ ଆପ୍ରେଣ୍ଟିସ୍', '🛠️', '', '', 4, 1);
INSERT OR IGNORE INTO career_taxonomy_nodes (id, kind, level, parent_id, slug, label_en, label_or, icon, description_en, description_or, sort_order, active) VALUES ('ctax-stage-all-stages', 'stage', 1, '', 'all-stages', 'All Stages', 'ସମସ୍ତ ପର୍ଯ୍ୟାୟ', '✨', '', '', 5, 1);

INSERT OR IGNORE INTO scheme_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stax_l1_odisha', 1, NULL, 'odisha-state-government', 'Odisha State Government', 'ଓଡ଼ିଶା ରାଜ୍ୟ ସରକାର', '', '', '🏛️', 'emerald', 10, 1, '2026-11-29 04:02:01');
INSERT OR IGNORE INTO scheme_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stax_l1_central', 1, NULL, 'central-government-goi', 'Central Government (GoI)', 'କେନ୍ଦ୍ର ସରକାର (ଭାରତ)', '', '', '🇮🇳', 'emerald', 20, 1, '2026-11-29 04:02:01');
INSERT OR IGNORE INTO scheme_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stax_l2_odisha_edu', 2, 'stax_l1_odisha', 'education-scholarships', 'Education & Scholarships', 'ଶିକ୍ଷା ଓ ଛାତ୍ରବୃତ୍ତି', '', '', '🎓', 'emerald', 10, 1, '2026-11-29 04:02:01');
INSERT OR IGNORE INTO scheme_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stax_l2_odisha_agri', 2, 'stax_l1_odisha', 'agriculture-farmers', 'Agriculture & Farmers', 'କୃଷି ଓ କୃଷକ କଲ୍ୟାଣ', '', '', '🌾', 'emerald', 20, 1, '2026-11-29 04:02:01');
INSERT OR IGNORE INTO scheme_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stax_l2_odisha_women', 2, 'stax_l1_odisha', 'women-child-empowerment', 'Women & Child Empowerment', 'ମହିଳା ଓ ଶିଶୁ ସଶକ୍ତିକରଣ', '', '', '👩', 'emerald', 30, 1, '2026-11-29 04:02:01');

INSERT OR IGNORE INTO study_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stl_l1_central_exams', 1, NULL, 'central-competitive-exams', 'Central Competitive Exams', 'କେନ୍ଦ୍ରୀୟ ପ୍ରତିଯୋଗିତାମୂଳକ ପରୀକ୍ଷା', '', '', '🇮🇳', 'indigo', 10, 1, '2026-11-29 04:02:01');
INSERT OR IGNORE INTO study_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stl_l1_odisha_state', 1, NULL, 'odisha-state-exams', 'Odisha State Exams', 'ଓଡ଼ିଶା ରାଜ୍ୟ ପରୀକ୍ଷା', '', '', '🏛️', 'indigo', 20, 1, '2026-11-29 04:02:01');
INSERT OR IGNORE INTO study_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stl_l1_teaching_educator', 1, NULL, 'teaching-educator-exams', 'Teaching & Educator Exams', 'ଶିକ୍ଷକ ଓ ଶିକ୍ଷା ପରୀକ୍ଷା', '', '', '🎓', 'indigo', 30, 1, '2026-11-29 04:02:01');
INSERT OR IGNORE INTO study_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, subtitle_en, subtitle_or, icon, accent_variant, sort_order, is_published, updated_at) VALUES ('stl_l1_school_board', 1, NULL, 'school-board-notes', 'School & Board Exams', 'ବିଦ୍ୟାଳୟ ଓ ବୋର୍ଡ ପରୀକ୍ଷା', '', '', '📘', 'indigo', 40, 1, '2026-11-29 04:02:01');

INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-opsc-oas', 'opsc-oas-ofs-ops-ors', 'OPSC Odisha Civil Services (OAS / OFS / OPS / ORS)', 'ଓଡ଼ିଶା ପ୍ରଶାସନିକ, ଅର୍ଥ, ପୋଲିସ୍ ଓ ରାଜସ୍ୱ ସେବା', 'civil-services', '', '', 'odisha', 'graduate', 'Flagship Odisha Group-A & Group-B executive pathway into District Administration, State Finance, Police DSP, and Revenue Tahasildar cadres.', 'ଜିଲ୍ଲା ପ୍ରଶାସନ, ରାଜ୍ୟ ଅର୍ଥସେବା, ପୋଲିସ୍ DSP ଏବଂ ରାଜସ୍ୱ ତହସିଲଦାର ପଦବୀ ପାଇଁ ଓଡ଼ିଶାର ଶୀର୍ଷ Group-A ଓ Group-B ପରୀକ୍ଷା ମାର୍ଗ।', '### Preparation Blueprint
- Build a strong 6-month foundation with NCERTs (Class 6–12), Laxmikanth Polity, and Odisha History/Geography/Economy.
- Practice daily mains answer writing (150–250 words) aligned to the updated UPSC-pattern OPSC OCS syllabus.
- Complete 15+ full-length Prelims & Mains test series with dedicated Odisha budget and Economic Survey notes.

### Selection Stages
- Stage 1 — Prelims (Objective): GS Paper I (200M) + CSAT Paper II (200M, 33% qualifying, 1/3rd negative).
- Stage 2 — Mains (Written, 1750M): Qualifying Odia & English + Essay (250M) + 4 GS Papers (1000M) + 1 Optional (500M).
- Stage 3 — Personality Test (250M) & Medical / Document Verification at OPSC, Cuttack.

### Career Growth & Promotion Ladder
- Years 0–5: OAS Group-A (JB) — BDO / Deputy Collector / Tahasildar (ORSP L-12).
- Years 5–10: OAS Group-A (SB) — Sub-Collector / ADM / Under Secretary (ORSP L-13/L-14).
- Years 10–15+: OAS Superior Administrative Grade / Special Secretary → IAS Conferment (UPSC Selection).

### Required Certificates
- HSC / 10th Certificate (DOB + Odia language proof)
- Graduation Provisional / Original Certificate & Marksheets
- Odisha Resident & Valid Caste / SEBC / EWS / PwBD Certificate (e-District)
- NOC from Employer (if already in Govt service)', '### ପ୍ରସ୍ତୁତି ରୋଡମ୍ୟାପ୍
- NCERT (୬ଷ୍ଠ–୧୨ଶ), ଭାରତୀୟ ସମ୍ବିଧାନ ଏବଂ ଓଡ଼ିଶା ଇତିହାସ/ଭୂଗୋଳ/ଅର୍ଥନୀତି ଉପରେ ଦୃଢ଼ ମୂଳଦୁଆ ଗଢ଼ନ୍ତୁ।
- UPSC ଢାଞ୍ଚାର OPSC OCS ମେନ୍ସ ପାଇଁ ନିୟମିତ ଉତ୍ତର ଲିଖନ ଅଭ୍ୟାସ କରନ୍ତୁ।
- ଓଡ଼ିଶା ବଜେଟ୍ ଓ ଅର୍ଥନୈତିକ ସର୍ବେକ୍ଷଣ ନୋଟ୍ସ ସହ ମକ୍ ଟେଷ୍ଟ ଦିଅନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ପ୍ରିଲିମ୍ସ: GS ପେପର୍-୧ (୨୦୦) + CSAT ପେପର୍-୨ (୨୦୦, ୩୩% କ୍ୱାଲିଫାଇଙ୍ଗ୍)।
- ପର୍ଯ୍ୟାୟ ୨ — ମେନ୍ସ (୧୭୫୦ ମାର୍କ): ଓଡ଼ିଆ ଓ ଇଂରାଜୀ (କ୍ୱାଲିଫାଇଙ୍ଗ୍) + ପ୍ରବନ୍ଧ + ୪ଟି GS ପେପର୍ + ଗୋଟିଏ ଇଚ୍ଛାଧୀନ ବିଷୟ।
- ପର୍ଯ୍ୟାୟ ୩ — ସାକ୍ଷାତକାର (୨୫୦ ମାର୍କ) ଏବଂ Cuttack OPSC ରେ ଡକ୍ୟୁମେଣ୍ଟ ଯାଞ୍ଚ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୫ ବର୍ଷ: OAS Group-A (JB) — BDO / ଡେପୁଟି କଲେକ୍ଟର୍ (ORSP L-12)।
- ୫–୧୦ ବର୍ଷ: OAS (SB) — ସବ୍-କଲେକ୍ଟର୍ / ADM / ଅଣ୍ଡର୍ ସେକ୍ରେଟାରୀ (L-13/14)।
- ୧୦–୧୫+ ବର୍ଷ: ସ୍ପେଶାଲ୍ ସେକ୍ରେଟାରୀ → IAS କନଫରମେଣ୍ଟ୍।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ଦଶମ ପ୍ରମାଣପତ୍ର (ଜନ୍ମ ତାରିଖ ଓ ଓଡ଼ିଆ ଭାଷା ପ୍ରମାଣ)
- ସ୍ନାତକ ଡିଗ୍ରୀ ସାର୍ଟିଫିକେଟ୍ ଓ ମାର୍କସିଟ୍
- ଓଡ଼ିଶା ବାସିନ୍ଦା ଓ ଜାତି/SEBC/EWS/PwBD ପ୍ରମାଣପତ୍ର (e-District)
- ସରକାରୀ ଚାକିରିରେ ଥିଲେ NOC', 'Any Bachelor’s Degree + Odia read/write/speak (ME standard). Age: 21–38 yrs (UR), +5 yrs SC/ST/SEBC/Women.', 'ORSP Level-12 (₹56,100 Basic; ~₹89,000+ Gross with DA & HRA)', 'OPSC OCS Prelims (GS + CSAT) → Mains (9 Papers) → Interview', '[{"label":"OPSC Official Portal","url":"https://www.opsc.gov.in"},{"label":"Gopabandhu Academy (GAA)","url":"https://gaaodisha.gov.in"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-ossc-cglre', 'ossc-cglre-departmental-cadres', 'OSSC CGLRE & Departmental Cadres (Inspector, Auditor, ASO)', 'ରାଜ୍ୟ ସ୍ନାତକ ସ୍ତରୀୟ ବିଭାଗୀୟ ପଦବୀ — ଇନ୍ସପେକ୍ଟର, ଅଡିଟର ଓ ASO', 'civil-services', '', '', 'odisha', 'graduate', 'Fast-track Group-B & Group-C graduate state recruitment for Inspector of Supplies, Auditor, Junior Assistant (HoD), and Secretariat ASO roles.', 'ଯୋଗାଣ ନିରୀକ୍ଷକ, ଅଡିଟର, HoD ଜୁନିୟର ଆସିଷ୍ଟାଣ୍ଟ ଏବଂ ସଚିବାଳୟ ASO ପାଇଁ OSSC ର ସବୁଠୁ ଲୋକପ୍ରିୟ ସ୍ନାତକ ନିଯୁକ୍ତି ମାର୍ଗ।', '### Winning OSSC CGLRE Strategy
- Master Class 10 Arithmetic & Data Interpretation tables/charts to clear the Prelims cutoff comfortably.
- Build crisp Odia precis/translation and English grammar skills for Mains Paper-I.
- Practice practical Excel formulas, Mail Merge in MS Word, and PowerPoint slides 2 weeks before the Skill Test.

### Selection Stages
- Stage 1 — Preliminary Exam (150 Marks, 150 Mins): Arithmetic, Data Interpretation, Logical Reasoning, Current Affairs & Computer.
- Stage 2 — Main Written Exam (200 Marks): Paper I (Odia & English Language — 100M) + Paper II (General Studies — 100M).
- Stage 3 — Computer Skill Test (50 Marks, Qualifying — MS Word, Excel, PowerPoint, Windows) & Certificate Verification.

### Career Growth & Promotion Ladder
- Years 0–6: Junior Assistant / Inspector / Auditor (ORSP L-7 to L-9).
- Years 6–12: Senior Assistant / Section Officer / Senior Inspector (ORSP L-10 to L-11).
- Years 12–18: Establishment Officer / Assistant Director / Desk Officer (ORSP L-12).

### Required Certificates
- 10th, +2 & Graduation Marksheets & Certificates
- Odia Pass Certificate (HSC / ME Standard)
- PGDCA / Basic Computer Certificate (where specified)
- Valid Caste / SEBC (within 3 yrs) / EWS / Sports / Ex-Serviceman Proof', '### OSSC CGLRE ସଫଳତା କୌଶଳ
- ପ୍ରିଲିମ୍ସ ପାଇଁ ଦଶମ ସ୍ତରର ଗଣିତ ଓ ଡାଟା ଇଣ୍ଟରପ୍ରିଟେସନ୍ ଉପରେ ଅଧିକ ଅଭ୍ୟାସ କରନ୍ତୁ।
- ମେନ୍ସ ପାଇଁ ଓଡ଼ିଆ ଅନୁବାଦ, ସାରାଂଶ ଲିଖନ ଓ ଇଂରାଜୀ ବ୍ୟାକରଣ ମଜବୁତ କରନ୍ତୁ।
- ସ୍କିଲ୍ ଟେଷ୍ଟ ପୂର୍ବରୁ MS Word, Excel ଓ PowerPoint ଅଭ୍ୟାସ କରନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ପ୍ରିଲିମ୍ସ (୧୫୦ ମାର୍କ): ଗଣିତ, DI, ତର୍କଶକ୍ତି, ସାମ୍ପ୍ରତିକ ଘଟଣା ଓ କମ୍ପ୍ୟୁଟର।
- ପର୍ଯ୍ୟାୟ ୨ — ମେନ୍ସ (୨୦୦ ମାର୍କ): ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ଭାଷା (୧୦୦) + ସାଧାରଣ ଅଧ୍ୟୟନ (୧୦୦)।
- ପର୍ଯ୍ୟାୟ ୩ — କମ୍ପ୍ୟୁଟର ସ୍କିଲ୍ ଟେଷ୍ଟ (୫୦ ମାର୍କ, କ୍ୱାଲିଫାଇଙ୍ଗ୍) ଓ ସାର୍ଟିଫିକେଟ୍ ଯାଞ୍ଚ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୬ ବର୍ଷ: ଜୁନିୟର ଆସିଷ୍ଟାଣ୍ଟ / ଇନ୍ସପେକ୍ଟର / ଅଡିଟର (L-7 ରୁ L-9)।
- ୬–୧୨ ବର୍ଷ: ସିନିୟର ଆସିଷ୍ଟାଣ୍ଟ / ସେକ୍ସନ ଅଫିସର୍ (L-10/11)।
- ୧୨–୧୮ ବର୍ଷ: ଏଷ୍ଟାବ୍ଲିଶମେଣ୍ଟ ଅଫିସର୍ / ଆସିଷ୍ଟାଣ୍ଟ ଡାଇରେକ୍ଟର୍ (L-12)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ୧୦ମ, +୨ ଓ ସ୍ନାତକ ମାର୍କସିଟ୍ ଏବଂ ପ୍ରମାଣପତ୍ର
- ଓଡ଼ିଆ ପାସ୍ ପ୍ରମାଣପତ୍ର (HSC / ME)
- PGDCA / କମ୍ପ୍ୟୁଟର ସାର୍ଟିଫିକେଟ୍
- ବୈଧ ଜାତି / SEBC / EWS ପ୍ରମାଣପତ୍ର', 'Bachelor’s Degree in any discipline + Basic Computer Knowledge + Odia up to Class 7/10. Age: 21–38 yrs.', 'ORSP Level-9 (₹35,400 Basic; ~₹56,000+ Gross) · Level-7 for Jr. Asst', 'OSSC CGLRE Prelims → Mains (Language + GS) → Computer Skill Test', '[{"label":"OSSC Official Portal","url":"https://www.ossc.gov.in"},{"label":"CSO ORSP Pay Calculator","url":"/career-paths/#cso-orsp-salary-root"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-osssc-district-police', 'osssc-district-cadre-police-si', 'OSSSC District Cadre (RI / ARI / Amin / Forest Guard) & Police SI', 'ଜିଲ୍ଲା ରାଜସ୍ୱ, ବନବିଭାଗ ଓ ଓଡ଼ିଶା ପୋଲିସ୍ ସବ୍-ଇନ୍ସପେକ୍ଟର ପଦବୀ', 'civil-services', '', '', 'odisha', 'after-10th-12th', 'High-vacancy district-level Odisha recruitment covering Revenue, Forest, Panchayat (PEO), and Uniformed Police Sub-Inspector pathways.', 'ରାଜସ୍ୱ (RI/ARI/ଅମିନ), ବନବିଭାଗ (ଫରେଷ୍ଟ ଗାର୍ଡ/ଫରେଷ୍ଟର୍) ଏବଂ ଓଡ଼ିଶା ପୋଲିସ୍ SI ପାଇଁ ସର୍ବାଧିକ ପଦବୀ ବିଶିଷ୍ଟ ରାଜ୍ୟ ନିଯୁକ୍ତି ମାର୍ଗ।', '### District Cadre & Police SI Playbook
- Target 85%+ accuracy in Odia Grammar, Basic Computer, and Elementary Math — these three sections decide OSSSC merit.
- For Police SI and Forest Guard, pair morning running/walking stamina drills with CSOdisha PET/PST Standards Checker.
- Review previous OSSSC district cut-offs before locking district preferences.

### Selection Stages
- Stage 1 — Objective Written CBT/OMR (Math, Odia, English, GK, Computer — 0.25/0.33 negative marking).
- Stage 2 — Practical Skill Test (RI/ARI/Amin/PEO) OR Physical Standard & Efficiency Test (Running, Long Jump, Walking for Police SI & Forest).
- Stage 3 — District-Wise Merit Allocation & Document Verification.

### Career Growth & Promotion Ladder
- Years 0–6: ARI / Amin / Forest Guard / Police SI (ORSP L-4 to L-9).
- Years 6–12: Revenue Inspector (RI) / Revenue Supervisor / Inspector of Police (ORSP L-9 to L-10).
- Years 12–18: Additional Tahasildar (ORS) / Range Officer / DSP (OPS Group-A via Departmental Promotion).

### Required Certificates
- 10th, +2 / Graduation Certificates & Odia Proficiency Proof
- District Employment Exchange Registration (where applicable)
- Odisha Resident, Caste / SEBC / Home Guard / NCC Certificate
- Medical Fitness Certificate for Uniformed Services', '### ଜିଲ୍ଲା କ୍ୟାଡର୍ ଓ ପୋଲିସ୍ SI କୌଶଳ
- ଓଡ଼ିଆ ବ୍ୟାକରଣ, କମ୍ପ୍ୟୁଟର ଓ ମୌଳିକ ଗଣିତରେ ୮୫%+ ସଠିକତା ଲକ୍ଷ୍ୟ ରଖନ୍ତୁ।
- ପୋଲିସ୍ SI ଓ ଫରେଷ୍ଟ ଗାର୍ଡ ପାଇଁ ପ୍ରତିଦିନ ସକାଳେ ଦୌଡ଼/ଚାଲିବା ଅଭ୍ୟାସ ସହ CSO PET/PST ଚେକର୍ ବ୍ୟବହାର କରନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ଲିଖିତ ପରୀକ୍ଷା (ଗଣିତ, ଓଡ଼ିଆ, ଇଂରାଜୀ, GK, କମ୍ପ୍ୟୁଟର)।
- ପର୍ଯ୍ୟାୟ ୨ — କମ୍ପ୍ୟୁଟର ସ୍କିଲ୍ ଟେଷ୍ଟ (RI/ARI/PEO) କିମ୍ବା ଶାରୀରିକ ଦକ୍ଷତା ପରୀକ୍ଷା PET/PST (ପୋଲିସ୍ SI ଓ ଫରେଷ୍ଟ)।
- ପର୍ଯ୍ୟାୟ ୩ — ଜିଲ୍ଲାସ୍ତରୀୟ ମେଧା ତାଲିକା ଓ ପ୍ରମାଣପତ୍ର ଯାଞ୍ଚ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୬ ବର୍ଷ: ARI / ଅମିନ / ଫରେଷ୍ଟ ଗାର୍ଡ / ପୋଲିସ୍ SI (L-4 ରୁ L-9)।
- ୬–୧୨ ବର୍ଷ: RI / ରେଭିନ୍ୟୁ ସୁପରଭାଇଜର୍ / ପୋଲିସ୍ ଇନ୍ସପେକ୍ଟର (L-9/10)।
- ୧୨–୧୮ ବର୍ଷ: ଅତିରିକ୍ତ ତହସିଲଦାର (ORS) / ରେଞ୍ଜ ଅଫିସର୍ / DSP (OPS)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ୧୦ମ, +୨ / ସ୍ନାତକ ଓ ଓଡ଼ିଆ ଭାଷା ପ୍ରମାଣପତ୍ର
- ଜିଲ୍ଲା ନିଯୁକ୍ତି ବିନିମୟ ପଞ୍ଜୀକରଣ
- ଓଡ଼ିଶା ବାସିନ୍ଦା, ଜାତି/SEBC/NCC ପ୍ରମାଣପତ୍ର
- ମେଡିକାଲ୍ ଫିଟନେସ୍ ସାର୍ଟିଫିକେଟ୍', '+2 for ARI/Amin/PEO/Forest Guard; Graduation for RI & Odisha Police SI. PET/PST required for Police & Forest.', 'ORSP L-4 (₹19,900 Forest Guard/ARI) · L-9 (₹35,400 RI & Police SI)', 'OSSSC CRE (Prelims + Mains + Skill) · OPRB Police SI (CBT + PET)', '[{"label":"OSSSC Official Portal","url":"https://www.osssc.gov.in"},{"label":"Odisha Police Recruitment Board","url":"https://odishapolice.gov.in"}]', 'published', 0, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-psu-gate-engineer', 'optcl-ohpc-gridco-psu-gate', 'OPTCL / OHPC / GRIDCO / OPGC & Central PSU GATE Engineer', 'ଓଡ଼ିଶା ଶକ୍ତି ନିଗମ ଓ କେନ୍ଦ୍ରୀୟ PSU GATE ଇଞ୍ଜିନିୟର୍', 'engineering-it', '', '', 'all-india', 'diploma-btech', 'Management Trainee & Graduate Engineer Executive pathway into Odisha power utilities (OPTCL, OHPC, OPGC) and Maharatna PSUs (NALCO, NTPC, IOCL, MCL, RSP).', 'ଓଡ଼ିଶାର ଶକ୍ତି ନିଗମ (OPTCL, OHPC, GRIDCO, OPGC) ଏବଂ ମହାରତ୍ନ PSU (NALCO, NTPC, IOCL, MCL) ରେ GATE ମାଧ୍ୟମରେ କାର୍ଯ୍ୟନିର୍ବାହୀ ଇଞ୍ଜିନିୟର୍ ନିଯୁକ୍ତି।', '### GATE & Odisha Power PSU Plan
- Aim for 65+ normalized marks in GATE to stay competitive for NALCO (Angul/Damanjodi), NTPC (Talcher/Kaniha/Darlipali), OPTCL, and OHPC.
- Keep 28/28 marks target in Engineering Mathematics + General Aptitude.
- Prepare final-year B.Tech project fundamentals and power system / plant safety concepts for PSU interviews.

### Selection Stages
- Stage 1 — GATE Exam (100 Marks: 15M General Aptitude + 13M Engg Math + 72M Core Branch) or OPTCL CBT.
- Stage 2 — Branch-Wise Shortlisting (85% GATE Weightage in most PSUs) & Document Verification.
- Stage 3 — Group Discussion / Technical Interview (15% Weightage) + Pre-Employment Medical Exam.

### Career Growth & Promotion Ladder
- Years 0–4: Management Trainee (MT) → Assistant Manager / Engineer (E2).
- Years 4–10: Deputy Manager (E3) → Manager (E4) in Grid Operations / Plant Engineering.
- Years 10–15+: Senior Manager (E5) → DGM / General Manager (E6–E7).

### Required Certificates
- B.Tech / B.E. Degree & All-Semester CGPA-to-Percentage Conversion Formula
- Valid GATE Scorecard (Current Recruitment Year)
- Odia Proficiency Proof (Mandatory for OPTCL / OHPC / GRIDCO)
- Caste / OBC-NCL (Central Format) / SEBC / EWS / PwBD Certificate', '### GATE ଓ ଓଡ଼ିଶା PSU ପ୍ରସ୍ତୁତି
- NALCO, NTPC, OPTCL ଓ OHPC ପାଇଁ GATE ରେ ୬୫+ ମାର୍କ ଲକ୍ଷ୍ୟ ରଖନ୍ତୁ।
- ଇଞ୍ଜିନିୟରିଂ ଗଣିତ ଓ ଜେନେରାଲ୍ ଆପ୍ଟିଚ୍ୟୁଡ୍ ରୁ ସର୍ବାଧିକ ମାର୍କ ସ୍କୋର୍ କରନ୍ତୁ।
- ଇଣ୍ଟରଭ୍ୟୁ ପାଇଁ ନିଜ B.Tech ପ୍ରୋଜେକ୍ଟ ଓ ପାୱାର ସିଷ୍ଟମ୍ ମୌଳିକ ଧାରଣା ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — GATE ପରୀକ୍ଷା (୧୦୦ ମାର୍କ: ଆପ୍ଟିଚ୍ୟୁଡ୍ + ଗଣିତ + କୋର୍ ଇଞ୍ଜିନିୟରିଂ) କିମ୍ବା OPTCL CBT।
- ପର୍ଯ୍ୟାୟ ୨ — GATE ସ୍କୋର୍ ଆଧାରରେ ସର୍ଟଲିଷ୍ଟିଂ (୮୫% ୱେଟେଜ୍)।
- ପର୍ଯ୍ୟାୟ ୩ — ଗ୍ରୁପ୍ ଡିସକସନ୍, ଟେକ୍ନିକାଲ୍ ଇଣ୍ଟରଭ୍ୟୁ ଓ ମେଡିକାଲ୍ ଯାଞ୍ଚ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୪ ବର୍ଷ: ମ୍ୟାନେଜମେଣ୍ଟ ଟ୍ରେନି (MT) → ଆସିଷ୍ଟାଣ୍ଟ ମ୍ୟାନେଜର୍ (E2)।
- ୪–୧୦ ବର୍ଷ: ଡେପୁଟି ମ୍ୟାନେଜର୍ (E3) → ମ୍ୟାନେଜର୍ (E4)।
- ୧୦–୧୫+ ବର୍ଷ: ସିନିୟର ମ୍ୟାନେଜର୍ (E5) → DGM / GM (E6–E7)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- B.Tech ଡିଗ୍ରୀ ଓ CGPA ରୁ ପ୍ରତିଶତ ରୂପାନ୍ତର ପ୍ରମାଣପତ୍ର
- ବୈଧ GATE ସ୍କୋରକାର୍ଡ
- ଓଡ଼ିଆ ଭାଷା ପ୍ରମାଣପତ୍ର (OPTCL/OHPC ପାଇଁ ବାଧ୍ୟତାମୂଳକ)
- କେନ୍ଦ୍ରୀୟ OBC-NCL / SC / ST / EWS ପ୍ରମାଣପତ୍ର', 'B.Tech / B.E. (60% UR, 50% SC/ST) in Electrical, Mechanical, Civil, C&I, IT/CS + Valid GATE Score (or OPTCL CBT).', 'ORSP L-10–12 (OPTCL/OHPC) · IDA E2 ₹50,000–₹1,60,000 (~₹14–₹19 LPA CTC)', 'GATE (EE / ME / CE / EC / CS) → PSU Shortlisting → GD & Interview', '[{"label":"OPTCL Recruitment Portal","url":"https://www.optcl.co.in"},{"label":"OHPC Careers","url":"https://www.ohpcltd.com"},{"label":"NALCO Careers","url":"https://nalcoindia.com"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-opsc-ossc-aee-je', 'ossc-opsc-aee-je-civil-elec-mech', 'OSSC / OPSC AEE & JE (Civil / Electrical / Mechanical)', 'ରାଜ୍ୟ ସରକାରୀ ସହକାରୀ ନିର୍ବାହୀ ଓ କନିଷ୍ଠ ଯନ୍ତ୍ରୀ (ସିଭିଲ୍/ଇଲେକ୍ଟ୍ରିକାଲ୍/ମେକାନିକାଲ୍)', 'engineering-it', '', '', 'odisha', 'diploma-btech', 'Odisha Engineering Service (OPSC AEE Group-A) and Combined Technical Services (OSSC CTSRE Junior Engineer) in Works, Water Resources, Rural Development & H&UD.', 'ପୂର୍ତ୍ତ, ଜଳସମ୍ପଦ, ଗ୍ରାମ୍ୟ ଉନ୍ନୟନ ଓ ନଗର ଉନ୍ନୟନ ବିଭାଗରେ OPSC AEE (Group-A) ଏବଂ OSSC CTSRE ଜୁନିୟର ଇଞ୍ଜିନିୟର୍ (JE) ନିଯୁକ୍ତି।', '### State Engineering Cadre Blueprint
- For OSSC CTSRE JE, practice both Prelims Arithmetic/DI and Diploma-level core subjects (SOM, RCC, Surveying, Estimation, Fluid Mechanics / Power Systems / Thermodynamics).
- Keep SCTE&VT/University equivalency certificates ready if applying with B.Tech for JE posts where permitted by service rules.

### Selection Stages
- OSSC CTSRE JE: Prelims (150M Non-Tech Arithmetic/DI/Reasoning/Computer) → Mains (200M Branch Technical Paper) → Certificate Verification.
- OPSC AEE: Valid GATE Score Shortlisting (90% Weightage in recent Water Resources/Works rules) → Viva-Voce Interview (10%).
- Final Cadre Allocation across Works, Water Resources, Rural Development, Panchayati Raj & H&UD.

### Career Growth & Promotion Ladder
- Years 0–6: Junior Engineer (L-9) → Assistant Engineer (L-10) OR Direct AEE (L-12).
- Years 6–12: Deputy Executive Engineer / Executive Engineer (ORSP L-13/L-14).
- Years 12–18+: Superintending Engineer → Chief Engineer / Engineer-in-Chief (ORSP L-15/L-16).

### Required Certificates
- Diploma (SCTE&VT / AICTE) or B.Tech Degree & Marksheets
- Odia Pass Proof (HSC / ME Standard)
- Valid GATE Scorecard (for OPSC AEE)
- e-District Resident, Caste / SEBC / EWS / PwBD Certificate', '### ରାଜ୍ୟ ଇଞ୍ଜିନିୟରିଂ କ୍ୟାଡର୍ ରୋଡମ୍ୟାପ୍
- OSSC CTSRE JE ପାଇଁ ପ୍ରିଲିମ୍ସ ଗଣିତ/DI ସହ ଡିପ୍ଲୋମା କୋର୍ ବିଷୟ (SOM, RCC, ସର୍ଭେ, ଏଷ୍ଟିମେସନ୍) ଭଲ ଭାବେ ଅଭ୍ୟାସ କରନ୍ତୁ।
- OPSC AEE ପାଇଁ GATE ସ୍କୋର୍ ଉନ୍ନତ କରିବାକୁ ରିଭିଜନ୍ ଓ ମକ୍ ଟେଷ୍ଟ ଜାରି ରଖନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- OSSC CTSRE JE: ପ୍ରିଲିମ୍ସ (୧୫୦ ମାର୍କ) → ଟେକ୍ନିକାଲ୍ ମେନ୍ସ (୨୦୦ ମାର୍କ) → ସାର୍ଟିଫିକେଟ୍ ଯାଞ୍ଚ।
- OPSC AEE: GATE ସ୍କୋର୍ ସର୍ଟଲିଷ୍ଟିଂ (୯୦%) → ସାକ୍ଷାତକାର (୧୦%)।
- ପୂର୍ତ୍ତ, ଜଳସମ୍ପଦ ଓ ଗ୍ରାମ୍ୟ ଉନ୍ନୟନ ବିଭାଗରେ ନିଯୁକ୍ତି।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୬ ବର୍ଷ: JE (L-9) → AE (L-10) କିମ୍ବା ସିଧାସଳଖ AEE (L-12)।
- ୬–୧୨ ବର୍ଷ: ଡେପୁଟି ଏକ୍ସିକ୍ୟୁଟିଭ୍ ଇଞ୍ଜିନିୟର୍ / EE (L-13/14)।
- ୧୨–୧୮+ ବର୍ଷ: ସୁପରିଣ୍ଟେଣ୍ଡିଂ ଇଞ୍ଜିନିୟର୍ → ଚିଫ୍ ଇଞ୍ଜିନିୟର୍ (L-15/16)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ଡିପ୍ଲୋମା (SCTE&VT) କିମ୍ବା B.Tech ପ୍ରମାଣପତ୍ର
- ଓଡ଼ିଆ ଭାଷା ପାସ୍ ପ୍ରମାଣପତ୍ର
- ବୈଧ GATE ସ୍କୋରକାର୍ଡ (OPSC AEE ପାଇଁ)
- ବାସିନ୍ଦା ଓ ଜାତି/SEBC/EWS ପ୍ରମାଣପତ୍ର', 'Diploma in Civil/Elec/Mech for OSSC JE; B.Tech/B.E. + Valid GATE Score (or OPSC Written) for OPSC AEE. Odia mandatory.', 'ORSP L-9 (₹35,400 OSSC JE) · L-12 (₹56,100 OPSC AEE Group-A)', 'OSSC CTSRE (Prelims + Tech Mains) · OPSC AEE (GATE + Viva)', '[{"label":"OSSC CTSRE Portal","url":"https://www.ossc.gov.in"},{"label":"OPSC AEE Portal","url":"https://www.opsc.gov.in"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-odisha-it-semiconductor', 'odisha-it-semiconductor-gcc-startup', 'IT / Software Engineering & Odisha Semiconductor / GCC Track', 'ସଫ୍ଟୱେର୍ ଇଞ୍ଜିନିୟରିଂ, ଭୁବନେଶ୍ୱର GCC ଓ ସେମିକଣ୍ଡକ୍ଟର୍ କ୍ୟାରିୟର୍', 'engineering-it', '', '', 'all-india', 'graduate', 'Industry roadmap covering Bhubaneswar Infocity/Infovalley GCCs (IBM, Deloitte, TCS, Infosys, Mindtree), Odisha Semiconductor/VLSI Policy hubs, and National product tech.', 'ଭୁବନେଶ୍ୱର ଇନଫୋସିଟି/ଇନଫୋଭ୍ୟାଲି GCC (IBM, Deloitte, TCS, Infosys), ଓଡ଼ିଶା ସେମିକଣ୍ଡକ୍ଟର୍/VLSI ନୀତି ହବ୍ ଏବଂ ଜାତୀୟ ପ୍ରଡକ୍ଟ ଟେକ୍ କ୍ୟାରିୟର୍।', '### Odisha Tech & Semiconductor Acceleration
- Track Bhubaneswar GCC hiring drives (Infocity, Infovalley, O-Hub Startup Odisha) alongside Bengaluru/Hyderabad/Pune product roles.
- For ECE/EE graduates, pair NPTEL VLSI/Embedded Systems coursework with Verilog/SystemVerilog labs to tap Odisha’s growing semiconductor ecosystem.

### Selection Stages
- Stage 1 — Online Coding / Aptitude Test (DSA, SQL, OS/DBMS or Verilog/Digital Electronics for VLSI).
- Stage 2 — 2 Technical Rounds (Live Problem Solving, System/API Design, Deployed GitHub Projects).
- Stage 3 — Hiring Manager & Cultural Fit Round + Offer Negotiation.

### Career Growth & Promotion Ladder
- Years 0–3: Software / VLSI / Cloud Engineer (SDE-1 — ₹5–₹12 LPA).
- Years 3–7: Senior Engineer / Tech Lead (SDE-2 / SDE-3 — ₹14–₹32 LPA).
- Years 7–15+: Staff Engineer / Engineering Manager / Principal Architect or Startup Odisha Founder.

### Required Certificates
- Clean 1-Page ATS Resume + Active GitHub / Portfolio URL
- B.Tech / MCA / BCA / Diploma Transcripts
- Optional High-Signal Certs: AWS/GCP Associate, NPTEL VLSI/AI, or Startup Odisha Registration
- PAN, Aadhaar & UAN (for Experienced Lateral Moves)', '### ଓଡ଼ିଶା ଟେକ୍ ଓ ସେମିକଣ୍ଡକ୍ଟର୍ ମାର୍ଗ
- ଭୁବନେଶ୍ୱର ଇନଫୋସିଟି, ଇନଫୋଭ୍ୟାଲି ଓ O-Hub ଷ୍ଟାର୍ଟଅପ୍ ଓଡ଼ିଶା ନିଯୁକ୍ତି ଡ୍ରାଇଭ୍ ଉପରେ ନଜର ରଖନ୍ତୁ।
- ECE/EE ଛାତ୍ରଛାତ୍ରୀମାନେ NPTEL VLSI ଓ Verilog ଅଭ୍ୟାସ କରି ସେମିକଣ୍ଡକ୍ଟର୍ କ୍ଷେତ୍ରରେ ସୁଯୋଗ ନିଅନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ଅନଲାଇନ୍ କୋଡିଂ / ଆପ୍ଟିଚ୍ୟୁଡ୍ ଟେଷ୍ଟ (DSA, SQL କିମ୍ବା VLSI/Verilog)।
- ପର୍ଯ୍ୟାୟ ୨ — ୨ଟି ଟେକ୍ନିକାଲ୍ ରାଉଣ୍ଡ (ଲାଇଭ୍ କୋଡିଂ, ସିଷ୍ଟମ୍ ଡିଜାଇନ୍, GitHub ପ୍ରୋଜେକ୍ଟ)।
- ପର୍ଯ୍ୟାୟ ୩ — ହାୟାରିଂ ମ୍ୟାନେଜର୍ ରାଉଣ୍ଡ ଓ ଅଫର୍।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୩ ବର୍ଷ: ସଫ୍ଟୱେର୍ / VLSI / କ୍ଲାଉଡ୍ ଇଞ୍ଜିନିୟର୍ (SDE-1)।
- ୩–୭ ବର୍ଷ: ସିନିୟର ଇଞ୍ଜିନିୟର୍ / ଟେକ୍ ଲିଡ୍ (SDE-2/3)।
- ୭–୧୫+ ବର୍ଷ: ଷ୍ଟାଫ୍ ଇଞ୍ଜିନିୟର୍ / ଇଞ୍ଜିନିୟରିଂ ମ୍ୟାନେଜର୍ / ଷ୍ଟାର୍ଟଅପ୍ ପ୍ରତିଷ୍ଠାତା।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ୧-ପୃଷ୍ଠାର ATS ରିଜ୍ୟୁମ୍ + GitHub ପୋର୍ଟଫୋଲିଓ
- B.Tech / MCA / BCA / ଡିପ୍ଲୋମା ପ୍ରମାଣପତ୍ର
- AWS/GCP/NPTEL VLSI କିମ୍ବା AI ପ୍ରମାଣପତ୍ର
- PAN, ଆଧାର ଓ UAN (ଅଭିଜ୍ଞ ପ୍ରାର୍ଥୀଙ୍କ ପାଇଁ)', 'B.Tech/B.E. (CS/IT/ECE/EE), MCA, BCA/B.Sc. CS, or Diploma + Portfolio/Certifications. Strong DSA, Cloud, or VLSI skills.', '₹4.5–₹9 LPA (Fresher IT/GCC) · ₹10–₹24+ LPA (VLSI / Product / Senior)', 'TCS NQT / Infosys SP / GATE CS-EC / Campus & VLSI Assessments', '[{"label":"Startup Odisha (O-Hub)","url":"https://startupodisha.gov.in"},{"label":"OCAC Odisha IT Portal","url":"https://ocac.in"}]', 'published', 0, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-sbi-ibps-rrb', 'sbi-ibps-po-clerk-odisha-rrb', 'SBI / IBPS PO & Clerk · Odisha Gramya & Utkal Grameen Bank', 'ରାଷ୍ଟ୍ରାୟତ୍ତ ବ୍ୟାଙ୍କ PO/କ୍ଲର୍କ ଏବଂ ଓଡ଼ିଶା ଗ୍ରାମ୍ୟ ଓ ଉତ୍କଳ ଗ୍ରାମୀଣ ବ୍ୟାଙ୍କ', 'banking-finance', '', '', 'all-india', 'graduate', 'Annual predictable public-sector banking calendar with Odisha state-wise clerical & RRB vacancies backed by Local Odia Language Proficiency Test (LPT).', 'ସ୍ଥାନୀୟ ଓଡ଼ିଆ ଭାଷା ପରୀକ୍ଷା (LPT) ସହିତ SBI, IBPS PO/କ୍ଲର୍କ ଏବଂ ଓଡ଼ିଶା ଗ୍ରାମ୍ୟ ବ୍ୟାଙ୍କ / ଉତ୍କଳ ଗ୍ରାମୀଣ ବ୍ୟାଙ୍କରେ ପ୍ରତିବର୍ଷ ନିୟମିତ ବ୍ୟାଙ୍କିଂ ନିଯୁକ୍ତି।', '### 6-Month Banking Calendar Strategy
- Because IBPS RRB, IBPS Clerk/PO, and SBI JA/PO run sequentially from August to March every year, one unified preparation unlocks 6+ exams.
- Focus heavily on seating arrangements, puzzles, and arithmetic DI for Mains, plus RBI circulars and financial awareness from the last 6 months.

### Selection Stages
- Stage 1 — Prelims (100 Marks, 60 Mins): English, Quantitative Aptitude & Reasoning (Sectional timing in SBI/IBPS; NO English in RRB Prelims).
- Stage 2 — Mains (200 Marks + Descriptive Essay/Letter for PO): Reasoning & Computer, Data Analysis, General/Banking Awareness, English/Odia.
- Stage 3 — Interview (for PO/RRB Scale-I) & Local Odia LPT (exempt if Odia studied in Class 10/12).

### Career Growth & Promotion Ladder
- Years 0–4: Probationary Officer (JMGS-I) → Deputy Manager (MMGS-II) via JAIIB/CAIIB.
- Years 4–10: Branch Manager (MMGS-III) → Chief Manager (SMGS-IV).
- Years 10–15+: Assistant General Manager (AGM, Scale-V) → DGM / GM.

### Required Certificates
- Graduation Degree & Semester Marksheets (Percentage Calculation Proof)
- Class 10 / 12 Marksheet showing Odia as a Subject (for Odisha Circle / RRB LPT Exemption)
- Central Format OBC-NCL / SC / ST / EWS / PwBD Certificate
- CIBIL Credit History Clearance (Clean Repayment Record for SBI/IBPS Joining)', '### ୬-ମାସିଆ ବ୍ୟାଙ୍କିଂ ପ୍ରସ୍ତୁତି ରୋଡମ୍ୟାପ୍
- ଅଗଷ୍ଟରୁ ମାର୍ଚ୍ଚ ମଧ୍ୟରେ IBPS RRB, IBPS ଓ SBI ପରୀକ୍ଷା କ୍ରମାନ୍ୱୟରେ ହୁଏ — ଗୋଟିଏ ପ୍ରସ୍ତୁତିରେ ୬+ ପରୀକ୍ଷା ଦେଇହେବ।
- ପଜଲ୍, ଡାଟା ଇଣ୍ଟରପ୍ରିଟେସନ୍ ଏବଂ ଗତ ୬ ମାସର ବ୍ୟାଙ୍କିଂ ଓ RBI ସର୍କୁଲାର୍ ଉପରେ ଗୁରୁତ୍ୱ ଦିଅନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ପ୍ରିଲିମ୍ସ (୧୦୦ ମାର୍କ, ୬୦ ମିନିଟ୍): ଇଂରାଜୀ, ଗଣିତ ଓ ତର୍କଶକ୍ତି (RRB ପ୍ରିଲିମ୍ସରେ ଇଂରାଜୀ ନାହିଁ)।
- ପର୍ଯ୍ୟାୟ ୨ — ମେନ୍ସ (୨୦୦ ମାର୍କ): ରିଜନିଂ, ଡାଟା ଆନାଲିସିସ୍, ବ୍ୟାଙ୍କିଂ ସଚେତନତା ଓ ଭାଷା।
- ପର୍ଯ୍ୟାୟ ୩ — ସାକ୍ଷାତକାର (PO ପାଇଁ) ଏବଂ ଓଡ଼ିଆ ଭାଷା ପରୀକ୍ଷା (LPT)।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୪ ବର୍ଷ: PO (Scale-I) → ଡେପୁଟି ମ୍ୟାନେଜର୍ (Scale-II, JAIIB/CAIIB ସହ)।
- ୪–୧୦ ବର୍ଷ: ବ୍ରାଞ୍ଚ ମ୍ୟାନେଜର୍ (Scale-III) → ଚିଫ୍ ମ୍ୟାନେଜର୍ (Scale-IV)।
- ୧୦–୧୫+ ବର୍ଷ: AGM (Scale-V) → DGM / GM।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ସ୍ନାତକ ଡିଗ୍ରୀ ଓ ସମସ୍ତ ସେମିଷ୍ଟର୍ ମାର୍କସିଟ୍
- ଓଡ଼ିଆ ବିଷୟ ଥିବା ୧୦ମ/୧୨ଶ ମାର୍କସିଟ୍ (LPT ଛାଡ଼ ପାଇଁ)
- କେନ୍ଦ୍ରୀୟ OBC-NCL / SC / ST / EWS ପ୍ରମାଣପତ୍ର
- ପରିଷ୍କାର CIBIL କ୍ରେଡିଟ୍ ରିପୋର୍ଟ', 'Any Graduation Degree + Computer Literacy + Local Language Odia (10th/12th Marksheet or LPT for Odisha Circle/RRB).', 'PO ₹48,480 Basic (~₹82,000+ Gross + Lease) · Clerk ₹24,050 (~₹42,000 Gross)', 'SBI PO/JA · IBPS PO/Clerk · IBPS RRB Officer (OGB & UGB)', '[{"label":"IBPS Official Portal","url":"https://www.ibps.in"},{"label":"SBI Careers","url":"https://sbi.co.in/web/careers"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-rbi-nabard-sebi', 'rbi-grade-b-nabard-sebi-officer', 'RBI Grade B / NABARD Grade A / SEBI Regulatory Officer', 'ଭାରତୀୟ ରିଜର୍ଭ ବ୍ୟାଙ୍କ, ନାବାର୍ଡ ଓ ସେବି ନିୟାମକ ଅଧିକାରୀ', 'banking-finance', '', '', 'central', 'pg-medical', 'India’s premier financial policy and regulatory officer cadres overseeing monetary policy, rural development (NABARD), and capital markets (SEBI).', 'ମୁଦ୍ରାନୀତି (RBI), ଗ୍ରାମୀଣ ଓ କୃଷି ବିକାଶ (NABARD) ଏବଂ ପୁଞ୍ଜିବଜାର (SEBI) ରେ ଭାରତର ସର୍ବୋଚ୍ଚ ଆର୍ଥିକ ନିୟାମକ ଅଫିସର୍ କ୍ୟାରିୟର୍।', '### Regulatory Officer Roadmap
- Read RBI Annual Report, Union Budget, Economic Survey, and PIB Finance/Agriculture releases religiously.
- Practice keyboard typing of 400–600 word structured answers for Phase II ESI and Finance & Management.
- Agriculture & Rural Development (ARD) in NABARD Grade A gives OUAT and Odisha agri graduates a strong edge.

### Selection Stages
- Stage 1 — Phase I Objective Screening (GA, Quant, Reasoning, English; plus ESI & ARD in NABARD or Commerce/Costing in SEBI).
- Stage 2 — Phase II (Objective + Typed Descriptive Papers): Economic & Social Issues (ESI), Finance & Management (FM) / ARD, and English Descriptive.
- Stage 3 — Psychometric Assessment & High-Level Panel Interview (75 Marks).

### Career Growth & Promotion Ladder
- Years 0–5: Manager (Grade B) / Assistant Manager (Grade A).
- Years 5–10: Assistant General Manager (Grade C) → Deputy General Manager (Grade D).
- Years 10–15+: General Manager (Grade E) → Chief General Manager (CGM) / Executive Director.

### Required Certificates
- Graduation / Post-Graduation Degree & Percentage Equivalency Certificate
- Central OBC-NCL / SC / ST / EWS / PwBD Certificate
- Typing Speed Practice (40+ WPM for Phase II Descriptive Keyboard Exam)
- Experience Proof (if claiming age relaxation / specialist stream)', '### ନିୟାମକ ଅଫିସର୍ ପ୍ରସ୍ତୁତି
- RBI ବାର୍ଷିକ ରିପୋର୍ଟ, କେନ୍ଦ୍ର ବଜେଟ୍, ଅର୍ଥନୈତିକ ସର୍ବେକ୍ଷଣ ଓ PIB ନିୟମିତ ପଢ଼ନ୍ତୁ।
- ଫେଜ୍-୨ ପାଇଁ କିବୋର୍ଡରେ ୪୦୦–୬୦୦ ଶବ୍ଦର ଉତ୍ତର ଟାଇପିଂ ଅଭ୍ୟାସ କରନ୍ତୁ।
- NABARD ଗ୍ରେଡ୍-A ର ARD ବିଭାଗରେ ଓଡ଼ିଶାର କୃଷି ସ୍ନାତକଙ୍କ ପାଇଁ ବିଶେଷ ସୁବିଧା ରହିଛି।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ଫେଜ୍-୧ ଅବଜେକ୍ଟିଭ୍ ପରୀକ୍ଷା (GA, ଗଣିତ, ରିଜନିଂ, ଇଂରାଜୀ + ESI/ARD/କମର୍ସ)।
- ପର୍ଯ୍ୟାୟ ୨ — ଫେଜ୍-୨ (ଅବଜେକ୍ଟିଭ୍ + ଟାଇପିଂ ବର୍ଣ୍ଣନାତ୍ମକ): ESI, ଫାଇନାନ୍ସ ଓ ମ୍ୟାନେଜମେଣ୍ଟ ଏବଂ ଇଂରାଜୀ।
- ପର୍ଯ୍ୟାୟ ୩ — ସାଇକୋମେଟ୍ରିକ୍ ଟେଷ୍ଟ ଓ ପ୍ୟାନେଲ୍ ସାକ୍ଷାତକାର।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୫ ବର୍ଷ: ମ୍ୟାନେଜର୍ (ଗ୍ରେଡ୍ B) / ଆସିଷ୍ଟାଣ୍ଟ ମ୍ୟାନେଜର୍ (ଗ୍ରେଡ୍ A)।
- ୫–୧୦ ବର୍ଷ: AGM (ଗ୍ରେଡ୍ C) → DGM (ଗ୍ରେଡ୍ D)।
- ୧୦–୧୫+ ବର୍ଷ: GM (ଗ୍ରେଡ୍ E) → CGM / କାର୍ଯ୍ୟନିର୍ବାହୀ ନିର୍ଦ୍ଦେଶକ।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ସ୍ନାତକ / ସ୍ନାତକୋତ୍ତର ଡିଗ୍ରୀ ଓ ମାର୍କସିଟ୍
- କେନ୍ଦ୍ରୀୟ OBC-NCL / SC / ST / EWS ପ୍ରମାଣପତ୍ର
- ଫେଜ୍-୨ ପାଇଁ ୪୦+ WPM ଟାଇପିଂ ଅଭ୍ୟାସ
- ଅଭିଜ୍ଞତା ପ୍ରମାଣପତ୍ର (ଯଦି ପ୍ରଯୁଜ୍ୟ)', 'RBI Gr-B: Graduation (60% UR, 50% SC/ST/PwBD); NABARD Gr-A: Graduation/Agri/Finance; SEBI Gr-A: PG / CA / B.Tech / LLB.', '₹55,200 Basic (RBI Gr-B; ~₹1.25–₹1.45L/mo Gross) · ₹44,500 (NABARD/SEBI)', 'RBI Grade B (Phase I + Phase II + Interview) · NABARD & SEBI Gr-A', '[{"label":"RBI Opportunities","url":"https://opportunities.rbi.org.in"},{"label":"NABARD Careers","url":"https://www.nabard.org"},{"label":"SEBI Careers","url":"https://www.sebi.gov.in"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-oscb-dccb', 'oscb-dccb-assistant-manager-clerk', 'Odisha State Cooperative Bank (OSCB) & DCCB Officer / Assistant', 'ଓଡ଼ିଶା ରାଜ୍ୟ ସମବାୟ ବ୍ୟାଙ୍କ ଓ ଜିଲ୍ଲା ସମବାୟ ବ୍ୟାଙ୍କ ଅଧିକାରୀ', 'banking-finance', '', '', 'odisha', 'graduate', 'Home-state banking career posted strictly inside Odisha across OSCB Headquarters (Bhubaneswar) and 17 District Central Cooperative Banks (DCCBs).', 'ଓଡ଼ିଶା ଭିତରେ ସ୍ଥାୟୀ ପୋଷ୍ଟିଂ — ଭୁବନେଶ୍ୱର OSCB ମୁଖ୍ୟାଳୟ ଏବଂ ୧୭ଟି ଜିଲ୍ଲା କେନ୍ଦ୍ରୀୟ ସମବାୟ ବ୍ୟାଙ୍କ (DCCB) ରେ ବ୍ୟାଙ୍କିଂ କ୍ୟାରିୟର୍।', '### OSCB & DCCB Preparation Guide
- The exam is conducted on the IBPS pattern, so practicing IBPS Clerk & RRB PO mock tests directly prepares you for OSCB/DCCB.
- Add Odisha Cooperative Societies Act basics, PACS digitalization, and NABARD refinance schemes to your Mains GA notes.

### Selection Stages
- Stage 1 — Online Preliminary Exam (100 Marks, 60 Mins): English, Numerical Ability & Reasoning.
- Stage 2 — Online Main Exam (160 Marks, 120 Mins): General/Financial Awareness, English, Reasoning, Quantitative Aptitude & Computer.
- Stage 3 — Merit Selection & Document Verification by Registrar of Cooperative Societies (RCS) Odisha / DCCB.

### Career Growth & Promotion Ladder
- Years 0–5: Banking Assistant Gr-II → Assistant Manager Gr-II.
- Years 5–12: Branch Manager / Manager (Grade-I) across District DCCB Branches.
- Years 12–18+: Deputy General Manager / Chief Executive Officer (CEO) of DCCB.

### Required Certificates
- Graduation Certificate & Marksheets
- Odia Language Pass Certificate (Class 10 / ME)
- Computer Application Certificate (PGDCA / DCA)
- Odisha Resident & Caste / SEBC / PwBD Certificate', '### OSCB ଓ DCCB ପ୍ରସ୍ତୁତି ମାର୍ଗଦର୍ଶିକା
- IBPS ଢାଞ୍ଚାରେ ପରୀକ୍ଷା ହେଉଥିବାରୁ IBPS କ୍ଲର୍କ ଓ RRB ମକ୍ ଟେଷ୍ଟ ଅଭ୍ୟାସ କରନ୍ତୁ।
- ମେନ୍ସ ପାଇଁ ଓଡ଼ିଶା ସମବାୟ ସମିତି, PACS ଡିଜିଟାଲାଇଜେସନ୍ ଓ NABARD ଯୋଜନା ବିଷୟରେ ପଢ଼ନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ଅନଲାଇନ୍ ପ୍ରିଲିମ୍ସ (୧୦୦ ମାର୍କ): ଇଂରାଜୀ, ଗଣିତ ଓ ତର୍କଶକ୍ତି।
- ପର୍ଯ୍ୟାୟ ୨ — ଅନଲାଇନ୍ ମେନ୍ସ (୧୬୦ ମାର୍କ): ବ୍ୟାଙ୍କିଂ ସଚେତନତା, ଇଂରାଜୀ, ରିଜନିଂ, ଗଣିତ ଓ କମ୍ପ୍ୟୁଟର।
- ପର୍ଯ୍ୟାୟ ୩ — ମେଧା ତାଲିକା ଓ RCS ଓଡ଼ିଶା / DCCB ଦ୍ୱାରା ଡକ୍ୟୁମେଣ୍ଟ ଯାଞ୍ଚ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୫ ବର୍ଷ: ବ୍ୟାଙ୍କିଂ ଆସିଷ୍ଟାଣ୍ଟ → ଆସିଷ୍ଟାଣ୍ଟ ମ୍ୟାନେଜର୍।
- ୫–୧୨ ବର୍ଷ: ବ୍ରାଞ୍ଚ ମ୍ୟାନେଜର୍ / ମ୍ୟାନେଜର୍ (ଗ୍ରେଡ୍-୧)।
- ୧୨–୧୮+ ବର୍ଷ: ଡେପୁଟି ଜେନେରାଲ୍ ମ୍ୟାନେଜର୍ / DCCB CEO।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ସ୍ନାତକ ପ୍ରମାଣପତ୍ର ଓ ମାର୍କସିଟ୍
- ଓଡ଼ିଆ ଭାଷା ପାସ୍ ସାର୍ଟିଫିକେଟ୍
- PGDCA / DCA କମ୍ପ୍ୟୁଟର ସାର୍ଟିଫିକେଟ୍
- ଓଡ଼ିଶା ବାସିନ୍ଦା ଓ ଜାତି/SEBC ପ୍ରମାଣପତ୍ର', 'Graduation in any discipline + Odia pass at HSC/ME + Proficiency in Computer Applications. Age: 21–32 yrs.', 'Assistant Manager Gr-II ₹35,400 Basic · Banking Assistant Gr-II ₹21,700 Basic', 'OSCB / RCS Odisha IBPS-Conducted Prelims + Mains', '[{"label":"OSCB Official Portal","url":"https://odishascb.com"},{"label":"RCS Odisha Cooperative Dept","url":"https://rcsodisha.nic.in"}]', 'published', 0, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-opsc-medical-officer', 'opsc-medical-officer-omhs-dental', 'OPSC Medical Officer (OMHS Cadre) & Dental Surgeon', 'ଓଡ଼ିଶା ସରକାରୀ ମେଡିକାଲ୍ ଅଫିସର୍ ଓ ଦନ୍ତ ଚିକିତ୍ସକ କ୍ୟାଡର୍', 'healthcare', '', '', 'odisha', 'pg-medical', 'Permanent Group-A Odisha Medical & Health Services (OMHS) doctor cadre with KBK/V-1 to V-4 rural incentives and PG in-service quota benefits.', 'ସ୍ଥାୟୀ Group-A ଓଡ଼ିଶା ମେଡିକାଲ୍ ଓ ସ୍ୱାସ୍ଥ୍ୟ ସେବା (OMHS) ଡାକ୍ତର କ୍ୟାଡର୍ — ଗ୍ରାମାଞ୍ଚଳ ପ୍ରୋତ୍ସାହନ ଭତ୍ତା ଓ PG ଇନ୍-ସର୍ଭିସ୍ କୋଟା ସୁବିଧା ସହିତ।', '### OMHS Medical Officer Strategy
- High-yield subjects for OPSC MO: PSM/Community Medicine (National Health Programmes & Odisha schemes), Medicine, Surgery, OBG, Pediatrics, and Pharmacology.
- Keep your OCMR renewal active before the application closing date — expired registration is a common rejection cause.

### Selection Stages
- Stage 1 — OPSC Single-Paper Written MCQ Exam (200 Marks, 3 Hours: Pre-Clinical, Para-Clinical & Clinical MBBS/BDS Subjects).
- Stage 2 — Merit List with Contractual Service Weightage (1%–5% per year for NHM/State Govt doctors, as notified).
- Stage 3 — Document Verification at OPSC Cuttack & Counseling for PHC/CHC/DHH Posting.

### Career Growth & Promotion Ladder
- Years 0–5: Assistant Surgeon / Medical Officer (Group-A Junior Branch, ORSP L-12).
- Years 5–11: Senior Medical Officer / Specialist (DACP Time-Bound Scale L-13/L-14).
- Years 11–18+: Additional DMO / Chief District Medical & Public Health Officer (CDM&PHO, L-15/L-16).

### Required Certificates
- MBBS / BDS Degree + Compulsory Rotating Internship Completion Certificate
- Valid Permanent Registration with Odisha Council of Medical Registration (OCMR) / OSDC
- HSC Certificate & Odia Pass Proof
- NHM / Contractual Experience Certificate (if claiming weightage)', '### OMHS ମେଡିକାଲ୍ ଅଫିସର୍ କୌଶଳ
- PSM, ମେଡିସିନ୍, ସର୍ଜରୀ, OBG, ଶିଶୁରୋଗ ଓ ଫାର୍ମାକୋଲୋଜି ଉପରେ ବିଶେଷ ଗୁରୁତ୍ୱ ଦିଅନ୍ତୁ।
- ଆବେଦନର ଶେଷ ତାରିଖ ପୂର୍ବରୁ OCMR ପଞ୍ଜୀକରଣ ବୈଧ ଥିବା ନିଶ୍ଚିତ କରନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — OPSC ଲିଖିତ MCQ ପରୀକ୍ଷା (୨୦୦ ମାର୍କ, ୩ ଘଣ୍ଟା: MBBS/BDS ବିଷୟ)।
- ପର୍ଯ୍ୟାୟ ୨ — ମେଧା ତାଲିକା (ଚୁକ୍ତିଭିତ୍ତିକ ଡାକ୍ତରଙ୍କ ଅଭିଜ୍ଞତା ୱେଟେଜ୍ ସହିତ)।
- ପର୍ଯ୍ୟାୟ ୩ — Cuttack OPSC ରେ ଡକ୍ୟୁମେଣ୍ଟ ଯାଞ୍ଚ ଓ PHC/CHC/DHH ପୋଷ୍ଟିଂ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୫ ବର୍ଷ: ଆସିଷ୍ଟାଣ୍ଟ ସର୍ଜନ୍ / ମେଡିକାଲ୍ ଅଫିସର୍ (L-12)।
- ୫–୧୧ ବର୍ଷ: ସିନିୟର MO / ସ୍ପେଶାଲିଷ୍ଟ (DACP L-13/14)।
- ୧୧–୧୮+ ବର୍ଷ: ADMO / CDM&PHO (L-15/16)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- MBBS / BDS ଡିଗ୍ରୀ ଓ ଇଣ୍ଟର୍ନସିପ୍ ସମାପ୍ତି ପ୍ରମାଣପତ୍ର
- ଓଡ଼ିଶା ମେଡିକାଲ୍/ଡେଣ୍ଟାଲ୍ କାଉନସିଲ୍ ସ୍ଥାୟୀ ପଞ୍ଜୀକରଣ
- ଦଶମ ଓ ଓଡ଼ିଆ ପାସ୍ ପ୍ରମାଣପତ୍ର
- NHM/ଚୁକ୍ତିଭିତ୍ତିକ ଅଭିଜ୍ଞତା ପ୍ରମାଣପତ୍ର (ଯଦି ଥାଏ)', 'MBBS (OMHS MO) or BDS (Dental Surgeon) + Permanent Odisha Medical / Dental Council Registration + Odia proficiency.', 'ORSP L-12 (₹56,100 Basic + DA + HRA + KBK/Rural Place-Based Incentive)', 'OPSC Medical Officer Single-Paper Written MCQ (200M)', '[{"label":"OPSC Medical Recruitment","url":"https://www.opsc.gov.in"},{"label":"Health & Family Welfare Odisha","url":"https://health.odisha.gov.in"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-osssc-nursing-paramed', 'osssc-nursing-pharmacist-paramedical', 'OSSSC Nursing Officer, Pharmacist, Radiographer & Lab Tech', 'ଜିଲ୍ଲା ସ୍ୱାସ୍ଥ୍ୟ କ୍ୟାଡର୍ — ନର୍ସିଂ ଅଫିସର୍, ଫାର୍ମାସିଷ୍ଟ ଓ ଲ୍ୟାବ୍ ଟେକ୍ନିସିଆନ୍', 'healthcare', '', '', 'odisha', 'diploma-btech', 'Large-scale district cadre healthcare recruitment across 30 Odisha DHHs, Medical Colleges (SCB/MKCG/VIMSAR), CHCs, and PHCs.', 'ଓଡ଼ିଶାର ୩୦ ଜିଲ୍ଲା ମୁଖ୍ୟ ଚିକିତ୍ସାଳୟ (DHH), ମେଡିକାଲ୍ କଲେଜ (SCB/MKCG/VIMSAR), CHC ଓ PHC ରେ ନର୍ସିଂ ଓ ପାରାମେଡିକାଲ୍ ନିଯୁକ୍ତି।', '### OSSSC Healthcare Cadre Playbook
- Since 85 of 100 marks come directly from your professional curriculum and hospital practicals, revise standard GNM/D.Pharm/DMLT textbooks thoroughly.
- Pair state OSSSC prep with AIIMS NORCET / ESIC / Railway Nursing & Pharmacist openings for nationwide opportunities.

### Selection Stages
- Stage 1 — Written MCQ Exam (100 Marks, 2 Hours): 60M Core Professional Syllabus + 25M Practical Skill Scenarios + 10M Arithmetic + 5M English (0.25 negative).
- Stage 2 — Addition of Contractual Experience Marks (for eligible Odisha Govt / NHM staff).
- Stage 3 — District / Medical College Preference Allocation & Certificate Verification.

### Career Growth & Promotion Ladder
- Years 0–6: Nursing Officer / Pharmacist / LT (ORSP L-7 to L-8).
- Years 6–12: Senior Nursing Officer / Chief Pharmacist / Senior Technical Assistant (ORSP L-9 to L-10).
- Years 12–18+: Assistant Nursing Superintendent / Matron / District Technical Supervisor (ORSP L-11).

### Required Certificates
- 10th, +2 Science & GNM / B.Sc. Nursing / D.Pharm / DMLT / DMRT Marksheets
- Valid Odisha Nursing (ONMRC) / Pharmacy (OSPC) / Allied Medical Council Registration
- Odia Pass Certificate & Odisha Resident / Caste / SEBC Certificate
- Contractual Experience Certificate (countersigned by CDM&PHO / Dean)', '### OSSSC ସ୍ୱାସ୍ଥ୍ୟ କ୍ୟାଡର୍ ପ୍ରସ୍ତୁତି
- ୧୦୦ ରୁ ୮୫ ମାର୍କ ନିଜ ବିଷୟ ଓ ହସ୍ପିଟାଲ୍ ପ୍ରାକ୍ଟିକାଲ୍ ରୁ ଆସୁଥିବାରୁ GNM/D.Pharm/DMLT ପାଠ୍ୟପୁସ୍ତକ ଭଲ ଭାବେ ରିଭିଜନ୍ କରନ୍ତୁ।
- ଏହା ସହ AIIMS NORCET ଓ ରେଳବାଇ ନର୍ସିଂ/ଫାର୍ମାସିଷ୍ଟ ପରୀକ୍ଷା ପାଇଁ ମଧ୍ୟ ପ୍ରସ୍ତୁତ ହୁଅନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ଲିଖିତ MCQ ପରୀକ୍ଷା (୧୦୦ ମାର୍କ): ୬୦ କୋର୍ ବିଷୟ + ୨୫ ପ୍ରାକ୍ଟିକାଲ୍ + ୧୦ ଗଣିତ + ୫ ଇଂରାଜୀ।
- ପର୍ଯ୍ୟାୟ ୨ — ଚୁକ୍ତିଭିତ୍ତିକ ଅଭିଜ୍ଞତା ମାର୍କ ଯୋଗ।
- ପର୍ଯ୍ୟାୟ ୩ — ଜିଲ୍ଲା / ମେଡିକାଲ୍ କଲେଜ୍ ଆବଣ୍ଟନ ଓ ଡକ୍ୟୁମେଣ୍ଟ ଯାଞ୍ଚ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୬ ବର୍ଷ: ନର୍ସିଂ ଅଫିସର୍ / ଫାର୍ମାସିଷ୍ଟ / LT (L-7/L-8)।
- ୬–୧୨ ବର୍ଷ: ସିନିୟର ନର୍ସିଂ ଅଫିସର୍ / ଚିଫ୍ ଫାର୍ମାସିଷ୍ଟ (L-9/10)।
- ୧୨–୧୮+ ବର୍ଷ: ଆସିଷ୍ଟାଣ୍ଟ ନର୍ସିଂ ସୁପରିଣ୍ଟେଣ୍ଡେଣ୍ଟ / ମ୍ୟାଟ୍ରନ୍ (L-11)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ୧୦ମ, +୨ ବିଜ୍ଞାନ ଓ GNM/B.Sc./D.Pharm/DMLT ପ୍ରମାଣପତ୍ର
- ବୈଧ ଓଡ଼ିଶା ନର୍ସିଂ/ଫାର୍ମାସୀ/ପାରାମେଡିକାଲ୍ କାଉନସିଲ୍ ପଞ୍ଜୀକରଣ
- ଓଡ଼ିଆ ପାସ୍ ଓ ବାସିନ୍ଦା/ଜାତି ପ୍ରମାଣପତ୍ର
- CDM&PHO ଙ୍କ ଦ୍ୱାରା ପ୍ରମାଣିତ ଅଭିଜ୍ଞତା ସାର୍ଟିଫିକେଟ୍', '+2 Science + GNM / B.Sc. Nursing (ONMRC), D.Pharm / B.Pharm (OSPC), DMLT / DMRT + Odisha Paramedical Council Registration.', 'ORSP L-8 (₹29,200 Nursing Officer) · L-7 (₹25,500 Pharmacist/LT/Radiographer)', 'OSSSC Nursing / Pharmacist / LT / Radiographer MCQ (100M)', '[{"label":"OSSSC Official Portal","url":"https://www.osssc.gov.in"},{"label":"ONMRC Odisha Nursing Council","url":"https://onmrc.odisha.gov.in"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-ayush-nhm-cho', 'opsc-ayush-mo-nhm-odisha-cho', 'OPSC Ayurvedic / Homoeopathic MO (AYUSH) & NHM Odisha CHO', 'ଓଡ଼ିଶା ଆୟୁର୍ବେଦିକ ଓ ହୋମିଓପାଥିକ ଡାକ୍ତର ଏବଂ କମ୍ୟୁନିଟି ହେଲ୍ଥ ଅଫିସର୍', 'healthcare', '', '', 'odisha', 'pg-medical', 'Permanent OPSC Group-B AYUSH Medical Officer cadre and NHM Odisha Community Health Officer (CHO) leadership roles at Ayushman Arogya Mandirs.', 'ସ୍ଥାୟୀ OPSC Group-B ଆୟୁଷ ମେଡିକାଲ୍ ଅଫିସର୍ ଏବଂ ଆୟୁଷ୍ମାନ ଆରୋଗ୍ୟ ମନ୍ଦିରରେ NHM ଓଡ଼ିଶା କମ୍ୟୁନିଟି ହେଲ୍ଥ ଅଫିସର୍ (CHO) କ୍ୟାରିୟର୍।', '### AYUSH & Community Health Track
- For OPSC AMO/HMO, focus on Charaka/Sushruta Samhita & Kayachikitsa (BAMS) or Organon, Repertory & Materia Medica (BHMS) plus National Health Mission protocols.
- For NHM CHO, track nhmodisha.gov.in notifications quarterly for district-wise vacancies.

### Selection Stages
- OPSC AYUSH MO: Paper I (100M Basic & Pre-Clinical) + Paper II (100M Clinical BAMS/BHMS) → Document Verification.
- NHM Odisha CHO: Online Application → Career Merit / Screening Test → CPCH Bridge Verification (if needed) → District HWCs Posting.
- Odisha AYUSH Society also recruits RBSK Mobile Health Team AYUSH Doctors across blocks.

### Career Growth & Promotion Ladder
- Years 0–6: AYUSH Medical Officer (L-10) / CHO at Sub-Centre HWC.
- Years 6–12: Senior AYUSH MO / District AYUSH Medical Officer (DAMO, L-11/L-12).
- Years 12–18+: Joint Director / Director of AYUSH Odisha (ORSP L-13/L-14).

### Required Certificates
- BAMS / BHMS Degree + Internship Proof + Odisha State Board of Ayurvedic/Homoeopathic Medicine Regn
- B.Sc. Nursing + Integrated CPCH Certificate (for NHM CHO)
- HSC Certificate (Odia Proof) & Resident / Caste / SEBC Certificate', '### ଆୟୁଷ ଓ CHO ପ୍ରସ୍ତୁତି
- OPSC AMO/HMO ପାଇଁ ଚରକ/ସୁଶ୍ରୁତ ସଂହିତା (BAMS) କିମ୍ବା ଅର୍ଗାନନ୍ ଓ ମ୍ୟାଟେରିଆ ମେଡିକା (BHMS) ଉପରେ ଗୁରୁତ୍ୱ ଦିଅନ୍ତୁ।
- NHM CHO ନିଯୁକ୍ତି ପାଇଁ nhmodisha.gov.in ନିୟମିତ ଯାଞ୍ଚ କରନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- OPSC ଆୟୁଷ MO: ପେପର୍-୧ (୧୦୦) + ପେପର୍-୨ (୧୦୦) ଲିଖିତ ପରୀକ୍ଷା → ଡକ୍ୟୁମେଣ୍ଟ ଯାଞ୍ଚ।
- NHM ଓଡ଼ିଶା CHO: ଅନଲାଇନ୍ ଆବେଦନ → ମେଧା / ସ୍କ୍ରିନିଂ → ଆୟୁଷ୍ମାନ ଆରୋଗ୍ୟ ମନ୍ଦିର ପୋଷ୍ଟିଂ।
- RBSK ମୋବାଇଲ୍ ହେଲ୍ଥ ଟିମ୍ ରେ ମଧ୍ୟ ଆୟୁଷ ଡାକ୍ତର ନିଯୁକ୍ତି।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୬ ବର୍ଷ: ଆୟୁଷ MO (L-10) / CHO।
- ୬–୧୨ ବର୍ଷ: ସିନିୟର ଆୟୁଷ MO / ଜିଲ୍ଲା ଆୟୁଷ MO (L-11/12)।
- ୧୨–୧୮+ ବର୍ଷ: ଯୁଗ୍ମ ନିର୍ଦ୍ଦେଶକ / ଆୟୁଷ ନିର୍ଦ୍ଦେଶକ (L-13/14)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- BAMS/BHMS ଡିଗ୍ରୀ, ଇଣ୍ଟର୍ନସିପ୍ ଓ ଓଡ଼ିଶା ଆୟୁଷ ବୋର୍ଡ ପଞ୍ଜୀକରଣ
- B.Sc. ନର୍ସିଂ + CPCH ପ୍ରମାଣପତ୍ର (CHO ପାଇଁ)
- ଦଶମ (ଓଡ଼ିଆ ପ୍ରମାଣ) ଓ ବାସିନ୍ଦା/ଜାତି ପ୍ରମାଣପତ୍ର', 'BAMS / BHMS + State AYUSH Registration for OPSC MO; B.Sc. Nursing (with Integrated CPCH) / GNM + Bridge Course for NHM CHO.', 'ORSP L-10 (₹44,900 OPSC AYUSH MO) · ₹25,000 + ₹15,000 PBI (NHM CHO)', 'OPSC AMO/HMO Written (2 Papers × 100M) · NHM CHO Merit/CBT', '[{"label":"NHM Odisha Portal","url":"https://nhmodisha.gov.in"},{"label":"Directorate of AYUSH Odisha","url":"https://ayushodisha.nic.in"}]', 'published', 0, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-opsc-aao-aho', 'opsc-aao-aho-agriculture-horticulture', 'OPSC Assistant Agriculture Officer (AAO) & Horticulture (AHO)', 'ଓଡ଼ିଶା ସହକାରୀ କୃଷି ଓ ଉଦ୍ୟାନକୃଷି ଅଧିକାରୀ', 'agriculture', '', '', 'odisha', 'graduate', 'Premier Class-II Group-B officer pathway under Odisha Dept. of Agriculture & Farmers’ Empowerment (DA&FE) leading block-level crop and horticulture programmes.', 'ଓଡ଼ିଶା କୃଷି ଓ କୃଷକ ସଶକ୍ତିକରଣ ବିଭାଗ (DA&FE) ଅଧୀନରେ ବ୍ଲକ୍-ସ୍ତରୀୟ କୃଷି ଓ ଉଦ୍ୟାନକୃଷି କାର୍ଯ୍ୟକ୍ରମର ନେତୃତ୍ୱ ନେଉଥିବା Group-B ଅଫିସର୍ କ୍ୟାରିୟର୍।', '### AAO & AHO Exam Roadmap
- Master Agronomy, Soil Science, Crop Physiology, Plant Protection, and Odisha’s 10 Agro-Climatic Zones.
- For the 25-mark OPSC interview, stay fluent on Odisha Millets Mission (Shree Anna Abhiyan), CM-KISAN, JACKFRUIT/Horticulture missions, and Soil Health Card implementation.

### Selection Stages
- Stage 1 — Written MCQ Exam (200 Marks, 0.25 negative): Paper I (Agronomy, Soil Science, Plant Breeding, Seed Tech) + Paper II (Horticulture, Pathology, Entomology, Extension & Agri-Economics).
- Stage 2 — Viva-Voce Interview (25 Marks) at OPSC, Cuttack.
- Stage 3 — Verification & Block/District Placement under DA&FE, Govt. of Odisha.

### Career Growth & Promotion Ladder
- Years 0–6: Assistant Agriculture / Horticulture Officer (AAO/AHO, ORSP L-10).
- Years 6–12: Block Agriculture Officer (BAO) / Sub-Divisional Agriculture Officer (ORSP L-11/L-12).
- Years 12–18+: District Agriculture Officer / Chief District Agriculture Officer (CDAO, L-13/L-14).

### Required Certificates
- B.Sc. (Hons.) Agriculture / Horticulture Degree & OGPA-to-Percentage Certificate
- HSC / 10th Odia Language Proof
- e-District Resident, Caste / SEBC / EWS / PwBD Certificate', '### AAO ଓ AHO ପ୍ରସ୍ତୁତି ମାର୍ଗ
- ଏଗ୍ରୋନୋମି, ମୃତ୍ତିକା ବିଜ୍ଞାନ, ଫସଲ ସୁରକ୍ଷା ଏବଂ ଓଡ଼ିଶାର ୧୦ଟି କୃଷି-ଜଳବାୟୁ ଅଞ୍ଚଳ ଭଲ ଭାବେ ପଢ଼ନ୍ତୁ।
- ଇଣ୍ଟରଭ୍ୟୁ ପାଇଁ ଶ୍ରୀ ଅନ୍ନ ଅଭିଯାନ, CM-KISAN ଓ ଉଦ୍ୟାନକୃଷି ମିଶନ୍ ବିଷୟରେ ଜାଣିରଖନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ପର୍ଯ୍ୟାୟ ୧ — ଲିଖିତ MCQ ପରୀକ୍ଷା (୨୦୦ ମାର୍କ, ୦.୨୫ ନେଗେଟିଭ୍): ପେପର୍-୧ ଓ ପେପର୍-୨ (କୃଷି/ଉଦ୍ୟାନକୃଷି ବିଷୟ)।
- ପର୍ଯ୍ୟାୟ ୨ — ସାକ୍ଷାତକାର (୨୫ ମାର୍କ, Cuttack OPSC)।
- ପର୍ଯ୍ୟାୟ ୩ — ଡକ୍ୟୁମେଣ୍ଟ ଯାଞ୍ଚ ଓ ବ୍ଲକ୍/ଜିଲ୍ଲା ନିଯୁକ୍ତି।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୬ ବର୍ଷ: AAO / AHO (ORSP L-10)।
- ୬–୧୨ ବର୍ଷ: ବ୍ଲକ୍ ଏଗ୍ରିକଲଚର୍ ଅଫିସର୍ / SDAO (L-11/12)।
- ୧୨–୧୮+ ବର୍ଷ: ଜିଲ୍ଲା କୃଷି ଅଧିକାରୀ / CDAO (L-13/14)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- B.Sc. କୃଷି / ଉଦ୍ୟାନକୃଷି ଡିଗ୍ରୀ ଓ OGPA ପ୍ରମାଣପତ୍ର
- ଦଶମ ଓଡ଼ିଆ ଭାଷା ପ୍ରମାଣପତ୍ର
- ବାସିନ୍ଦା ଓ ଜାତି/SEBC/EWS ପ୍ରମାଣପତ୍ର', 'B.Sc. (Hons.) Agriculture for AAO; B.Sc. (Hons.) Horticulture / Agriculture for AHO (ICAR/OUAT recognized) + Odia proficiency.', 'ORSP Level-10 (₹44,900 Basic; ~₹71,000+ Gross with DA & HRA)', 'OPSC AAO/AHO Written (2 Papers × 100M) → Viva-Voce (25M)', '[{"label":"OPSC AAO/AHO Portal","url":"https://www.opsc.gov.in"},{"label":"DA&FE Odisha Portal","url":"https://agri.odisha.gov.in"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-vas-livestock-inspector', 'opsc-vas-osssc-livestock-inspector', 'OPSC Veterinary Assistant Surgeon (VAS) & OSSSC Livestock Inspector', 'ପ୍ରାଣୀସମ୍ପଦ ବିଭାଗ — ଭେଟେରିନାରୀ ସର୍ଜନ୍ ଓ ପଶୁଧନ ନିରୀକ୍ଷକ', 'agriculture', '', '', 'odisha', 'pg-medical', 'Dual-tier Odisha Fisheries & Animal Resources Development (F&ARD) career ladder — Class-I/II VAS for B.V.Sc. graduates and OSSSC LI for +2 Science/Vocational youth.', 'ଓଡ଼ିଶା ମତ୍ସ୍ୟ ଓ ପ୍ରାଣୀସମ୍ପଦ ବିକାଶ (F&ARD) ବିଭାଗର ଦ୍ୱିସ୍ତରୀୟ କ୍ୟାରିୟର୍ — B.V.Sc. ପାଇଁ OPSC VAS ଏବଂ +୨ ବିଜ୍ଞାନ/ଧନ୍ଦାମୂଳକ ପାଇଁ OSSSC ପଶୁଧନ ନିରୀକ୍ଷକ।', '### F&ARD Veterinary & Livestock Track
- OPSC VAS aspirants should focus on clinical cases, zoonotic diseases, dairy genetics, and Mukhyamantri Kamadhenu Yojana.
- OSSSC LI aspirants should pair standard OSSSC Odia/Math/GK preparation with Class 10–12 Biology & Animal Husbandry fundamentals.

### Selection Stages
- OPSC VAS: Written MCQ (2 Papers covering Veterinary Medicine, Surgery, Gynaecology, Animal Nutrition & Breeding) → Viva-Voce.
- OSSSC LI: Objective CBT (English, Odia, Arithmetic, GK & Animal Husbandry/Science) → Physical Standard & Cycling Test → 2-Year Training (for non-vocational) → District Posting.

### Career Growth & Promotion Ladder
- Years 0–6: VAS at Veterinary Dispensary / LI at Livestock Aid Centre (LAC).
- Years 6–12: Block Veterinary Officer (BVO) / Sub-Divisional VO (for VAS) · Senior LI / Veterinary Technician (for LI).
- Years 12–18+: Chief District Veterinary Officer (CDVO, ORSP L-14/L-15).

### Required Certificates
- B.V.Sc. & A.H. Degree + Valid OVC Registration (for OPSC VAS)
- +2 Vocational (Dairying/Poultry) or +2 Science Certificate (for OSSSC LI)
- HSC Odia Pass Proof & e-District Resident / Caste / SEBC Certificate', '### ପଶୁଚିକିତ୍ସା ଓ ପଶୁଧନ ନିରୀକ୍ଷକ ପ୍ରସ୍ତୁତି
- OPSC VAS ପ୍ରାର୍ଥୀମାନେ କ୍ଲିନିକାଲ୍ କେସ୍, ପଶୁ ରୋଗ ଓ ମୁଖ୍ୟମନ୍ତ୍ରୀ କାମଧେନୁ ଯୋଜନା ବିଷୟରେ ଅଧ୍ୟୟନ କରନ୍ତୁ।
- OSSSC LI ପ୍ରାର୍ଥୀମାନେ ଓଡ଼ିଆ/ଗଣିତ/GK ସହ ଜୀବବିଜ୍ଞାନ ଓ ପଶୁପାଳନ ମୌଳିକ ଜ୍ଞାନ ଅଭ୍ୟାସ କରନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- OPSC VAS: ୨ଟି ଲିଖିତ MCQ ପେପର୍ (ପଶୁ ଚିକିତ୍ସା, ସର୍ଜରୀ, ପ୍ରଜନନ ଓ ପୋଷଣ) → ସାକ୍ଷାତକାର।
- OSSSC LI: ଲିଖିତ CBT (ଇଂରାଜୀ, ଓଡ଼ିଆ, ଗଣିତ, GK ଓ ବିଜ୍ଞାନ) → ଶାରୀରିକ ଓ ସାଇକେଲ୍ ପରୀକ୍ଷା → ଜିଲ୍ଲା ପୋଷ୍ଟିଂ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୬ ବର୍ଷ: VAS (ପଶୁ ଚିକିତ୍ସାଳୟ) / LI (ପଶୁଧନ ସହାୟତା କେନ୍ଦ୍ର)।
- ୬–୧୨ ବର୍ଷ: ବ୍ଲକ୍ ଭେଟେରିନାରୀ ଅଫିସର୍ (BVO) / ସିନିୟର LI।
- ୧୨–୧୮+ ବର୍ଷ: ଜିଲ୍ଲା ମୁଖ୍ୟ ପଶୁଚିକିତ୍ସା ଅଧିକାରୀ (CDVO, L-14/15)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- B.V.Sc. & A.H. ଡିଗ୍ରୀ ଓ ବୈଧ OVC ପଞ୍ଜୀକରଣ (VAS ପାଇଁ)
- +୨ ଧନ୍ଦାମୂଳକ କିମ୍ବା +୨ ବିଜ୍ଞାନ ପ୍ରମାଣପତ୍ର (LI ପାଇଁ)
- ଦଶମ ଓଡ଼ିଆ ଓ ବାସିନ୍ଦା/ଜାତି ପ୍ରମାଣପତ୍ର', 'VAS: B.V.Sc. & A.H. + Odisha Veterinary Council (OVC) Regn. LI: +2 Vocational (Animal Husbandry/Dairy) or +2 Science + Cycling/Physical test.', 'ORSP L-12 (₹56,100 OPSC VAS) · L-5 (₹21,700 OSSSC Livestock Inspector)', 'OPSC VAS (2 Papers + Interview) · OSSSC LI (CBT + Physical)', '[{"label":"F&ARD Odisha Department","url":"https://fard.odisha.gov.in"},{"label":"OPSC Portal","url":"https://www.opsc.gov.in"},{"label":"OSSSC Portal","url":"https://www.osssc.gov.in"}]', 'published', 0, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-ouat-icar-agribusiness', 'ouat-icar-jrf-agribusiness-fpo', 'OUAT / ICAR JRF-SRF, Agriculture Extension & Agri-Business Track', 'କୃଷି ଗବେଷଣା, ସମ୍ପ୍ରସାରଣ, ଏଗ୍ରି-ବିଜନେସ୍ ଓ FPO ପରିଚାଳନା', 'agriculture', '', '', 'all-india', 'pg-medical', 'Academic, research, and high-growth private/cooperative agribusiness career path via OUAT Bhubaneswar, ICAR-IARI/NRRI Cuttack, IBPS AFO, and FPO/Agri-Tech leadership.', 'OUAT ଭୁବନେଶ୍ୱର, ICAR-NRRI କଟକ, IBPS AFO ଏବଂ FPO / ଏଗ୍ରି-ଟେକ୍ ନେତୃତ୍ୱ ମାଧ୍ୟମରେ ଗବେଷଣା ଓ ଏଗ୍ରି-ବିଜନେସ୍ କ୍ୟାରିୟର୍।', '### OUAT, ICAR & Agri-Business Pathways
- Odisha hosts national premier institutes like ICAR-NRRI (Cuttack), ICAR-CIFA (Kausalyaganga), ICAR-CTCRI Regional Centre, and OUAT Bhubaneswar — ideal for internships and JRF/SRF projects.
- IBPS AFO (Agriculture Field Officer) is one of the fastest direct graduate jobs with 60-mark pure agriculture Mains.

### Selection Stages
- Track A (Research/Academia): OUAT UG → ICAR AIEEA (PG/JRF) → Ph.D. / ASRB NET → Assistant Professor (OUAT) or ICAR-ARS Scientist (NRRI Cuttack, CIFA Bhubaneswar).
- Track B (Banking & Agri-Business): B.Sc. Agri → IBPS SO (AFO) OR MBA Agri-Business (MANAGE Hyderabad / IIM / XUB) → Agri-Finance, Seed/Input Manager, or NABARD FPO CEO.

### Career Growth & Promotion Ladder
- Years 0–5: Junior Scientist / IBPS AFO (Scale-I) / FPO Business Manager.
- Years 5–10: Senior Scientist (Level-12) / Agri-Credit Branch Head / Regional Agri-Business Manager.
- Years 10–15+: Principal Scientist (ICAR, Level-14) / Chief Agri Officer / Agri-Enterprise Founder.

### Required Certificates
- OUAT / ICAR Accredited Degree & Transcripts
- ICAR AIEEA / ASRB NET / CAT / IBPS Scorecard
- RAWE / Agro-Industrial Attachment Completion Certificate
- Central OBC-NCL / SC / ST / EWS Certificate (where applicable)', '### OUAT, ICAR ଓ ଏଗ୍ରି-ବିଜନେସ୍ ମାର୍ଗ
- କଟକ NRRI, ଭୁବନେଶ୍ୱର CIFA ଓ OUAT ଭଳି ଜାତୀୟ ପ୍ରତିଷ୍ଠାନରେ ଗବେଷଣା ଓ ପ୍ରୋଜେକ୍ଟ ସୁଯୋଗ ନିଅନ୍ତୁ।
- B.Sc. କୃଷି ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ IBPS AFO ଏକ ଶୀଘ୍ର ଓ ନିୟମିତ ବ୍ୟାଙ୍କିଂ ଅଫିସର୍ ଚାକିରି।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ମାର୍ଗ A (ଗବେଷଣା): OUAT UG → ICAR JRF → Ph.D. / ASRB NET → OUAT ଅଧ୍ୟାପକ କିମ୍ବା ICAR ବୈଜ୍ଞାନିକ (NRRI କଟକ / CIFA)।
- ମାର୍ଗ B (ବ୍ୟାଙ୍କିଂ ଓ ବ୍ୟବସାୟ): B.Sc. କୃଷି → IBPS AFO କିମ୍ବା MBA-ABM → ଏଗ୍ରି-ଫାଇନାନ୍ସ କିମ୍ବା FPO CEO।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୫ ବର୍ଷ: ଜୁନିୟର ବୈଜ୍ଞାନିକ / IBPS AFO / FPO ମ୍ୟାନେଜର୍।
- ୫–୧୦ ବର୍ଷ: ସିନିୟର ବୈଜ୍ଞାନିକ / ଏଗ୍ରି-କ୍ରେଡିଟ୍ ହେଡ୍।
- ୧୦–୧୫+ ବର୍ଷ: ପ୍ରିନ୍ସିପାଲ୍ ବୈଜ୍ଞାନିକ (L-14) / ଚିଫ୍ ଏଗ୍ରି ଅଫିସର୍।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- OUAT / ICAR ସ୍ୱୀକୃତ ଡିଗ୍ରୀ ଓ ଟ୍ରାନ୍ସକ୍ରିପ୍ଟ
- ICAR AIEEA / ASRB NET / IBPS ସ୍କୋରକାର୍ଡ
- RAWE ପ୍ରଶିକ୍ଷଣ ପ୍ରମାଣପତ୍ର
- କେନ୍ଦ୍ରୀୟ OBC-NCL / SC / ST / EWS ପ୍ରମାଣପତ୍ର', '+2 Science for OUAT UG; B.Sc. Agri/Hort/Forestry/Fisheries for ICAR JRF, IBPS AFO, CAT/MANAGE ABM, and FPO CEO roles.', 'ICAR JRF/SRF ₹37,000–₹42,000/mo · IBPS AFO ₹48,480 · ABM ₹8–₹16 LPA', 'OUAT · ICAR AIEEA JRF · ASRB NET/ARS · IBPS AFO · MANAGE ABM', '[{"label":"OUAT Bhubaneswar","url":"https://ouat.ac.in"},{"label":"ICAR Official Portal","url":"https://icar.org.in"},{"label":"MANAGE Agri-Business","url":"https://www.manage.gov.in"}]', 'published', 0, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-after-10th-12th-early', 'after-10th-12th-early-entry-govt-skill', 'After 10th & +2 Early-Entry Govt & Skill Pathways', 'ଦଶମ ଓ +୨ ପରେ ପ୍ରାରମ୍ଭିକ ସରକାରୀ ଚାକିରି ଓ ଦକ୍ଷତା ମାର୍ଗ', 'pathways', '', '', 'all-india', 'after-10th-12th', 'Practical early financial independence blueprint for 18–23 yr youth across Odisha Police Constable, Forest Guard, SSC CHSL/MTS/GD, Railways ALP, and ITI/Polytechnic.', '୧୮–୨୩ ବର୍ଷର ଯୁବପିଢ଼ିଙ୍କ ପାଇଁ ଓଡ଼ିଶା ପୋଲିସ୍ କନେଷ୍ଟବଲ୍, ଫରେଷ୍ଟ ଗାର୍ଡ, SSC CHSL/MTS/GD, ରେଳବାଇ ALP ଏବଂ ସ୍କିଲ୍ଡ-ଇନ୍-ଓଡ଼ିଶା ITI/ପଲିଟେକ୍ନିକ୍ ମାର୍ଗ।', '### Smart Early-Entry Blueprint
- Joining at age 19–21 gives you both financial security and 15+ extra years for promotions or higher competitive exams.
- Use CSOdisha’s Typing Skill Arena (for SSC CHSL/OSSC) and PET/PST Checker (for Odisha Police/Forest Guard) daily.

### Selection Stages
- Uniformed Track (Constable / Forest Guard / SSC GD): CBT Written Exam → Physical Measurement & Running/Walking (PET/PST) → Medical.
- Clerical Track (SSC CHSL / OSSSC PEO-JA): Tier-I & Tier-II Objective CBT → 35 WPM Typing / Computer Skill Test.
- Technical Skill Track: SAMS Odisha Govt ITI (2 Yrs) / Polytechnic Diploma (3 Yrs) → RRB ALP/Technician, OPTCL JMT, DRDO/ISRO Tech-A, or World Skill Center.

### Career Growth & Promotion Ladder
- Years 0–5: Constable / LDC / Technician (ORSP L-4/L-5) while completing Graduation via OSOU/IGNOU.
- Years 5–10: ASI / Senior Clerk / Senior Technician (ORSP L-7 to L-9) or qualify OSSC CGL / OPSC OAS.
- Years 10–18+: Sub-Inspector / Office Superintendent / Section Officer (ORSP L-9 to L-11).

### Required Certificates
- BSE Odisha 10th & CHSE +2 Marksheets & Passing Certificates
- NCVT ITI Trade / SCTE&VT Diploma Certificate (for Technical Track)
- Odisha Resident, Caste / SEBC / EWS / NCC / Sports Certificate
- Driving License (Helpful for Police/Transport roles)', '### ପ୍ରାରମ୍ଭିକ ନିଯୁକ୍ତି ରୋଡମ୍ୟାପ୍
- ୧୯–୨୧ ବର୍ଷ ବୟସରେ ଚାକିରି ପାଇଲେ ଆର୍ଥିକ ସ୍ୱାବଲମ୍ବୀ ହେବା ସହ ଉଚ୍ଚତର ପରୀକ୍ଷା ପାଇଁ ପର୍ଯ୍ୟାପ୍ତ ସମୟ ମିଳେ।
- ଦୈନିକ CSO ଟାଇପିଂ ଆରେନା ଓ PET/PST ଚେକର୍ ଅଭ୍ୟାସ କରନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ୟୁନିଫର୍ମ ମାର୍ଗ (କନେଷ୍ଟବଲ୍ / ଫରେଷ୍ଟ ଗାର୍ଡ / SSC GD): CBT ପରୀକ୍ଷା → PET/PST → ମେଡିକାଲ୍।
- କ୍ଲେରିକାଲ୍ ମାର୍ଗ (SSC CHSL / OSSSC PEO): CBT ପରୀକ୍ଷା → ୩୫ WPM ଟାଇପିଂ / କମ୍ପ୍ୟୁଟର ଟେଷ୍ଟ।
- ଟେକ୍ନିକାଲ୍ ମାର୍ଗ: ସରକାରୀ ITI / ପଲିଟେକ୍ନିକ୍ → RRB ALP, OPTCL JMT, DRDO/ISRO।

### ପଦୋନ୍ନତି ସୋପାନ
- ୦–୫ ବର୍ଷ: କନେଷ୍ଟବଲ୍ / LDC / ଟେକ୍ନିସିଆନ୍ (OSOU/IGNOU ରେ ସ୍ନାତକ ସହ)।
- ୫–୧୦ ବର୍ଷ: ASI / ସିନିୟର କ୍ଲର୍କ / OSSC CGL କିମ୍ବା OAS ପରୀକ୍ଷା।
- ୧୦–୧୮+ ବର୍ଷ: ସବ୍-ଇନ୍ସପେକ୍ଟର / ଅଫିସ୍ ସୁପରିଣ୍ଟେଣ୍ଡେଣ୍ଟ (L-9/11)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- BSE ଦଶମ ଓ CHSE +୨ ମାର୍କସିଟ୍ ଏବଂ ପ୍ରମାଣପତ୍ର
- NCVT ITI / SCTE&VT ଡିପ୍ଲୋମା ସାର୍ଟିଫିକେଟ୍
- ଓଡ଼ିଶା ବାସିନ୍ଦା, ଜାତି/SEBC/NCC/କ୍ରୀଡ଼ା ପ୍ରମାଣପତ୍ର
- ଡ୍ରାଇଭିଂ ଲାଇସେନ୍ସ (ସହାୟକ)', '10th Pass (OSAP/IRB Sepoy, SSC MTS/GD, ITI, RRB Group-D) or +2 Pass (District Police Constable, Forest Guard, SSC CHSL, OSSSC PEO/ARI).', 'ORSP L-3–L-5 (₹18,000–₹21,700) · 7th CPC L-2–L-4 (₹19,900–₹25,500)', 'OPRB Constable · OSSSC Forest Guard · SSC CHSL/GD · RRB ALP · ITI', '[{"label":"SSC Official Portal","url":"https://ssc.gov.in"},{"label":"SAMS Odisha ITI & Diploma","url":"https://samsodisha.gov.in"},{"label":"World Skill Center Bhubaneswar","url":"https://www.worldskillcenter.org"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-final-year-grad-matrix', 'final-year-graduate-parallel-exam-blueprint', 'Final-Year Graduate Parallel Exam Blueprint (12-Month Matrix)', 'ଶେଷ ବର୍ଷ ସ୍ନାତକ ସମାନ୍ତରାଳ ପରୀକ୍ଷା ୧୨-ମାସିଆ ପ୍ରସ୍ତୁତି ବ୍ଲୁପ୍ରିଣ୍ଟ୍', 'pathways', '', '', 'all-india', 'graduate', 'Structured 12-month unified timetable allowing final-year & fresh Odisha graduates to target OPSC, OSSC, OSSSC, and IBPS simultaneously without burnout.', 'ଅନାବଶ୍ୟକ ଚାପ ବିନା ଗୋଟିଏ ୧୨-ମାସିଆ ଯୋଜନାରେ OPSC, OSSC CGLRE, OSSSC RI/PEO ଏବଂ IBPS ବ୍ୟାଙ୍କିଂ — ୪ଟି ପରୀକ୍ଷାକୁ ଏକାସାଙ୍ଗରେ ପ୍ରସ୍ତୁତ କରିବାର ବ୍ଲୁପ୍ରିଣ୍ଟ୍।', '### Why the Parallel Matrix Works
- Nearly 70% of OSSC CGLRE, OSSSC CRE, IBPS, and OPSC Prelims CSAT/GS overlaps.
- Track your syllabus completion week-by-week in CSOdisha’s Syllabus Mastery Tracker and simulate negative marking in the CBT Mock Hub.

### Selection Stages
- Months 1–4 (70% Shared Core): Daily 2h Arithmetic/DI + 1.5h Reasoning + 1h English/Odia Grammar + 1.5h NCERT GS & Odisha GK.
- Months 5–8 (Exam-Specific Sprints): Attempt IBPS RRB/Clerk/PO + OSSC CGLRE + OSSSC CRE Prelims/Mains with timed CBT mocks.
- Months 9–12 (Peak Conversion): Computer Skill Test + Answer Writing for OPSC OCS Mains + Document Pack Verification.

### Career Growth & Promotion Ladder
- Year 1 Target: Secure safety-net job (OSSSC / OSSC / IBPS Clerk-RRB) within 12 months.
- Years 2–4 Upgrade: Prepare peacefully with salary for OPSC OAS / RBI Grade B / UPSC CSE.
- Years 5–15+: Gazetted Group-A Executive / Senior Manager leadership trajectory.

### Required Certificates
- Provisional Degree & Consolidated Marksheet immediately upon Final Semester result
- PGDCA / Basic Computer Certificate + Odia HSC Certificate
- Renewed e-District Resident, Caste / SEBC / EWS Certificates (before notification dates)
- Standardized Scanned Photo & Signature (CSOdisha Photo Resizer)', '### ସମାନ୍ତରାଳ ମ୍ୟାଟ୍ରିକ୍ସ କାହିଁକି ସଫଳ?
- OSSC CGLRE, OSSSC CRE, IBPS ଓ OPSC ପ୍ରିଲିମ୍ସର ପ୍ରାୟ ୭୦% ସିଲାବସ୍ ସମାନ।
- CSO ସିଲାବସ୍ ମାଷ୍ଟରୀ ଟ୍ରାକର୍ ଓ CBT ମକ୍ ଟେଷ୍ଟ ହବ୍ ମାଧ୍ୟମରେ ସାପ୍ତାହିକ ପ୍ରଗତି ମାପନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ମାସ ୧–୪ (୭୦% ସାଧାରଣ ସିଲାବସ୍): ଗଣିତ/DI, ରିଜନିଂ, ଓଡ଼ିଆ-ଇଂରାଜୀ ବ୍ୟାକରଣ ଏବଂ NCERT/ଓଡ଼ିଶା GK।
- ମାସ ୫–୮ (ପରୀକ୍ଷା ସ୍ପ୍ରିଣ୍ଟ୍): IBPS RRB/PO, OSSC CGLRE ଓ OSSSC CRE ମକ୍ ଟେଷ୍ଟ।
- ମାସ ୯–୧୨ (ସଫଳତା ପର୍ଯ୍ୟାୟ): କମ୍ପ୍ୟୁଟର ସ୍କିଲ୍ ଟେଷ୍ଟ, OPSC ମେନ୍ସ ଉତ୍ତର ଲିଖନ ଓ ଡକ୍ୟୁମେଣ୍ଟ ପ୍ରସ୍ତୁତି।

### ପଦୋନ୍ନତି ସୋପାନ
- ବର୍ଷ ୧ ଲକ୍ଷ୍ୟ: ୧୨ ମାସରେ ପ୍ରଥମ ନିଶ୍ଚିତ ଚାକିରି (OSSSC / OSSC / IBPS)।
- ବର୍ଷ ୨–୪ ଉନ୍ନତି: ଦରମା ସହିତ OPSC OAS / RBI ଗ୍ରେଡ୍-B / UPSC ପ୍ରସ୍ତୁତି।
- ବର୍ଷ ୫–୧୫+: Group-A ଗେଜେଟେଡ୍ ଅଫିସର୍ / ସିନିୟର ମ୍ୟାନେଜର୍।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ଶେଷ ସେମିଷ୍ଟର୍ ଫଳାଫଳ ପରେ ପ୍ରୋଭିଜନାଲ୍ ଡିଗ୍ରୀ ଓ ମାର୍କସିଟ୍
- PGDCA / କମ୍ପ୍ୟୁଟର ଓ ଓଡ଼ିଆ ଦଶମ ପ୍ରମାଣପତ୍ର
- ବୈଧ e-District ବାସିନ୍ଦା, ଜାତି/SEBC/EWS ପ୍ରମାଣପତ୍ର
- ସଠିକ୍ ସାଇଜ୍ ଫଟୋ ଓ ଦସ୍ତଖତ (CSO ଫଟୋ ରିସାଇଜର୍)', 'Final-Year or Fresh Bachelor’s Degree (BA/B.Sc./B.Com/B.Tech/BBA) + Basic Computer + Odia up to HSC/ME.', 'ORSP L-7 to L-12 (₹25,500–₹56,100) + IBPS PO/Clerk Scale', 'OPSC OCS + OSSC CGLRE + OSSSC CRE + IBPS PO/Clerk Unified Plan', '[{"label":"CSO Syllabus Mastery Tracker","url":"/exams/#cso-syllabus-mastery-tracker-root"},{"label":"CSO Live CBT Mock Tests","url":"/mock-tests/"}]', 'published', 1, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO careers_articles (id, slug, title_en, title_or, track_slug, subtrack_slug, role_stream_slug, region_scope, career_stage, summary_en, summary_or, roadmap_body_en, roadmap_body_or, eligibility_summary, salary_band, key_exams, official_links_json, status, featured, preview_token, preview_expires_at, created_at, updated_at, published_at) VALUES ('cso-rm-in-service-macp-switch', 'in-service-promotion-macp-career-switch', 'In-Service Promotion, MACP & Working Professional Switch Track', 'ଚାକିରିରତ କର୍ମଚାରୀ ପଦୋନ୍ନତି, MACP ଓ କ୍ୟାରିୟର୍ ପରିବର୍ତ୍ତନ ମାର୍ଗ', 'pathways', '', '', 'all-india', 'in-service', 'Growth blueprint for Odisha Govt employees (10/20/30-Yr RACP/MACP, Departmental Accounts/Law Exam, OAS Selection) and mid-career professionals switching into Tech/MBA.', 'ଓଡ଼ିଶା ସରକାରୀ କର୍ମଚାରୀଙ୍କ ପାଇଁ MACP (୧୦/୨୦/୩୦ ବର୍ଷ), ବିଭାଗୀୟ ଆକାଉଣ୍ଟସ୍/ଆଇନ ପରୀକ୍ଷା, OAS ଚୟନ ଏବଂ ଘରୋଇ କର୍ମଚାରୀଙ୍କ ପାଇଁ ଟେକ୍/MBA କ୍ୟାରିୟର୍ ସୁଇଚ୍ ମାର୍ଗ।', '### In-Service Growth & MACP Optimization
- Use CSOdisha’s MACP Progression Simulator, Employee HBA/GPF Advance Calculator, and ORSP 7th Pay Estimator on `/career-paths/` to verify every increment and pay-fixation option (Option-I vs Option-II under ORSP Rule 12).
- Never miss Departmental Exam windows — clearing Accounts/Law early removes promotion bottlenecks.

### Selection Stages
- Govt Departmental Path: Confirm probation → Clear Departmental Accounts/Revenue/Law Exam (Board of Revenue / Madhusudan Das Regional Academy) → Apply for LDCE / DPC Promotion / MACP fixation.
- Higher Govt Upgrade: Obtain Prior Intimation / NOC from Cadre Controlling Authority → Appear in OPSC OCS / UPSC / Central Deputation.
- Private Lateral Switch: 6-month weekend upskilling (Data Analytics, Cloud, Product Management, or Executive MBA) → Portfolio & Referral Hiring.

### Career Growth & Promotion Ladder
- 10-Year Milestone: 1st MACP Level Jump / Departmental Promotion (e.g. L-7 → L-9 or L-9 → L-10).
- 20-Year Milestone: 2nd MACP / Gazetted Cadre Induction (ORSP L-11 to L-12).
- 30-Year Milestone: 3rd MACP / Senior Supervisory & Pension Optimization (ORSP L-13 to L-14).

### Required Certificates
- Updated Service Book, PAR / CCR Grading (5 Years) & Vigilance Clearance
- Departmental Accounts / Revenue / Law Exam Pass Notification
- Prior Permission / NOC for External Exams or Part-Time Higher Degrees
- Form-16, Pay Slip & Experience Letters (for Lateral Corporate Moves)', '### ଚାକିରିରତ କର୍ମଚାରୀ ପଦୋନ୍ନତି ଓ MACP ମାର୍ଗ
- `/career-paths/` ରେ ଥିବା CSO MACP ସିମୁଲେଟର୍, HBA/GPF କାଲକୁଲେଟର୍ ଏବଂ ORSP ବେତନ ଏଷ୍ଟିମେଟର୍ ବ୍ୟବହାର କରି ସଠିକ୍ ବେତନ ଫିକ୍ସେସନ୍ ଯାଞ୍ଚ କରନ୍ତୁ।
- ପଦୋନ୍ନତି ବାଧା ଦୂର କରିବାକୁ ବିଭାଗୀୟ ଆକାଉଣ୍ଟସ୍/ଆଇନ ପରୀକ୍ଷା ଶୀଘ୍ର ପାସ୍ କରନ୍ତୁ।

### ଚୟନ ପର୍ଯ୍ୟାୟ
- ସରକାରୀ ବିଭାଗୀୟ ମାର୍ଗ: ପ୍ରୋବେସନ୍ ସମାପ୍ତ → ବିଭାଗୀୟ ଆକାଉଣ୍ଟସ୍/ଆଇନ ପରୀକ୍ଷା ପାସ୍ → DPC ପଦୋନ୍ନତି / MACP ଫିକ୍ସେସନ୍।
- ଉଚ୍ଚତର ସରକାରୀ ସେବା: ବିଭାଗରୁ NOC ନେଇ OPSC OCS / କେନ୍ଦ୍ରୀୟ ଡେପୁଟେସନ୍।
- ଘରୋଇ କ୍ୟାରିୟର୍ ସୁଇଚ୍: ୬-ମାସିଆ ସପ୍ତାହାନ୍ତ ଅପସ୍କିଲିଂ (ଡାଟା/କ୍ଲାଉଡ୍/MBA) ଓ ପୋର୍ଟଫୋଲିଓ।

### ପଦୋନ୍ନତି ସୋପାନ
- ୧୦ ବର୍ଷ: ପ୍ରଥମ MACP ବେତନ ବୃଦ୍ଧି / ବିଭାଗୀୟ ପଦୋନ୍ନତି।
- ୨୦ ବର୍ଷ: ଦ୍ୱିତୀୟ MACP / ଗେଜେଟେଡ୍ କ୍ୟାଡର୍ ପ୍ରବେଶ (L-11/12)।
- ୩୦ ବର୍ଷ: ତୃତୀୟ MACP / ବରିଷ୍ଠ ପଦବୀ ଓ ପେନସନ୍ ଅପ୍ଟିମାଇଜେସନ୍ (L-13/14)।

### ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର
- ଅପଡେଟ୍ ସର୍ଭିସ୍ ବୁକ୍, ୫ ବର୍ଷର PAR/CCR ଓ ଭିଜିଲାନ୍ସ କ୍ଲିୟରାନ୍ସ
- ବିଭାଗୀୟ ଆକାଉଣ୍ଟସ୍ / ଆଇନ ପରୀକ୍ଷା ପାସ୍ ବିଜ୍ଞପ୍ତି
- ବାହ୍ୟ ପରୀକ୍ଷା କିମ୍ବା ଉଚ୍ଚଶିକ୍ଷା ପାଇଁ NOC
- Form-16, ପେ-ସ୍ଲିପ୍ ଓ ଅଭିଜ୍ଞତା ପ୍ରମାଣପତ୍ର', 'Confirmed Odisha State / Central Govt employees (for Departmental Exams, MACP & In-Service Age/Quota) OR Working Professionals (2+ yrs experience for Executive MBA / Lateral Switch).', 'ORSP MACP 10/20/30-Yr Pay Upgrade (L-10–L-14) · Lateral 30–70% Hike', 'Odisha Dept Accounts/Law Exam · LDCE · OPSC In-Service · Exec MBA', '[{"label":"CSO MACP & ORSP Calculator","url":"/career-paths/#cso-orsp-salary-root"},{"label":"HRMS Odisha Portal","url":"https://hrmsodisha.gov.in"},{"label":"Finance Dept Odisha (ORSP)","url":"https://finance.odisha.gov.in"}]', 'published', 0, '', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');

INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch-odisha-subhadra-yojana', 'subhadra-yojana-odisha-women-dbt', 'stax_l1_odisha', 'stax_l2_odisha_women', '', 'Govt. of Odisha Flagship', 'SUBHADRA Yojana — ₹50,000 Direct Benefit Transfer for Odisha Women', 'ସୁଭଦ୍ରା ଯୋଜନା — ଓଡ଼ିଶା ମହିଳାଙ୍କ ପାଇଁ ₹୫୦,୦୦୦ ସହାୟତା', '₹10,000/year (₹5,000 × 2 installments on Rakhi Purnima & International Women’s Day) over 5 years (₹50,000 total) via Aadhaar-enabled DBT + SUBHADRA Debit Card for eligible women aged 21–60 years.', '୨୧ ରୁ ୬୦ ବର୍ଷର ଯୋଗ୍ୟ ମହିଳାମାନଙ୍କୁ ୫ ବର୍ଷରେ ମୋଟ ₹୫୦,୦୦୦ (ବାର୍ଷିକ ₹୧୦,୦୦୦ — ଦୁଇଟି କିସ୍ତିରେ ₹୫,୦୦୦ ଲେଖାଏଁ) ଆଧାର DBT ମାଧ୍ୟମରେ ସିଧାସଳଖ ବ୍ୟାଙ୍କ ଖାତାକୁ ପ୍ରଦାନ।', 'Dept. of Women & Child Development, Govt. of Odisha', 'ମହିଳା ଓ ଶିଶୁ ବିକାଶ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର', '', '₹10,000 / year (₹50,000 over 5 years)', 'Bi-Annual (2 Installments / Year)', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Women aged 21–60 years (NFSA / SFSS / Income < ₹2.50 Lakh)', 21, 60, 'Female', '[]', 250000, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '', '', '', 1, '14678', '', '', '', '', '## SUBHADRA Yojana — ₹50,000 Direct Benefit Transfer for Odisha Women

₹10,000/year (₹5,000 × 2 installments on Rakhi Purnima & International Women’s Day) over 5 years (₹50,000 total) via Aadhaar-enabled DBT + SUBHADRA Debit Card for eligible women aged 21–60 years.

- **Department:** Dept. of Women & Child Development, Govt. of Odisha
- **Benefit:** ₹10,000 / year (₹50,000 over 5 years) (Bi-Annual (2 Installments / Year))
- **Transfer Mode:** Aadhaar-Seeded NPCI Bank Account DBT
- **Helpline:** 14678
- **Official Portal:** [https://subhadra.odisha.gov.in/](https://subhadra.odisha.gov.in/)', '## ସୁଭଦ୍ରା ଯୋଜନା — ଓଡ଼ିଶା ମହିଳାଙ୍କ ପାଇଁ ₹୫୦,୦୦୦ ସହାୟତା

୨୧ ରୁ ୬୦ ବର୍ଷର ଯୋଗ୍ୟ ମହିଳାମାନଙ୍କୁ ୫ ବର୍ଷରେ ମୋଟ ₹୫୦,୦୦୦ (ବାର୍ଷିକ ₹୧୦,୦୦୦ — ଦୁଇଟି କିସ୍ତିରେ ₹୫,୦୦୦ ଲେଖାଏଁ) ଆଧାର DBT ମାଧ୍ୟମରେ ସିଧାସଳଖ ବ୍ୟାଙ୍କ ଖାତାକୁ ପ୍ରଦାନ।

- **ବିଭାଗ:** ମହିଳା ଓ ଶିଶୁ ବିକାଶ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର
- **ସହାୟତା ରାଶି:** ₹10,000 / year (₹50,000 over 5 years)', '[]', '[]', '[{"document":"Aadhaar Card (Mobile OTP Linked)","mandatory":"Yes"},{"document":"Odisha Residence / Ration Card (NFSA/SFSS)","mandatory":"Yes"},{"document":"NPCI / DBT-Enabled Bank Account Passbook","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://subhadra.odisha.gov.in/', 'https://subhadra.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch-odisha-cm-kisan', 'cm-kisan-odisha-farmer-assistance', 'stax_l1_odisha', 'stax_l2_odisha_agri', '', 'Govt. of Odisha Agriculture', 'CM-KISAN Odisha — Kharif & Rabi Cultivation Assistance + Krushi Vidya Nidhi', 'ସିଏମ୍-କିଷାନ୍ ଯୋଜନା — ଚାଷୀ ଓ ଭୂମିହୀନ କୃଷି ପରିବାର ସହାୟତା', '₹4,000/year in two installments (Nuakhai & Akshaya Tritiya) for small/marginal farmers and ₹12,500 (3 phases) livelihood support for landless agricultural households, plus Krushi Vidya Nidhi scholarships.', 'କ୍ଷୁଦ୍ର ଓ ନାମମାତ୍ର ଚାଷୀଙ୍କୁ ବାର୍ଷିକ ₹୪,୦୦୦ (ନୂଆଖାଇ ଓ ଅକ୍ଷୟ ତୃତୀୟା) ଏବଂ ଭୂମିହୀନ କୃଷି ପରିବାରଙ୍କୁ ₹୧୨,୫୦୦ ଜୀବିକା ସହାୟତା ଓ କୃଷି ବିଦ୍ୟା ନିଧି ବୃତ୍ତି।', 'Dept. of Agriculture & Farmers’ Empowerment, Odisha', 'କୃଷି ଓ କୃଷକ ସଶକ୍ତିକରଣ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର', '', '₹4,000 / year (Farmers) · ₹12,500 (Landless Agri Households)', 'Bi-Annual (Kharif & Rabi)', 'Direct Bank Transfer (CM-KISAN Portal)', 1, '', '', 'Small & Marginal Farmers + Landless Agricultural Households', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '', '', '', 1, '155333', '', '', '', '', '## CM-KISAN Odisha — Kharif & Rabi Cultivation Assistance + Krushi Vidya Nidhi

₹4,000/year in two installments (Nuakhai & Akshaya Tritiya) for small/marginal farmers and ₹12,500 (3 phases) livelihood support for landless agricultural households, plus Krushi Vidya Nidhi scholarships.

- **Department:** Dept. of Agriculture & Farmers’ Empowerment, Odisha
- **Benefit:** ₹4,000 / year (Farmers) · ₹12,500 (Landless Agri Households) (Bi-Annual (Kharif & Rabi))
- **Transfer Mode:** Direct Bank Transfer (CM-KISAN Portal)
- **Helpline:** 155333
- **Official Portal:** [https://cmkisan.odisha.gov.in/](https://cmkisan.odisha.gov.in/)', '## ସିଏମ୍-କିଷାନ୍ ଯୋଜନା — ଚାଷୀ ଓ ଭୂମିହୀନ କୃଷି ପରିବାର ସହାୟତା

କ୍ଷୁଦ୍ର ଓ ନାମମାତ୍ର ଚାଷୀଙ୍କୁ ବାର୍ଷିକ ₹୪,୦୦୦ (ନୂଆଖାଇ ଓ ଅକ୍ଷୟ ତୃତୀୟା) ଏବଂ ଭୂମିହୀନ କୃଷି ପରିବାରଙ୍କୁ ₹୧୨,୫୦୦ ଜୀବିକା ସହାୟତା ଓ କୃଷି ବିଦ୍ୟା ନିଧି ବୃତ୍ତି।

- **ବିଭାଗ:** କୃଷି ଓ କୃଷକ ସଶକ୍ତିକରଣ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର
- **ସହାୟତା ରାଶି:** ₹4,000 / year (Farmers) · ₹12,500 (Landless Agri Households)', '[]', '[]', '[{"document":"Aadhaar Card (Mobile OTP Linked)","mandatory":"Yes"},{"document":"Odisha Residence / Ration Card (NFSA/SFSS)","mandatory":"Yes"},{"document":"NPCI / DBT-Enabled Bank Account Passbook","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://cmkisan.odisha.gov.in/', 'https://cmkisan.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch-odisha-gjay-ayushman', 'gopabandhu-jana-arogya-yojana-odisha-health', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Universal Health Assurance', 'Gopabandhu Jana Arogya Yojana (GJAY) & Ayushman Bharat Cashless Health Cover', 'ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ ଯୋଜନା — କ୍ୟାସଲେସ୍ ଚିକିତ୍ସା ବୀମା', 'Cashless secondary and tertiary medical treatment up to ₹5 Lakh per family per year (additional ₹5 Lakh for women members — up to ₹10 Lakh total) across empanelled hospitals in Odisha and nationwide.', 'ଓଡ଼ିଶା ଓ ଦେଶର ତାଲିକାଭୁକ୍ତ ଡାକ୍ତରଖାନାରେ ପରିବାର ପିଛା ବାର୍ଷିକ ₹୫ ଲକ୍ଷ (ମହିଳା ସଦସ୍ୟଙ୍କ ପାଇଁ ଅତିରିକ୍ତ ₹୫ ଲକ୍ଷ — ମୋଟ ₹୧୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ) ମାଗଣା ଚିକିତ୍ସା ସୁବିଧା।', 'Health & Family Welfare Dept., Govt. of Odisha', 'ସ୍ୱାସ୍ଥ୍ୟ ଓ ପରିବାର କଲ୍ୟାଣ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର', '', 'Up to ₹5 Lakh / family (₹10 Lakh for women members)', 'Annual Cashless Cover', 'Cashless Hospital Empanelment Card', 0, '', '', 'NFSA / SFSS & Eligible Odisha Families', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '', '', '', 1, '104', '', '', '', '', '## Gopabandhu Jana Arogya Yojana (GJAY) & Ayushman Bharat Cashless Health Cover

Cashless secondary and tertiary medical treatment up to ₹5 Lakh per family per year (additional ₹5 Lakh for women members — up to ₹10 Lakh total) across empanelled hospitals in Odisha and nationwide.

- **Department:** Health & Family Welfare Dept., Govt. of Odisha
- **Benefit:** Up to ₹5 Lakh / family (₹10 Lakh for women members) (Annual Cashless Cover)
- **Transfer Mode:** Cashless Hospital Empanelment Card
- **Helpline:** 104
- **Official Portal:** [https://health.odisha.gov.in/](https://health.odisha.gov.in/)', '## ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ ଯୋଜନା — କ୍ୟାସଲେସ୍ ଚିକିତ୍ସା ବୀମା

ଓଡ଼ିଶା ଓ ଦେଶର ତାଲିକାଭୁକ୍ତ ଡାକ୍ତରଖାନାରେ ପରିବାର ପିଛା ବାର୍ଷିକ ₹୫ ଲକ୍ଷ (ମହିଳା ସଦସ୍ୟଙ୍କ ପାଇଁ ଅତିରିକ୍ତ ₹୫ ଲକ୍ଷ — ମୋଟ ₹୧୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ) ମାଗଣା ଚିକିତ୍ସା ସୁବିଧା।

- **ବିଭାଗ:** ସ୍ୱାସ୍ଥ୍ୟ ଓ ପରିବାର କଲ୍ୟାଣ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର
- **ସହାୟତା ରାଶି:** Up to ₹5 Lakh / family (₹10 Lakh for women members)', '[]', '[]', '[{"document":"Aadhaar Card (Mobile OTP Linked)","mandatory":"Yes"},{"document":"Odisha Residence / Ration Card (NFSA/SFSS)","mandatory":"Yes"},{"document":"NPCI / DBT-Enabled Bank Account Passbook","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://health.odisha.gov.in/', 'https://health.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch-odisha-mbpy-pension', 'madhu-babu-pension-yojana-ssepd-odisha', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Social Security Pension', 'Madhu Babu Pension Yojana (MBPY) — Enhanced Monthly Social Security Pension', 'ମଧୁବାବୁ ପେନସନ୍ ଯୋଜନା (MBPY) — ମାସିକ ସାମାଜିକ ସୁରକ୍ଷା ଭତ୍ତା', 'Monthly social security pension under SSEPD Dept. for senior citizens (60+ / 80+ enhanced ₹3,500 slab), widows, PwBD (60%+ disability enhanced ₹3,500), and vulnerable citizens across all 314 blocks & ULBs.', 'ବରିଷ୍ଠ ନାଗରିକ, ବିଧବା ଓ ଭିନ୍ନକ୍ଷମ ନାଗରିକଙ୍କ ପାଇଁ SSEPD ବିଭାଗ ଅଧୀନରେ ମାସିକ ସାମାଜିକ ସୁରକ୍ଷା ପେନସନ୍ (୮୦+ ବର୍ଷ ଓ ୬୦%+ ଭିନ୍ନକ୍ଷମଙ୍କ ପାଇଁ ₹୩,୫୦୦ ବର୍ଦ୍ଧିତ ଭତ୍ତା)।', 'SSEPD Dept., Govt. of Odisha', 'ସାମାଜିକ ସୁରକ୍ଷା ଓ ଭିନ୍ନକ୍ଷମ ସଶକ୍ତିକରଣ ବିଭାଗ (SSEPD)', '', '₹1,000 – ₹3,500 / month', 'Monthly', 'DBT / Gram Panchayat Dispersion', 1, '', '', 'Senior Citizens, Widows & PwBD Citizens of Odisha', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '', '', '', 1, '18003457150', '', '', '', '', '## Madhu Babu Pension Yojana (MBPY) — Enhanced Monthly Social Security Pension

Monthly social security pension under SSEPD Dept. for senior citizens (60+ / 80+ enhanced ₹3,500 slab), widows, PwBD (60%+ disability enhanced ₹3,500), and vulnerable citizens across all 314 blocks & ULBs.

- **Department:** SSEPD Dept., Govt. of Odisha
- **Benefit:** ₹1,000 – ₹3,500 / month (Monthly)
- **Transfer Mode:** DBT / Gram Panchayat Dispersion
- **Helpline:** 18003457150
- **Official Portal:** [https://ssepd.odisha.gov.in/](https://ssepd.odisha.gov.in/)', '## ମଧୁବାବୁ ପେନସନ୍ ଯୋଜନା (MBPY) — ମାସିକ ସାମାଜିକ ସୁରକ୍ଷା ଭତ୍ତା

ବରିଷ୍ଠ ନାଗରିକ, ବିଧବା ଓ ଭିନ୍ନକ୍ଷମ ନାଗରିକଙ୍କ ପାଇଁ SSEPD ବିଭାଗ ଅଧୀନରେ ମାସିକ ସାମାଜିକ ସୁରକ୍ଷା ପେନସନ୍ (୮୦+ ବର୍ଷ ଓ ୬୦%+ ଭିନ୍ନକ୍ଷମଙ୍କ ପାଇଁ ₹୩,୫୦୦ ବର୍ଦ୍ଧିତ ଭତ୍ତା)।

- **ବିଭାଗ:** ସାମାଜିକ ସୁରକ୍ଷା ଓ ଭିନ୍ନକ୍ଷମ ସଶକ୍ତିକରଣ ବିଭାଗ (SSEPD)
- **ସହାୟତା ରାଶି:** ₹1,000 – ₹3,500 / month', '[]', '[]', '[{"document":"Aadhaar Card (Mobile OTP Linked)","mandatory":"Yes"},{"document":"Odisha Residence / Ration Card (NFSA/SFSS)","mandatory":"Yes"},{"document":"NPCI / DBT-Enabled Bank Account Passbook","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://ssepd.odisha.gov.in/', 'https://ssepd.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_odisha_post_matric', 'scholarship-odisha-post-matric', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Odisha State Scholarship Portal', 'Odisha Post-Matric Scholarship (SC / ST / OBC / SEBC / EBC)', 'ଓଡ଼ିଶା ପୋଷ୍ଟ-ମାଟ୍ରିକ୍ ବୃତ୍ତି (SC / ST / OBC / SEBC / EBC)', 'ST & SC Development Dept: Up to ₹10,000 – ₹40,000 / year + Hostel for +2 / Higher Secondary, UG, PG & Technical (SC / ST / OBC / SEBC; Income ceiling: Up to ₹2.50 Lakh/year). Official portal: scholarship.odisha.gov.in.', 'ଅନୁସୂଚିତ ଜାତି ଓ ଜନଜାତି ଉନ୍ନୟନ ବିଭାଗ: Up to ₹10,000 – ₹40,000 / year + Hostel (+2 / Higher Secondary, UG, PG & Technical · SC / ST / OBC / SEBC)।', 'ST & SC Development Dept', 'ଅନୁସୂଚିତ ଜାତି ଓ ଜନଜାତି ଉନ୍ନୟନ ବିଭାଗ', '', 'Up to ₹10,000 – ₹40,000 / year + Hostel', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', '+2 / Higher Secondary, UG, PG & Technical · SC / ST / OBC / SEBC', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-08', '', '', 0, '', '', '', '', '', '## Odisha Post-Matric Scholarship (SC / ST / OBC / SEBC / EBC)

- **Department:** ST & SC Development Dept
- **Benefit Amount:** Up to ₹10,000 – ₹40,000 / year + Hostel
- **Eligible Study Levels:** +2 / Higher Secondary, UG, PG & Technical
- **Eligible Categories:** SC / ST / OBC / SEBC
- **Annual Family Income Limit:** Up to ₹2.50 Lakh/year
- **Application Portal:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '## ଓଡ଼ିଶା ପୋଷ୍ଟ-ମାଟ୍ରିକ୍ ବୃତ୍ତି (SC / ST / OBC / SEBC / EBC)

- **ବିଭାଗ:** ଅନୁସୂଚିତ ଜାତି ଓ ଜନଜାତି ଉନ୍ନୟନ ବିଭାଗ
- **ବୃତ୍ତି ରାଶି:** Up to ₹10,000 – ₹40,000 / year + Hostel
- **ଯୋଗ୍ୟତା ସ୍ତର:** +2 / Higher Secondary, UG, PG & Technical
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '[]', '[]', '[{"document":"Aadhaar","mandatory":"Yes"},{"document":"Caste Certificate","mandatory":"Yes"},{"document":"Income Certificate","mandatory":"Yes"},{"document":"Previous Marksheet","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarship.odisha.gov.in/', 'https://scholarship.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_odisha_pre_matric', 'scholarship-odisha-pre-matric', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Odisha State Scholarship Portal', 'Odisha Pre-Matric Scholarship (Class 9–10 SC / ST / OBC)', 'ଓଡ଼ିଶା ପ୍ରି-ମାଟ୍ରିକ୍ ବୃତ୍ତି (ନବମ–ଦଶମ ଶ୍ରେଣୀ)', 'ST & SC Development Dept: ₹3,500 – ₹7,000 / year (Day Scholar & Hosteller) for Class 9–10 (SC / ST / OBC / SEBC; Income ceiling: Up to ₹2.50 Lakh/year). Official portal: scholarship.odisha.gov.in.', 'ଅନୁସୂଚିତ ଜାତି ଓ ଜନଜାତି ଉନ୍ନୟନ ବିଭାଗ: ₹3,500 – ₹7,000 / year (Day Scholar & Hosteller) (Class 9–10 · SC / ST / OBC / SEBC)।', 'ST & SC Development Dept', 'ଅନୁସୂଚିତ ଜାତି ଓ ଜନଜାତି ଉନ୍ନୟନ ବିଭାଗ', '', '₹3,500 – ₹7,000 / year (Day Scholar & Hosteller)', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Class 9–10 · SC / ST / OBC / SEBC', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-10', '', '', 0, '', '', '', '', '', '## Odisha Pre-Matric Scholarship (Class 9–10 SC / ST / OBC)

- **Department:** ST & SC Development Dept
- **Benefit Amount:** ₹3,500 – ₹7,000 / year (Day Scholar & Hosteller)
- **Eligible Study Levels:** Class 9–10
- **Eligible Categories:** SC / ST / OBC / SEBC
- **Annual Family Income Limit:** Up to ₹2.50 Lakh/year
- **Application Portal:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '## ଓଡ଼ିଶା ପ୍ରି-ମାଟ୍ରିକ୍ ବୃତ୍ତି (ନବମ–ଦଶମ ଶ୍ରେଣୀ)

- **ବିଭାଗ:** ଅନୁସୂଚିତ ଜାତି ଓ ଜନଜାତି ଉନ୍ନୟନ ବିଭାଗ
- **ବୃତ୍ତି ରାଶି:** ₹3,500 – ₹7,000 / year (Day Scholar & Hosteller)
- **ଯୋଗ୍ୟତା ସ୍ତର:** Class 9–10
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '[]', '[]', '[{"document":"Aadhaar","mandatory":"Yes"},{"document":"Caste Certificate","mandatory":"Yes"},{"document":"Income Certificate","mandatory":"Yes"},{"document":"School Bonafide","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarship.odisha.gov.in/', 'https://scholarship.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_odisha_e_medhabruti', 'scholarship-odisha-e-medhabruti', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Odisha State Scholarship Portal', 'e-Medhabruti Merit Scholarship (UG / PG / Technical & Professional)', 'ଇ-ମେଧାବୃତ୍ତି (UG / PG / ବୈଷୟିକ ଓ ବୃତ୍ତିଗତ ଶିକ୍ଷା)', 'Higher Education Dept: ₹5,000 (UG) • ₹10,000 (PG & Technical) / year for Undergraduate (UG), Postgraduate (PG) & Technical (All Categories (Merit 60%+); Income ceiling: Merit-Based / Up to ₹6.00 Lakh/year). Official portal: scholarship.odisha.gov.in.', 'ଉଚ୍ଚଶିକ୍ଷା ବିଭାଗ, ଓଡ଼ିଶା ସରକାର: ₹5,000 (UG) • ₹10,000 (PG & Technical) / year (Undergraduate (UG), Postgraduate (PG) & Technical · All Categories (Merit 60%+))।', 'Higher Education Dept', 'ଉଚ୍ଚଶିକ୍ଷା ବିଭାଗ, ଓଡ଼ିଶା ସରକାର', '', '₹5,000 (UG) • ₹10,000 (PG & Technical) / year', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Undergraduate (UG), Postgraduate (PG) & Technical · All Categories (Merit 60%+)', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-15', '', '', 0, '', '', '', '', '', '## e-Medhabruti Merit Scholarship (UG / PG / Technical & Professional)

- **Department:** Higher Education Dept
- **Benefit Amount:** ₹5,000 (UG) • ₹10,000 (PG & Technical) / year
- **Eligible Study Levels:** Undergraduate (UG), Postgraduate (PG) & Technical
- **Eligible Categories:** All Categories (Merit 60%+)
- **Annual Family Income Limit:** Merit-Based / Up to ₹6.00 Lakh/year
- **Application Portal:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '## ଇ-ମେଧାବୃତ୍ତି (UG / PG / ବୈଷୟିକ ଓ ବୃତ୍ତିଗତ ଶିକ୍ଷା)

- **ବିଭାଗ:** ଉଚ୍ଚଶିକ୍ଷା ବିଭାଗ, ଓଡ଼ିଶା ସରକାର
- **ବୃତ୍ତି ରାଶି:** ₹5,000 (UG) • ₹10,000 (PG & Technical) / year
- **ଯୋଗ୍ୟତା ସ୍ତର:** Undergraduate (UG), Postgraduate (PG) & Technical
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '[]', '[]', '[{"document":"Aadhaar","mandatory":"Yes"},{"document":"Residence Certificate","mandatory":"Yes"},{"document":"Income Certificate","mandatory":"Yes"},{"document":"Previous Marksheet (60%+)","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarship.odisha.gov.in/', 'https://scholarship.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_gopabandhu_sikhya_sahayata', 'scholarship-gopabandhu-sikhya-sahayata', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Odisha State Scholarship Portal', 'Gopabandhu Sikhya Sahayata Yojana (UG / PG Financial Aid)', 'ଗୋପବନ୍ଧୁ ଶିକ୍ଷା ସହାୟତା ଯୋଜନା', 'Higher Education Dept: ₹20,000 / year Direct Benefit Transfer (DBT) for Undergraduate (UG) & Postgraduate (PG) (All Categories (Vulnerable / Low Income); Income ceiling: Up to ₹2.50 Lakh/year). Official portal: scholarship.odisha.gov.in.', 'ଉଚ୍ଚଶିକ୍ଷା ବିଭାଗ, ଓଡ଼ିଶା ସରକାର: ₹20,000 / year Direct Benefit Transfer (DBT) (Undergraduate (UG) & Postgraduate (PG) · All Categories (Vulnerable / Low Income))।', 'Higher Education Dept', 'ଉଚ୍ଚଶିକ୍ଷା ବିଭାଗ, ଓଡ଼ିଶା ସରକାର', '', '₹20,000 / year Direct Benefit Transfer (DBT)', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Undergraduate (UG) & Postgraduate (PG) · All Categories (Vulnerable / Low Income)', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-20', '', '', 0, '', '', '', '', '', '## Gopabandhu Sikhya Sahayata Yojana (UG / PG Financial Aid)

- **Department:** Higher Education Dept
- **Benefit Amount:** ₹20,000 / year Direct Benefit Transfer (DBT)
- **Eligible Study Levels:** Undergraduate (UG) & Postgraduate (PG)
- **Eligible Categories:** All Categories (Vulnerable / Low Income)
- **Annual Family Income Limit:** Up to ₹2.50 Lakh/year
- **Application Portal:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '## ଗୋପବନ୍ଧୁ ଶିକ୍ଷା ସହାୟତା ଯୋଜନା

- **ବିଭାଗ:** ଉଚ୍ଚଶିକ୍ଷା ବିଭାଗ, ଓଡ଼ିଶା ସରକାର
- **ବୃତ୍ତି ରାଶି:** ₹20,000 / year Direct Benefit Transfer (DBT)
- **ଯୋଗ୍ୟତା ସ୍ତର:** Undergraduate (UG) & Postgraduate (PG)
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '[]', '[]', '[{"document":"Aadhaar","mandatory":"Yes"},{"document":"Income Certificate","mandatory":"Yes"},{"document":"College Admission Receipt","mandatory":"Yes"},{"document":"Previous Marksheet","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarship.odisha.gov.in/', 'https://scholarship.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_nirman_shramik_education', 'scholarship-nirman-shramik-education', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Odisha State Scholarship Portal', 'Nirman Shramik Kalyan Yojana (Education Assistance for Worker Wards)', 'ନିର୍ମାଣ ଶ୍ରମିକ କଲ୍ୟାଣ ଯୋଜନା (ଶିକ୍ଷା ସହାୟତା)', 'Labour & ESI Dept: ₹2,000 to ₹40,000 / year (B.Tech / Medical / Degree) for Class 9–10, +2, UG, PG & Technical / Medical (Farmer / Construction Worker Family; Income ceiling: Registered OB&OCWWB Construction Worker). Official portal: scholarship.odisha.gov.in.', 'ଶ୍ରମ ଓ କର୍ମଚାରୀ ରାଜ୍ୟ ବୀମା ବିଭାଗ: ₹2,000 to ₹40,000 / year (B.Tech / Medical / Degree) (Class 9–10, +2, UG, PG & Technical / Medical · Farmer / Construction Worker Family)।', 'Labour & ESI Dept', 'ଶ୍ରମ ଓ କର୍ମଚାରୀ ରାଜ୍ୟ ବୀମା ବିଭାଗ', '', '₹2,000 to ₹40,000 / year (B.Tech / Medical / Degree)', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Class 9–10, +2, UG, PG & Technical / Medical · Farmer / Construction Worker Family', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-31', '', '', 0, '', '', '', '', '', '## Nirman Shramik Kalyan Yojana (Education Assistance for Worker Wards)

- **Department:** Labour & ESI Dept
- **Benefit Amount:** ₹2,000 to ₹40,000 / year (B.Tech / Medical / Degree)
- **Eligible Study Levels:** Class 9–10, +2, UG, PG & Technical / Medical
- **Eligible Categories:** Farmer / Construction Worker Family
- **Annual Family Income Limit:** Registered OB&OCWWB Construction Worker
- **Application Portal:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '## ନିର୍ମାଣ ଶ୍ରମିକ କଲ୍ୟାଣ ଯୋଜନା (ଶିକ୍ଷା ସହାୟତା)

- **ବିଭାଗ:** ଶ୍ରମ ଓ କର୍ମଚାରୀ ରାଜ୍ୟ ବୀମା ବିଭାଗ
- **ବୃତ୍ତି ରାଶି:** ₹2,000 to ₹40,000 / year (B.Tech / Medical / Degree)
- **ଯୋଗ୍ୟତା ସ୍ତର:** Class 9–10, +2, UG, PG & Technical / Medical
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '[]', '[]', '[{"document":"Aadhaar","mandatory":"Yes"},{"document":"OB&OCWWB Worker Registration Card","mandatory":"Yes"},{"document":"Previous Marksheet","mandatory":"Yes"},{"document":"Institution Verification","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarship.odisha.gov.in/', 'https://scholarship.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_kalia_chhatra_brutti', 'scholarship-kalia-chhatra-brutti', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Odisha State Scholarship Portal', 'KALIA Chhatra Brutti (Scholarship for Farmers’ Children)', 'କାଳିଆ ଛାତ୍ରବୃତ୍ତି (କୃଷକ ପରିବାରର ପିଲାଙ୍କ ପାଇଁ)', 'Agriculture Dept: 100% Tuition Fee + Hostel & Mess Allowance for Technical / Diploma / ITI / Medical & Professional (Farmer / Construction Worker Family; Income ceiling: Eligible KALIA / CM-KISAN Farmer Beneficiary). Official portal: scholarship.odisha.gov.in.', 'କୃଷି ଓ କୃଷକ ସଶକ୍ତିକରଣ ବିଭାଗ: 100% Tuition Fee + Hostel & Mess Allowance (Technical / Diploma / ITI / Medical & Professional · Farmer / Construction Worker Family)।', 'Agriculture Dept', 'କୃଷି ଓ କୃଷକ ସଶକ୍ତିକରଣ ବିଭାଗ', '', '100% Tuition Fee + Hostel & Mess Allowance', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Technical / Diploma / ITI / Medical & Professional · Farmer / Construction Worker Family', NULL, NULL, 'All', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-25', '', '', 0, '', '', '', '', '', '## KALIA Chhatra Brutti (Scholarship for Farmers’ Children)

- **Department:** Agriculture Dept
- **Benefit Amount:** 100% Tuition Fee + Hostel & Mess Allowance
- **Eligible Study Levels:** Technical / Diploma / ITI / Medical & Professional
- **Eligible Categories:** Farmer / Construction Worker Family
- **Annual Family Income Limit:** Eligible KALIA / CM-KISAN Farmer Beneficiary
- **Application Portal:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '## କାଳିଆ ଛାତ୍ରବୃତ୍ତି (କୃଷକ ପରିବାରର ପିଲାଙ୍କ ପାଇଁ)

- **ବିଭାଗ:** କୃଷି ଓ କୃଷକ ସଶକ୍ତିକରଣ ବିଭାଗ
- **ବୃତ୍ତି ରାଶି:** 100% Tuition Fee + Hostel & Mess Allowance
- **ଯୋଗ୍ୟତା ସ୍ତର:** Technical / Diploma / ITI / Medical & Professional
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '[]', '[]', '[{"document":"Aadhaar","mandatory":"Yes"},{"document":"Parent KALIA / Ration Card","mandatory":"Yes"},{"document":"Admission Letter (Govt. Technical Inst.)","mandatory":"Yes"},{"document":"Previous Marksheet","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarship.odisha.gov.in/', 'https://scholarship.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_sudakshya_girls_stipend', 'scholarship-sudakshya-girls-stipend', 'stax_l1_odisha', 'stax_l2_odisha_edu', '', 'Odisha State Scholarship Portal', 'Sudakshya Technical Stipend for Girl Students (ITI / Polytechnic)', 'ସୁଦକ୍ଷା ବୈଷୟିକ ଛାତ୍ରବୃତ୍ତି (ଛାତ୍ରୀମାନଙ୍କ ପାଇଁ)', 'Skill Dev & Technical Education: ₹1,500/month Hostel + Exam & Book Grant for Technical / Diploma / ITI / Medical (Girl Students; Income ceiling: All Girl Trainees in Govt. ITI / Diploma). Official portal: scholarship.odisha.gov.in.', 'ଦକ୍ଷତା ବିକାଶ ଓ ବୈଷୟିକ ଶିକ୍ଷା ବିଭାଗ: ₹1,500/month Hostel + Exam & Book Grant (Technical / Diploma / ITI / Medical · Girl Students)।', 'Skill Dev & Technical Education', 'ଦକ୍ଷତା ବିକାଶ ଓ ବୈଷୟିକ ଶିକ୍ଷା ବିଭାଗ', '', '₹1,500/month Hostel + Exam & Book Grant', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Technical / Diploma / ITI / Medical · Girl Students', NULL, NULL, 'Female', '[]', NULL, NULL, '', 1, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-18', '', '', 0, '', '', '', '', '', '## Sudakshya Technical Stipend for Girl Students (ITI / Polytechnic)

- **Department:** Skill Dev & Technical Education
- **Benefit Amount:** ₹1,500/month Hostel + Exam & Book Grant
- **Eligible Study Levels:** Technical / Diploma / ITI / Medical
- **Eligible Categories:** Girl Students
- **Annual Family Income Limit:** All Girl Trainees in Govt. ITI / Diploma
- **Application Portal:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '## ସୁଦକ୍ଷା ବୈଷୟିକ ଛାତ୍ରବୃତ୍ତି (ଛାତ୍ରୀମାନଙ୍କ ପାଇଁ)

- **ବିଭାଗ:** ଦକ୍ଷତା ବିକାଶ ଓ ବୈଷୟିକ ଶିକ୍ଷା ବିଭାଗ
- **ବୃତ୍ତି ରାଶି:** ₹1,500/month Hostel + Exam & Book Grant
- **ଯୋଗ୍ୟତା ସ୍ତର:** Technical / Diploma / ITI / Medical
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarship.odisha.gov.in](https://scholarship.odisha.gov.in/)', '[]', '[]', '[{"document":"Aadhaar","mandatory":"Yes"},{"document":"Residence Certificate","mandatory":"Yes"},{"document":"ITI / Polytechnic Enrollment ID","mandatory":"Yes"},{"document":"Previous Marksheet","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarship.odisha.gov.in/', 'https://scholarship.odisha.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO scheme_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, gov_badge, title_en, title_or, summary_en, summary_or, department_en, department_or, scheme_code, benefit_amount_summary, benefit_frequency, dbt_mode, npci_seeding_required, prerequisite_otr_label, prerequisite_otr_url, target_beneficiaries, min_age, max_age, gender_eligibility, allowed_categories_json, max_annual_income, min_qualifying_marks, occupation_tag, odisha_domicile_required, renewal_type, stackable_policy, application_mode, application_start_date, last_date, institute_verification_date, dwo_sanction_date, is_ongoing, helpline_number, grievance_url, track_status_url, cover_image_url, cover_image_caption, article_body_en, article_body_or, benefits_breakdown_json, eligibility_rules_json, required_documents_json, application_steps_json, important_dates_json, faq_items_json, official_apply_url, official_portal_url, guidelines_pdf_url, application_form_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, scheme_status, amendment_note_en, amendment_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_published, views_count, apply_clicks_count, pdf_downloads_count, bookmarks_count, published_at, updated_at) VALUES ('sch_portal_nsp_central_sector_nmms', 'scholarship-nsp-central-sector-nmms', 'stax_l1_central', '', '', 'National Scholarship Portal (NSP)', 'National Scholarship Portal (NSP) — Central Sector & NMMS Scholarship', 'ଜାତୀୟ ବୃତ୍ତି ପୋର୍ଟାଲ୍ (NSP) — କେନ୍ଦ୍ରୀୟ ଓ NMMS ବୃତ୍ତି', 'Ministry of Education (Govt. of India): ₹12,000 / year (NMMS & UG) • ₹20,000 / year (PG) for Class 9–10, +2, UG & PG (All Categories / Minority / Merit; Income ceiling: Up to ₹4.50 Lakh/year (Central Sector) • ₹3.50 Lakh (NMMS)). Official portal: scholarships.gov.in.', 'ଶିକ୍ଷା ମନ୍ତ୍ରଣାଳୟ (ଭାରତ ସରକାର): ₹12,000 / year (NMMS & UG) • ₹20,000 / year (PG) (Class 9–10, +2, UG & PG · All Categories / Minority / Merit)।', 'Ministry of Education (Govt. of India)', 'ଶିକ୍ଷା ମନ୍ତ୍ରଣାଳୟ (ଭାରତ ସରକାର)', '', '₹12,000 / year (NMMS & UG) • ₹20,000 / year (PG)', 'Annual Academic Session', 'Aadhaar-Seeded NPCI Bank Account DBT', 1, '', '', 'Class 9–10, +2, UG & PG · All Categories / Minority / Merit', NULL, NULL, 'All', '[]', NULL, NULL, '', 0, 'Fresh & Renewal', '', 'Online Portal', '', '2026-12-06', '', '', 0, '', '', '', '', '', '## National Scholarship Portal (NSP) — Central Sector & NMMS Scholarship

- **Department:** Ministry of Education (Govt. of India)
- **Benefit Amount:** ₹12,000 / year (NMMS & UG) • ₹20,000 / year (PG)
- **Eligible Study Levels:** Class 9–10, +2, UG & PG
- **Eligible Categories:** All Categories / Minority / Merit
- **Annual Family Income Limit:** Up to ₹4.50 Lakh/year (Central Sector) • ₹3.50 Lakh (NMMS)
- **Application Portal:** [scholarships.gov.in](https://scholarships.gov.in/)', '## ଜାତୀୟ ବୃତ୍ତି ପୋର୍ଟାଲ୍ (NSP) — କେନ୍ଦ୍ରୀୟ ଓ NMMS ବୃତ୍ତି

- **ବିଭାଗ:** ଶିକ୍ଷା ମନ୍ତ୍ରଣାଳୟ (ଭାରତ ସରକାର)
- **ବୃତ୍ତି ରାଶି:** ₹12,000 / year (NMMS & UG) • ₹20,000 / year (PG)
- **ଯୋଗ୍ୟତା ସ୍ତର:** Class 9–10, +2, UG & PG
- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [scholarships.gov.in](https://scholarships.gov.in/)', '[]', '[]', '[{"document":"Aadhaar / OTR ID","mandatory":"Yes"},{"document":"Income Certificate","mandatory":"Yes"},{"document":"Class 12 / NMMS Merit Certificate","mandatory":"Yes"},{"document":"Institution Bonafide","mandatory":"Yes"},{"document":"Bank Passbook NPCI","mandatory":"Yes"}]', '[]', '[]', '[]', 'https://scholarships.gov.in/', 'https://scholarships.gov.in/', '', '', '[]', '[]', 'active', '', '', '', '', '', 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');

INSERT OR IGNORE INTO study_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, resource_type_badge, difficulty_level, high_yield_priority, estimated_read_mins, negative_marking_rule, title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or, exam_board_tag, paper_code, pyq_year, language_medium, cover_image_url, cover_image_caption, article_body_en, article_body_or, syllabus_topics_json, key_facts_table_json, pyq_analysis_json, practice_mcqs_json, reference_links_json, linked_job_ids_json, notes_pdf_url, pyq_pdf_url, answer_key_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, edition_note_en, edition_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_free_access, is_published, views_count, pdf_downloads_count, completions_count, bookmarks_count, published_at, updated_at) VALUES ('study_track_oavs_2026', 'exam-track-oavs-2026-syllabus-pattern-prep', 'stl_l1_teaching_educator', '', '', 'Syllabus & Exam Track', 'Exam-Standard', 'High', 12, 'As per Official Pattern', 'OAVS Teacher & Principal Recruitment 2026 — Official Exam Pattern, Syllabus & Countdown Guide', 'OAVS ଶିକ୍ଷକ ଓ ପ୍ରଧାନଶିକ୍ଷକ ନିଯୁକ୍ତି ୨୦୨୬ — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍', 'OAVS (Govt. of Odisha) · Stage: 25-Day Prep Sprint · Target Exam Date: 2026-12-21', 'OAVS (Govt. of Odisha) · ପର୍ଯ୍ୟାୟ: 25-Day Prep Sprint · ପରୀକ୍ଷା ତାରିଖ: 2026-12-21', 'OAVS (Govt. of Odisha) (OAVS 2026): CBT • 200 Marks • English, Odia, GK, Reasoning & Subject. Eligibility: Graduate + B.Ed / PG + B.Ed. Stage: 25-Day Prep Sprint (Target Date: 2026-12-21).', 'OAVS (Govt. of Odisha) (OAVS 2026) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: CBT • 200 Marks • English, Odia, GK, Reasoning & Subject। ଯୋଗ୍ୟତା: Graduate + B.Ed / PG + B.Ed।', 'OAVS (Govt. of Odisha)', 'OAVS 2026', '2024–2026', 'Bilingual (EN + OR)', '', '', '## OAVS Teacher & Principal Recruitment 2026 (OAVS 2026)

- **Conducting Authority:** OAVS (Govt. of Odisha)
- **Current Stage:** 25-Day Prep Sprint
- **Scheduled / Target Date:** 2026-12-21
- **Minimum Eligibility:** Graduate + B.Ed / PG + B.Ed
- **Exam Pattern Summary:** CBT • 200 Marks • English, Odia, GK, Reasoning & Subject

### Direct Preparation Resources
- [Practice CBT Mock Tests](/mock-tests/?exam=oavs)
- [Browse Study Materials & PYQs](/study-library/?q=OAVS)
- [Exam Strategy Guides](/guides/?category=exam-prep&q=OAVS)', '## OAVS ଶିକ୍ଷକ ଓ ପ୍ରଧାନଶିକ୍ଷକ ନିଯୁକ୍ତି ୨୦୨୬

- **ପରିଚାଳନା ସଂସ୍ଥା:** OAVS (Govt. of Odisha)
- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** 25-Day Prep Sprint
- **ପରୀକ୍ଷା ତାରିଖ:** 2026-12-21
- **ଯୋଗ୍ୟତା:** Graduate + B.Ed / PG + B.Ed
- **ପରୀକ୍ଷା ପଦ୍ଧତି:** CBT • 200 Marks • English, Odia, GK, Reasoning & Subject', '[]', '[]', '[]', '[{"id":"dq1","exam_tag":"OPSC OAS / Odisha GK","question_en":"Which Odisha wetland is Asia’s largest brackish water lagoon and India’s first Ramsar site (1981)?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଆର୍ଦ୍ରଭୂମି ଏସିଆର ବୃହତ୍ତମ ଲୁଣିଆ ହ୍ରଦ ଏବଂ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ (୧୯୮୧)?","options_en":["Bhitarkanika","Chilika Lake","Ansupa Lake","Tampara Lake"],"options_or":["ଭିତରକନିକା","ଚିଲିକା ହ୍ରଦ","ଅଂଶୁପା ହ୍ରଦ","ତାମ୍ପରା ହ୍ରଦ"],"correct_index":1,"explanation_en":"Chilika Lake (spread across Puri, Khordha & Ganjam) was designated India’s first Ramsar site in 1981.","explanation_or":"ପୁରୀ, ଖୋର୍ଦ୍ଧା ଓ ଗଞ୍ଜାମ ଜିଲ୍ଲାରେ ବିସ୍ତୃତ ଚିଲିକା ହ୍ରଦ ୧୯୮୧ରେ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ ଭାବେ ଘୋଷିତ ହୋଇଥିଲା।"},{"id":"dq2","exam_tag":"Indian Polity (OPSC / OSSC)","question_en":"Which Article of the Indian Constitution deals with the establishment of a Public Service Commission for each State (such as OPSC)?","question_or":"ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ପ୍ରତ୍ୟେକ ରାଜ୍ୟ ପାଇଁ ଲୋକସେବା ଆୟୋଗ (ଯେପରିକି OPSC) ଗଠନ ବିଷୟରେ ଉଲ୍ଲେଖ କରେ?","options_en":["Article 280","Article 315","Article 324","Article 352"],"options_or":["ଅନୁଚ୍ଛେଦ ୨୮୦","ଅନୁଚ୍ଛେଦ ୩୧୫","ଅନୁଚ୍ଛେଦ ୩୨୪","ଅନୁଚ୍ଛେଦ ୩୫୨"],"correct_index":1,"explanation_en":"Article 315 provides for Public Service Commissions for the Union (UPSC) and for the States (OPSC).","explanation_or":"ଅନୁଚ୍ଛେଦ ୩୧୫ କେନ୍ଦ୍ର (UPSC) ଏବଂ ରାଜ୍ୟ (OPSC) ପାଇଁ ଲୋକସେବା ଆୟୋଗ ଗଠନର ବ୍ୟବସ୍ଥା କରେ।"},{"id":"dq3","exam_tag":"UGC NET Paper 1","question_en":"In NEP 2020, the existing 10+2 school curricular structure is replaced by which pedagogical framework?","question_or":"ଜାତୀୟ ଶିକ୍ଷା ନୀତି (NEP) ୨୦୨୦ରେ ପୂର୍ବତନ ୧୦+୨ ବିଦ୍ୟାଳୟ ଢାଞ୍ଚା ବଦଳରେ କେଉଁ ଢାଞ୍ଚା ଗ୍ରହଣ କରାଯାଇଛି?","options_en":["5+3+3+4","5+4+3+2","6+3+3+2","4+4+4+3"],"options_or":["୫+୩+୩+୪","୫+୪+୩+୨","୬+୩+୩+୨","୪+୪+୪+୩"],"correct_index":0,"explanation_en":"NEP 2020 introduces the 5+3+3+4 structure: Foundational (5), Preparatory (3), Middle (3), and Secondary (4).","explanation_or":"NEP ୨୦୨୦ରେ ୫+୩+୩+୪ ଢାଞ୍ଚା (ମୌଳିକ, ପ୍ରସ୍ତୁତି, ମଧ୍ୟମ ଓ ମାଧ୍ୟମିକ) ପ୍ରବର୍ତ୍ତନ କରାଯାଇଛି।"}]', '[{"title":"Exams & Admit Cards Hub","url":"/exams/"},{"title":"CBT Mock Tests","url":"/mock-tests/?exam=oavs"},{"title":"Study Library","url":"/study-library/?q=OAVS"}]', '[]', '', '', '', '[]', '[]', '', '', '', '', '', 1, 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO study_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, resource_type_badge, difficulty_level, high_yield_priority, estimated_read_mins, negative_marking_rule, title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or, exam_board_tag, paper_code, pyq_year, language_medium, cover_image_url, cover_image_caption, article_body_en, article_body_or, syllabus_topics_json, key_facts_table_json, pyq_analysis_json, practice_mcqs_json, reference_links_json, linked_job_ids_json, notes_pdf_url, pyq_pdf_url, answer_key_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, edition_note_en, edition_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_free_access, is_published, views_count, pdf_downloads_count, completions_count, bookmarks_count, published_at, updated_at) VALUES ('study_track_opsc_oas', 'exam-track-opsc-oas-syllabus-pattern-prep', 'stl_l1_odisha_state', '', '', 'Syllabus & Exam Track', 'Exam-Standard', 'High', 12, 'As per Official Pattern', 'OPSC Odisha Civil Services (OAS) — Official Exam Pattern, Syllabus & Countdown Guide', 'OPSC ଓଡ଼ିଶା ପ୍ରଶାସନିକ ସେବା (OAS) — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍', 'OPSC · Stage: Notification Out · Target Exam Date: 2027-02-14', 'OPSC · ପର୍ଯ୍ୟାୟ: Notification Out · ପରୀକ୍ଷା ତାରିଖ: 2027-02-14', 'OPSC (OPSC OAS): Prelims (GS + CSAT) • Mains (9 Papers) • Personality Test. Eligibility: Any Graduate (21–38 yrs). Stage: Notification Out (Target Date: 2027-02-14).', 'OPSC (OPSC OAS) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: Prelims (GS + CSAT) • Mains (9 Papers) • Personality Test। ଯୋଗ୍ୟତା: Any Graduate (21–38 yrs)।', 'OPSC', 'OPSC OAS', '2024–2026', 'Bilingual (EN + OR)', '', '', '## OPSC Odisha Civil Services (OAS) (OPSC OAS)

- **Conducting Authority:** OPSC
- **Current Stage:** Notification Out
- **Scheduled / Target Date:** 2027-02-14
- **Minimum Eligibility:** Any Graduate (21–38 yrs)
- **Exam Pattern Summary:** Prelims (GS + CSAT) • Mains (9 Papers) • Personality Test

### Direct Preparation Resources
- [Practice CBT Mock Tests](/mock-tests/?exam=opsc)
- [Browse Study Materials & PYQs](/study-library/?q=OPSC)
- [Exam Strategy Guides](/guides/?category=exam-prep&q=OPSC)', '## OPSC ଓଡ଼ିଶା ପ୍ରଶାସନିକ ସେବା (OAS)

- **ପରିଚାଳନା ସଂସ୍ଥା:** OPSC
- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** Notification Out
- **ପରୀକ୍ଷା ତାରିଖ:** 2027-02-14
- **ଯୋଗ୍ୟତା:** Any Graduate (21–38 yrs)
- **ପରୀକ୍ଷା ପଦ୍ଧତି:** Prelims (GS + CSAT) • Mains (9 Papers) • Personality Test', '[]', '[]', '[]', '[{"id":"dq1","exam_tag":"OPSC OAS / Odisha GK","question_en":"Which Odisha wetland is Asia’s largest brackish water lagoon and India’s first Ramsar site (1981)?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଆର୍ଦ୍ରଭୂମି ଏସିଆର ବୃହତ୍ତମ ଲୁଣିଆ ହ୍ରଦ ଏବଂ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ (୧୯୮୧)?","options_en":["Bhitarkanika","Chilika Lake","Ansupa Lake","Tampara Lake"],"options_or":["ଭିତରକନିକା","ଚିଲିକା ହ୍ରଦ","ଅଂଶୁପା ହ୍ରଦ","ତାମ୍ପରା ହ୍ରଦ"],"correct_index":1,"explanation_en":"Chilika Lake (spread across Puri, Khordha & Ganjam) was designated India’s first Ramsar site in 1981.","explanation_or":"ପୁରୀ, ଖୋର୍ଦ୍ଧା ଓ ଗଞ୍ଜାମ ଜିଲ୍ଲାରେ ବିସ୍ତୃତ ଚିଲିକା ହ୍ରଦ ୧୯୮୧ରେ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ ଭାବେ ଘୋଷିତ ହୋଇଥିଲା।"},{"id":"dq2","exam_tag":"Indian Polity (OPSC / OSSC)","question_en":"Which Article of the Indian Constitution deals with the establishment of a Public Service Commission for each State (such as OPSC)?","question_or":"ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ପ୍ରତ୍ୟେକ ରାଜ୍ୟ ପାଇଁ ଲୋକସେବା ଆୟୋଗ (ଯେପରିକି OPSC) ଗଠନ ବିଷୟରେ ଉଲ୍ଲେଖ କରେ?","options_en":["Article 280","Article 315","Article 324","Article 352"],"options_or":["ଅନୁଚ୍ଛେଦ ୨୮୦","ଅନୁଚ୍ଛେଦ ୩୧୫","ଅନୁଚ୍ଛେଦ ୩୨୪","ଅନୁଚ୍ଛେଦ ୩୫୨"],"correct_index":1,"explanation_en":"Article 315 provides for Public Service Commissions for the Union (UPSC) and for the States (OPSC).","explanation_or":"ଅନୁଚ୍ଛେଦ ୩୧୫ କେନ୍ଦ୍ର (UPSC) ଏବଂ ରାଜ୍ୟ (OPSC) ପାଇଁ ଲୋକସେବା ଆୟୋଗ ଗଠନର ବ୍ୟବସ୍ଥା କରେ।"},{"id":"dq3","exam_tag":"UGC NET Paper 1","question_en":"In NEP 2020, the existing 10+2 school curricular structure is replaced by which pedagogical framework?","question_or":"ଜାତୀୟ ଶିକ୍ଷା ନୀତି (NEP) ୨୦୨୦ରେ ପୂର୍ବତନ ୧୦+୨ ବିଦ୍ୟାଳୟ ଢାଞ୍ଚା ବଦଳରେ କେଉଁ ଢାଞ୍ଚା ଗ୍ରହଣ କରାଯାଇଛି?","options_en":["5+3+3+4","5+4+3+2","6+3+3+2","4+4+4+3"],"options_or":["୫+୩+୩+୪","୫+୪+୩+୨","୬+୩+୩+୨","୪+୪+୪+୩"],"correct_index":0,"explanation_en":"NEP 2020 introduces the 5+3+3+4 structure: Foundational (5), Preparatory (3), Middle (3), and Secondary (4).","explanation_or":"NEP ୨୦୨୦ରେ ୫+୩+୩+୪ ଢାଞ୍ଚା (ମୌଳିକ, ପ୍ରସ୍ତୁତି, ମଧ୍ୟମ ଓ ମାଧ୍ୟମିକ) ପ୍ରବର୍ତ୍ତନ କରାଯାଇଛି।"}]', '[{"title":"Exams & Admit Cards Hub","url":"/exams/"},{"title":"CBT Mock Tests","url":"/mock-tests/?exam=opsc"},{"title":"Study Library","url":"/study-library/?q=OPSC"}]', '[]', '', '', '', '[]', '[]', '', '', '', '', '', 1, 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO study_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, resource_type_badge, difficulty_level, high_yield_priority, estimated_read_mins, negative_marking_rule, title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or, exam_board_tag, paper_code, pyq_year, language_medium, cover_image_url, cover_image_caption, article_body_en, article_body_or, syllabus_topics_json, key_facts_table_json, pyq_analysis_json, practice_mcqs_json, reference_links_json, linked_job_ids_json, notes_pdf_url, pyq_pdf_url, answer_key_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, edition_note_en, edition_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_free_access, is_published, views_count, pdf_downloads_count, completions_count, bookmarks_count, published_at, updated_at) VALUES ('study_track_ossc_cgl', 'exam-track-ossc-cgl-syllabus-pattern-prep', 'stl_l1_odisha_state', '', '', 'Syllabus & Exam Track', 'Exam-Standard', 'High', 12, '0.25 Marks', 'OSSC Combined Graduate Level (CGLRE) — Official Exam Pattern, Syllabus & Countdown Guide', 'OSSC କମ୍ବାଇଣ୍ଡ୍ ଗ୍ରାଜୁଏଟ୍ ଲେଭଲ୍ (CGL) — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍', 'OSSC · Stage: Exam City / Admit Card · Target Exam Date: 2026-12-13', 'OSSC · ପର୍ଯ୍ୟାୟ: Exam City / Admit Card · ପରୀକ୍ଷା ତାରିଖ: 2026-12-13', 'OSSC (OSSC CGL): Prelims (150 Marks, -0.25) • Mains (Odia, English, Maths, GK). Eligibility: Graduate + Computer Knowledge. Stage: Exam City / Admit Card (Target Date: 2026-12-13).', 'OSSC (OSSC CGL) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: Prelims (150 Marks, -0.25) • Mains (Odia, English, Maths, GK)। ଯୋଗ୍ୟତା: Graduate + Computer Knowledge।', 'OSSC', 'OSSC CGL', '2024–2026', 'Bilingual (EN + OR)', '', '', '## OSSC Combined Graduate Level (CGLRE) (OSSC CGL)

- **Conducting Authority:** OSSC
- **Current Stage:** Exam City / Admit Card
- **Scheduled / Target Date:** 2026-12-13
- **Minimum Eligibility:** Graduate + Computer Knowledge
- **Exam Pattern Summary:** Prelims (150 Marks, -0.25) • Mains (Odia, English, Maths, GK)

### Direct Preparation Resources
- [Practice CBT Mock Tests](/mock-tests/?exam=ossc)
- [Browse Study Materials & PYQs](/study-library/?q=OSSC)
- [Exam Strategy Guides](/guides/?category=exam-prep&q=OSSC)', '## OSSC କମ୍ବାଇଣ୍ଡ୍ ଗ୍ରାଜୁଏଟ୍ ଲେଭଲ୍ (CGL)

- **ପରିଚାଳନା ସଂସ୍ଥା:** OSSC
- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** Exam City / Admit Card
- **ପରୀକ୍ଷା ତାରିଖ:** 2026-12-13
- **ଯୋଗ୍ୟତା:** Graduate + Computer Knowledge
- **ପରୀକ୍ଷା ପଦ୍ଧତି:** Prelims (150 Marks, -0.25) • Mains (Odia, English, Maths, GK)', '[]', '[]', '[]', '[{"id":"dq1","exam_tag":"OPSC OAS / Odisha GK","question_en":"Which Odisha wetland is Asia’s largest brackish water lagoon and India’s first Ramsar site (1981)?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଆର୍ଦ୍ରଭୂମି ଏସିଆର ବୃହତ୍ତମ ଲୁଣିଆ ହ୍ରଦ ଏବଂ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ (୧୯୮୧)?","options_en":["Bhitarkanika","Chilika Lake","Ansupa Lake","Tampara Lake"],"options_or":["ଭିତରକନିକା","ଚିଲିକା ହ୍ରଦ","ଅଂଶୁପା ହ୍ରଦ","ତାମ୍ପରା ହ୍ରଦ"],"correct_index":1,"explanation_en":"Chilika Lake (spread across Puri, Khordha & Ganjam) was designated India’s first Ramsar site in 1981.","explanation_or":"ପୁରୀ, ଖୋର୍ଦ୍ଧା ଓ ଗଞ୍ଜାମ ଜିଲ୍ଲାରେ ବିସ୍ତୃତ ଚିଲିକା ହ୍ରଦ ୧୯୮୧ରେ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ ଭାବେ ଘୋଷିତ ହୋଇଥିଲା।"},{"id":"dq2","exam_tag":"Indian Polity (OPSC / OSSC)","question_en":"Which Article of the Indian Constitution deals with the establishment of a Public Service Commission for each State (such as OPSC)?","question_or":"ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ପ୍ରତ୍ୟେକ ରାଜ୍ୟ ପାଇଁ ଲୋକସେବା ଆୟୋଗ (ଯେପରିକି OPSC) ଗଠନ ବିଷୟରେ ଉଲ୍ଲେଖ କରେ?","options_en":["Article 280","Article 315","Article 324","Article 352"],"options_or":["ଅନୁଚ୍ଛେଦ ୨୮୦","ଅନୁଚ୍ଛେଦ ୩୧୫","ଅନୁଚ୍ଛେଦ ୩୨୪","ଅନୁଚ୍ଛେଦ ୩୫୨"],"correct_index":1,"explanation_en":"Article 315 provides for Public Service Commissions for the Union (UPSC) and for the States (OPSC).","explanation_or":"ଅନୁଚ୍ଛେଦ ୩୧୫ କେନ୍ଦ୍ର (UPSC) ଏବଂ ରାଜ୍ୟ (OPSC) ପାଇଁ ଲୋକସେବା ଆୟୋଗ ଗଠନର ବ୍ୟବସ୍ଥା କରେ।"},{"id":"dq3","exam_tag":"UGC NET Paper 1","question_en":"In NEP 2020, the existing 10+2 school curricular structure is replaced by which pedagogical framework?","question_or":"ଜାତୀୟ ଶିକ୍ଷା ନୀତି (NEP) ୨୦୨୦ରେ ପୂର୍ବତନ ୧୦+୨ ବିଦ୍ୟାଳୟ ଢାଞ୍ଚା ବଦଳରେ କେଉଁ ଢାଞ୍ଚା ଗ୍ରହଣ କରାଯାଇଛି?","options_en":["5+3+3+4","5+4+3+2","6+3+3+2","4+4+4+3"],"options_or":["୫+୩+୩+୪","୫+୪+୩+୨","୬+୩+୩+୨","୪+୪+୪+୩"],"correct_index":0,"explanation_en":"NEP 2020 introduces the 5+3+3+4 structure: Foundational (5), Preparatory (3), Middle (3), and Secondary (4).","explanation_or":"NEP ୨୦୨୦ରେ ୫+୩+୩+୪ ଢାଞ୍ଚା (ମୌଳିକ, ପ୍ରସ୍ତୁତି, ମଧ୍ୟମ ଓ ମାଧ୍ୟମିକ) ପ୍ରବର୍ତ୍ତନ କରାଯାଇଛି।"}]', '[{"title":"Exams & Admit Cards Hub","url":"/exams/"},{"title":"CBT Mock Tests","url":"/mock-tests/?exam=ossc"},{"title":"Study Library","url":"/study-library/?q=OSSC"}]', '[]', '', '', '', '[]', '[]', '', '', '', '', '', 1, 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO study_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, resource_type_badge, difficulty_level, high_yield_priority, estimated_read_mins, negative_marking_rule, title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or, exam_board_tag, paper_code, pyq_year, language_medium, cover_image_url, cover_image_caption, article_body_en, article_body_or, syllabus_topics_json, key_facts_table_json, pyq_analysis_json, practice_mcqs_json, reference_links_json, linked_job_ids_json, notes_pdf_url, pyq_pdf_url, answer_key_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, edition_note_en, edition_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_free_access, is_published, views_count, pdf_downloads_count, completions_count, bookmarks_count, published_at, updated_at) VALUES ('study_track_osssc_ri_peo', 'exam-track-osssc-ri-peo-syllabus-pattern-prep', 'stl_l1_odisha_state', '', '', 'Syllabus & Exam Track', 'Exam-Standard', 'High', 12, 'As per Official Pattern', 'OSSSC Combined RI, ARI, Amin, ICDS & PEO — Official Exam Pattern, Syllabus & Countdown Guide', 'OSSSC RI, ARI, ଅମିନ୍ ଓ PEO ପରୀକ୍ଷା — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍', 'OSSSC · Stage: Mock Series · Target Exam Date: 2027-01-18', 'OSSSC · ପର୍ଯ୍ୟାୟ: Mock Series · ପରୀକ୍ଷା ତାରିଖ: 2027-01-18', 'OSSSC (OSSSC RI / ARI / Amin / PEO): CBT Prelims (100 Marks) • Mains (180 Marks) • Skill Test. Eligibility: +2 / Graduate + Computer. Stage: Mock Series (Target Date: 2027-01-18).', 'OSSSC (OSSSC RI / ARI / Amin / PEO) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: CBT Prelims (100 Marks) • Mains (180 Marks) • Skill Test। ଯୋଗ୍ୟତା: +2 / Graduate + Computer।', 'OSSSC', 'OSSSC RI / ARI / Amin / PEO', '2024–2026', 'Bilingual (EN + OR)', '', '', '## OSSSC Combined RI, ARI, Amin, ICDS & PEO (OSSSC RI / ARI / Amin / PEO)

- **Conducting Authority:** OSSSC
- **Current Stage:** Mock Series
- **Scheduled / Target Date:** 2027-01-18
- **Minimum Eligibility:** +2 / Graduate + Computer
- **Exam Pattern Summary:** CBT Prelims (100 Marks) • Mains (180 Marks) • Skill Test

### Direct Preparation Resources
- [Practice CBT Mock Tests](/mock-tests/?exam=osssc)
- [Browse Study Materials & PYQs](/study-library/?q=OSSSC)
- [Exam Strategy Guides](/guides/?category=exam-prep&q=OSSSC)', '## OSSSC RI, ARI, ଅମିନ୍ ଓ PEO ପରୀକ୍ଷା

- **ପରିଚାଳନା ସଂସ୍ଥା:** OSSSC
- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** Mock Series
- **ପରୀକ୍ଷା ତାରିଖ:** 2027-01-18
- **ଯୋଗ୍ୟତା:** +2 / Graduate + Computer
- **ପରୀକ୍ଷା ପଦ୍ଧତି:** CBT Prelims (100 Marks) • Mains (180 Marks) • Skill Test', '[]', '[]', '[]', '[{"id":"dq1","exam_tag":"OPSC OAS / Odisha GK","question_en":"Which Odisha wetland is Asia’s largest brackish water lagoon and India’s first Ramsar site (1981)?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଆର୍ଦ୍ରଭୂମି ଏସିଆର ବୃହତ୍ତମ ଲୁଣିଆ ହ୍ରଦ ଏବଂ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ (୧୯୮୧)?","options_en":["Bhitarkanika","Chilika Lake","Ansupa Lake","Tampara Lake"],"options_or":["ଭିତରକନିକା","ଚିଲିକା ହ୍ରଦ","ଅଂଶୁପା ହ୍ରଦ","ତାମ୍ପରା ହ୍ରଦ"],"correct_index":1,"explanation_en":"Chilika Lake (spread across Puri, Khordha & Ganjam) was designated India’s first Ramsar site in 1981.","explanation_or":"ପୁରୀ, ଖୋର୍ଦ୍ଧା ଓ ଗଞ୍ଜାମ ଜିଲ୍ଲାରେ ବିସ୍ତୃତ ଚିଲିକା ହ୍ରଦ ୧୯୮୧ରେ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ ଭାବେ ଘୋଷିତ ହୋଇଥିଲା।"},{"id":"dq2","exam_tag":"Indian Polity (OPSC / OSSC)","question_en":"Which Article of the Indian Constitution deals with the establishment of a Public Service Commission for each State (such as OPSC)?","question_or":"ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ପ୍ରତ୍ୟେକ ରାଜ୍ୟ ପାଇଁ ଲୋକସେବା ଆୟୋଗ (ଯେପରିକି OPSC) ଗଠନ ବିଷୟରେ ଉଲ୍ଲେଖ କରେ?","options_en":["Article 280","Article 315","Article 324","Article 352"],"options_or":["ଅନୁଚ୍ଛେଦ ୨୮୦","ଅନୁଚ୍ଛେଦ ୩୧୫","ଅନୁଚ୍ଛେଦ ୩୨୪","ଅନୁଚ୍ଛେଦ ୩୫୨"],"correct_index":1,"explanation_en":"Article 315 provides for Public Service Commissions for the Union (UPSC) and for the States (OPSC).","explanation_or":"ଅନୁଚ୍ଛେଦ ୩୧୫ କେନ୍ଦ୍ର (UPSC) ଏବଂ ରାଜ୍ୟ (OPSC) ପାଇଁ ଲୋକସେବା ଆୟୋଗ ଗଠନର ବ୍ୟବସ୍ଥା କରେ।"},{"id":"dq3","exam_tag":"UGC NET Paper 1","question_en":"In NEP 2020, the existing 10+2 school curricular structure is replaced by which pedagogical framework?","question_or":"ଜାତୀୟ ଶିକ୍ଷା ନୀତି (NEP) ୨୦୨୦ରେ ପୂର୍ବତନ ୧୦+୨ ବିଦ୍ୟାଳୟ ଢାଞ୍ଚା ବଦଳରେ କେଉଁ ଢାଞ୍ଚା ଗ୍ରହଣ କରାଯାଇଛି?","options_en":["5+3+3+4","5+4+3+2","6+3+3+2","4+4+4+3"],"options_or":["୫+୩+୩+୪","୫+୪+୩+୨","୬+୩+୩+୨","୪+୪+୪+୩"],"correct_index":0,"explanation_en":"NEP 2020 introduces the 5+3+3+4 structure: Foundational (5), Preparatory (3), Middle (3), and Secondary (4).","explanation_or":"NEP ୨୦୨୦ରେ ୫+୩+୩+୪ ଢାଞ୍ଚା (ମୌଳିକ, ପ୍ରସ୍ତୁତି, ମଧ୍ୟମ ଓ ମାଧ୍ୟମିକ) ପ୍ରବର୍ତ୍ତନ କରାଯାଇଛି।"}]', '[{"title":"Exams & Admit Cards Hub","url":"/exams/"},{"title":"CBT Mock Tests","url":"/mock-tests/?exam=osssc"},{"title":"Study Library","url":"/study-library/?q=OSSSC"}]', '[]', '', '', '', '[]', '[]', '', '', '', '', '', 1, 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO study_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, resource_type_badge, difficulty_level, high_yield_priority, estimated_read_mins, negative_marking_rule, title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or, exam_board_tag, paper_code, pyq_year, language_medium, cover_image_url, cover_image_caption, article_body_en, article_body_or, syllabus_topics_json, key_facts_table_json, pyq_analysis_json, practice_mcqs_json, reference_links_json, linked_job_ids_json, notes_pdf_url, pyq_pdf_url, answer_key_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, edition_note_en, edition_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_free_access, is_published, views_count, pdf_downloads_count, completions_count, bookmarks_count, published_at, updated_at) VALUES ('study_track_otet_osstet', 'exam-track-otet-osstet-syllabus-pattern-prep', 'stl_l1_teaching_educator', '', '', 'Syllabus & Exam Track', 'Exam-Standard', 'High', 12, 'None', 'OTET & OSSTET Teacher Eligibility Test — Official Exam Pattern, Syllabus & Countdown Guide', 'OTET ଓ OSSTET ଶିକ୍ଷକ ଯୋଗ୍ୟତା ପରୀକ୍ଷା — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍', 'BSE Odisha · Stage: Syllabus & PYQ · Target Exam Date: 2027-01-25', 'BSE Odisha · ପର୍ଯ୍ୟାୟ: Syllabus & PYQ · ପରୀକ୍ଷା ତାରିଖ: 2027-01-25', 'BSE Odisha (OTET / OSSTET): 150 MCQs • 150 Mins • No Negative Marking • CDP, Odia, Eng, Subject. Eligibility: +2 + D.El.Ed / Graduate + B.Ed. Stage: Syllabus & PYQ (Target Date: 2027-01-25).', 'BSE Odisha (OTET / OSSTET) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: 150 MCQs • 150 Mins • No Negative Marking • CDP, Odia, Eng, Subject। ଯୋଗ୍ୟତା: +2 + D.El.Ed / Graduate + B.Ed।', 'BSE Odisha', 'OTET / OSSTET', '2024–2026', 'Bilingual (EN + OR)', '', '', '## OTET & OSSTET Teacher Eligibility Test (OTET / OSSTET)

- **Conducting Authority:** BSE Odisha
- **Current Stage:** Syllabus & PYQ
- **Scheduled / Target Date:** 2027-01-25
- **Minimum Eligibility:** +2 + D.El.Ed / Graduate + B.Ed
- **Exam Pattern Summary:** 150 MCQs • 150 Mins • No Negative Marking • CDP, Odia, Eng, Subject

### Direct Preparation Resources
- [Practice CBT Mock Tests](/mock-tests/?exam=otet)
- [Browse Study Materials & PYQs](/study-library/?q=OTET)
- [Exam Strategy Guides](/guides/?category=exam-prep&q=OTET)', '## OTET ଓ OSSTET ଶିକ୍ଷକ ଯୋଗ୍ୟତା ପରୀକ୍ଷା

- **ପରିଚାଳନା ସଂସ୍ଥା:** BSE Odisha
- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** Syllabus & PYQ
- **ପରୀକ୍ଷା ତାରିଖ:** 2027-01-25
- **ଯୋଗ୍ୟତା:** +2 + D.El.Ed / Graduate + B.Ed
- **ପରୀକ୍ଷା ପଦ୍ଧତି:** 150 MCQs • 150 Mins • No Negative Marking • CDP, Odia, Eng, Subject', '[]', '[]', '[]', '[{"id":"dq1","exam_tag":"OPSC OAS / Odisha GK","question_en":"Which Odisha wetland is Asia’s largest brackish water lagoon and India’s first Ramsar site (1981)?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଆର୍ଦ୍ରଭୂମି ଏସିଆର ବୃହତ୍ତମ ଲୁଣିଆ ହ୍ରଦ ଏବଂ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ (୧୯୮୧)?","options_en":["Bhitarkanika","Chilika Lake","Ansupa Lake","Tampara Lake"],"options_or":["ଭିତରକନିକା","ଚିଲିକା ହ୍ରଦ","ଅଂଶୁପା ହ୍ରଦ","ତାମ୍ପରା ହ୍ରଦ"],"correct_index":1,"explanation_en":"Chilika Lake (spread across Puri, Khordha & Ganjam) was designated India’s first Ramsar site in 1981.","explanation_or":"ପୁରୀ, ଖୋର୍ଦ୍ଧା ଓ ଗଞ୍ଜାମ ଜିଲ୍ଲାରେ ବିସ୍ତୃତ ଚିଲିକା ହ୍ରଦ ୧୯୮୧ରେ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ ଭାବେ ଘୋଷିତ ହୋଇଥିଲା।"},{"id":"dq2","exam_tag":"Indian Polity (OPSC / OSSC)","question_en":"Which Article of the Indian Constitution deals with the establishment of a Public Service Commission for each State (such as OPSC)?","question_or":"ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ପ୍ରତ୍ୟେକ ରାଜ୍ୟ ପାଇଁ ଲୋକସେବା ଆୟୋଗ (ଯେପରିକି OPSC) ଗଠନ ବିଷୟରେ ଉଲ୍ଲେଖ କରେ?","options_en":["Article 280","Article 315","Article 324","Article 352"],"options_or":["ଅନୁଚ୍ଛେଦ ୨୮୦","ଅନୁଚ୍ଛେଦ ୩୧୫","ଅନୁଚ୍ଛେଦ ୩୨୪","ଅନୁଚ୍ଛେଦ ୩୫୨"],"correct_index":1,"explanation_en":"Article 315 provides for Public Service Commissions for the Union (UPSC) and for the States (OPSC).","explanation_or":"ଅନୁଚ୍ଛେଦ ୩୧୫ କେନ୍ଦ୍ର (UPSC) ଏବଂ ରାଜ୍ୟ (OPSC) ପାଇଁ ଲୋକସେବା ଆୟୋଗ ଗଠନର ବ୍ୟବସ୍ଥା କରେ।"},{"id":"dq3","exam_tag":"UGC NET Paper 1","question_en":"In NEP 2020, the existing 10+2 school curricular structure is replaced by which pedagogical framework?","question_or":"ଜାତୀୟ ଶିକ୍ଷା ନୀତି (NEP) ୨୦୨୦ରେ ପୂର୍ବତନ ୧୦+୨ ବିଦ୍ୟାଳୟ ଢାଞ୍ଚା ବଦଳରେ କେଉଁ ଢାଞ୍ଚା ଗ୍ରହଣ କରାଯାଇଛି?","options_en":["5+3+3+4","5+4+3+2","6+3+3+2","4+4+4+3"],"options_or":["୫+୩+୩+୪","୫+୪+୩+୨","୬+୩+୩+୨","୪+୪+୪+୩"],"correct_index":0,"explanation_en":"NEP 2020 introduces the 5+3+3+4 structure: Foundational (5), Preparatory (3), Middle (3), and Secondary (4).","explanation_or":"NEP ୨୦୨୦ରେ ୫+୩+୩+୪ ଢାଞ୍ଚା (ମୌଳିକ, ପ୍ରସ୍ତୁତି, ମଧ୍ୟମ ଓ ମାଧ୍ୟମିକ) ପ୍ରବର୍ତ୍ତନ କରାଯାଇଛି।"}]', '[{"title":"Exams & Admit Cards Hub","url":"/exams/"},{"title":"CBT Mock Tests","url":"/mock-tests/?exam=otet"},{"title":"Study Library","url":"/study-library/?q=OTET"}]', '[]', '', '', '', '[]', '[]', '', '', '', '', '', 1, 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO study_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, resource_type_badge, difficulty_level, high_yield_priority, estimated_read_mins, negative_marking_rule, title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or, exam_board_tag, paper_code, pyq_year, language_medium, cover_image_url, cover_image_caption, article_body_en, article_body_or, syllabus_topics_json, key_facts_table_json, pyq_analysis_json, practice_mcqs_json, reference_links_json, linked_job_ids_json, notes_pdf_url, pyq_pdf_url, answer_key_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, edition_note_en, edition_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_free_access, is_published, views_count, pdf_downloads_count, completions_count, bookmarks_count, published_at, updated_at) VALUES ('study_track_ugc_net_dec_2026', 'exam-track-ugc-net-dec-2026-syllabus-pattern-prep', 'stl_l1_central_exams', '', '', 'Syllabus & Exam Track', 'Exam-Standard', 'High', 12, 'None', 'NTA UGC NET / JRF December 2026 — Official Exam Pattern, Syllabus & Countdown Guide', 'NTA UGC NET / JRF ଡିସେମ୍ବର ୨୦୨୬ — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍', 'NTA · Stage: Exam City / Admit Card · Target Exam Date: 2026-12-28', 'NTA · ପର୍ଯ୍ୟାୟ: Exam City / Admit Card · ପରୀକ୍ଷା ତାରିଖ: 2026-12-28', 'NTA (UGC NET Dec 2026): CBT • Paper 1 (50 Qs) + Paper 2 (100 Qs) • 3 Hours • No Negative. Eligibility: Master’s Degree (55% / 50% Reserved). Stage: Exam City / Admit Card (Target Date: 2026-12-28).', 'NTA (UGC NET Dec 2026) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: CBT • Paper 1 (50 Qs) + Paper 2 (100 Qs) • 3 Hours • No Negative। ଯୋଗ୍ୟତା: Master’s Degree (55% / 50% Reserved)।', 'NTA', 'UGC NET Dec 2026', '2024–2026', 'Bilingual (EN + OR)', '', '', '## NTA UGC NET / JRF December 2026 (UGC NET Dec 2026)

- **Conducting Authority:** NTA
- **Current Stage:** Exam City / Admit Card
- **Scheduled / Target Date:** 2026-12-28
- **Minimum Eligibility:** Master’s Degree (55% / 50% Reserved)
- **Exam Pattern Summary:** CBT • Paper 1 (50 Qs) + Paper 2 (100 Qs) • 3 Hours • No Negative

### Direct Preparation Resources
- [Practice CBT Mock Tests](/mock-tests/?exam=ugc-net)
- [Browse Study Materials & PYQs](/study-library/?q=UGC+NET)
- [Exam Strategy Guides](/guides/?category=exam-prep&q=UGC+NET)', '## NTA UGC NET / JRF ଡିସେମ୍ବର ୨୦୨୬

- **ପରିଚାଳନା ସଂସ୍ଥା:** NTA
- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** Exam City / Admit Card
- **ପରୀକ୍ଷା ତାରିଖ:** 2026-12-28
- **ଯୋଗ୍ୟତା:** Master’s Degree (55% / 50% Reserved)
- **ପରୀକ୍ଷା ପଦ୍ଧତି:** CBT • Paper 1 (50 Qs) + Paper 2 (100 Qs) • 3 Hours • No Negative', '[]', '[]', '[]', '[{"id":"dq1","exam_tag":"OPSC OAS / Odisha GK","question_en":"Which Odisha wetland is Asia’s largest brackish water lagoon and India’s first Ramsar site (1981)?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଆର୍ଦ୍ରଭୂମି ଏସିଆର ବୃହତ୍ତମ ଲୁଣିଆ ହ୍ରଦ ଏବଂ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ (୧୯୮୧)?","options_en":["Bhitarkanika","Chilika Lake","Ansupa Lake","Tampara Lake"],"options_or":["ଭିତରକନିକା","ଚିଲିକା ହ୍ରଦ","ଅଂଶୁପା ହ୍ରଦ","ତାମ୍ପରା ହ୍ରଦ"],"correct_index":1,"explanation_en":"Chilika Lake (spread across Puri, Khordha & Ganjam) was designated India’s first Ramsar site in 1981.","explanation_or":"ପୁରୀ, ଖୋର୍ଦ୍ଧା ଓ ଗଞ୍ଜାମ ଜିଲ୍ଲାରେ ବିସ୍ତୃତ ଚିଲିକା ହ୍ରଦ ୧୯୮୧ରେ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ ଭାବେ ଘୋଷିତ ହୋଇଥିଲା।"},{"id":"dq2","exam_tag":"Indian Polity (OPSC / OSSC)","question_en":"Which Article of the Indian Constitution deals with the establishment of a Public Service Commission for each State (such as OPSC)?","question_or":"ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ପ୍ରତ୍ୟେକ ରାଜ୍ୟ ପାଇଁ ଲୋକସେବା ଆୟୋଗ (ଯେପରିକି OPSC) ଗଠନ ବିଷୟରେ ଉଲ୍ଲେଖ କରେ?","options_en":["Article 280","Article 315","Article 324","Article 352"],"options_or":["ଅନୁଚ୍ଛେଦ ୨୮୦","ଅନୁଚ୍ଛେଦ ୩୧୫","ଅନୁଚ୍ଛେଦ ୩୨୪","ଅନୁଚ୍ଛେଦ ୩୫୨"],"correct_index":1,"explanation_en":"Article 315 provides for Public Service Commissions for the Union (UPSC) and for the States (OPSC).","explanation_or":"ଅନୁଚ୍ଛେଦ ୩୧୫ କେନ୍ଦ୍ର (UPSC) ଏବଂ ରାଜ୍ୟ (OPSC) ପାଇଁ ଲୋକସେବା ଆୟୋଗ ଗଠନର ବ୍ୟବସ୍ଥା କରେ।"},{"id":"dq3","exam_tag":"UGC NET Paper 1","question_en":"In NEP 2020, the existing 10+2 school curricular structure is replaced by which pedagogical framework?","question_or":"ଜାତୀୟ ଶିକ୍ଷା ନୀତି (NEP) ୨୦୨୦ରେ ପୂର୍ବତନ ୧୦+୨ ବିଦ୍ୟାଳୟ ଢାଞ୍ଚା ବଦଳରେ କେଉଁ ଢାଞ୍ଚା ଗ୍ରହଣ କରାଯାଇଛି?","options_en":["5+3+3+4","5+4+3+2","6+3+3+2","4+4+4+3"],"options_or":["୫+୩+୩+୪","୫+୪+୩+୨","୬+୩+୩+୨","୪+୪+୪+୩"],"correct_index":0,"explanation_en":"NEP 2020 introduces the 5+3+3+4 structure: Foundational (5), Preparatory (3), Middle (3), and Secondary (4).","explanation_or":"NEP ୨୦୨୦ରେ ୫+୩+୩+୪ ଢାଞ୍ଚା (ମୌଳିକ, ପ୍ରସ୍ତୁତି, ମଧ୍ୟମ ଓ ମାଧ୍ୟମିକ) ପ୍ରବର୍ତ୍ତନ କରାଯାଇଛି।"}]', '[{"title":"Exams & Admit Cards Hub","url":"/exams/"},{"title":"CBT Mock Tests","url":"/mock-tests/?exam=ugc-net"},{"title":"Study Library","url":"/study-library/?q=UGC+NET"}]', '[]', '', '', '', '[]', '[]', '', '', '', '', '', 1, 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO study_articles (id, slug, category_l1_id, category_l2_id, category_l3_id, resource_type_badge, difficulty_level, high_yield_priority, estimated_read_mins, negative_marking_rule, title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or, exam_board_tag, paper_code, pyq_year, language_medium, cover_image_url, cover_image_caption, article_body_en, article_body_or, syllabus_topics_json, key_facts_table_json, pyq_analysis_json, practice_mcqs_json, reference_links_json, linked_job_ids_json, notes_pdf_url, pyq_pdf_url, answer_key_pdf_url, pdf_index_bookmarks_json, extra_attachments_json, edition_note_en, edition_note_or, scheduled_publish_at, preview_token, preview_expires_at, is_featured, is_free_access, is_published, views_count, pdf_downloads_count, completions_count, bookmarks_count, published_at, updated_at) VALUES ('study_track_ssc_banking_rrb', 'exam-track-ssc-banking-rrb-syllabus-pattern-prep', 'stl_l1_central_exams', '', '', 'Syllabus & Exam Track', 'Exam-Standard', 'High', 12, 'As per Official Pattern', 'SSC CGL/CHSL, IBPS PO/Clerk & RRB NTPC — Official Exam Pattern, Syllabus & Countdown Guide', 'SSC, ବ୍ୟାଙ୍କିଙ୍ଗ୍ (IBPS/SBI) ଓ ରେଳବାଇ (RRB) — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍', 'SSC / IBPS / RRB · Stage: Mock Series · Target Exam Date: 2027-02-05', 'SSC / IBPS / RRB · ପର୍ଯ୍ୟାୟ: Mock Series · ପରୀକ୍ଷା ତାରିଖ: 2027-02-05', 'SSC / IBPS / RRB (SSC / Banking / RRB): Tier-1 & Tier-2 CBT • Quant, Reasoning, English, GA & Computer. Eligibility: +2 / Graduate. Stage: Mock Series (Target Date: 2027-02-05).', 'SSC / IBPS / RRB (SSC / Banking / RRB) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: Tier-1 & Tier-2 CBT • Quant, Reasoning, English, GA & Computer। ଯୋଗ୍ୟତା: +2 / Graduate।', 'SSC / IBPS / RRB', 'SSC / Banking / RRB', '2024–2026', 'Bilingual (EN + OR)', '', '', '## SSC CGL/CHSL, IBPS PO/Clerk & RRB NTPC (SSC / Banking / RRB)

- **Conducting Authority:** SSC / IBPS / RRB
- **Current Stage:** Mock Series
- **Scheduled / Target Date:** 2027-02-05
- **Minimum Eligibility:** +2 / Graduate
- **Exam Pattern Summary:** Tier-1 & Tier-2 CBT • Quant, Reasoning, English, GA & Computer

### Direct Preparation Resources
- [Practice CBT Mock Tests](/mock-tests/?exam=central)
- [Browse Study Materials & PYQs](/study-library/?q=SSC)
- [Exam Strategy Guides](/guides/?category=exam-prep&q=SSC)', '## SSC, ବ୍ୟାଙ୍କିଙ୍ଗ୍ (IBPS/SBI) ଓ ରେଳବାଇ (RRB)

- **ପରିଚାଳନା ସଂସ୍ଥା:** SSC / IBPS / RRB
- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** Mock Series
- **ପରୀକ୍ଷା ତାରିଖ:** 2027-02-05
- **ଯୋଗ୍ୟତା:** +2 / Graduate
- **ପରୀକ୍ଷା ପଦ୍ଧତି:** Tier-1 & Tier-2 CBT • Quant, Reasoning, English, GA & Computer', '[]', '[]', '[]', '[{"id":"dq1","exam_tag":"OPSC OAS / Odisha GK","question_en":"Which Odisha wetland is Asia’s largest brackish water lagoon and India’s first Ramsar site (1981)?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଆର୍ଦ୍ରଭୂମି ଏସିଆର ବୃହତ୍ତମ ଲୁଣିଆ ହ୍ରଦ ଏବଂ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ (୧୯୮୧)?","options_en":["Bhitarkanika","Chilika Lake","Ansupa Lake","Tampara Lake"],"options_or":["ଭିତରକନିକା","ଚିଲିକା ହ୍ରଦ","ଅଂଶୁପା ହ୍ରଦ","ତାମ୍ପରା ହ୍ରଦ"],"correct_index":1,"explanation_en":"Chilika Lake (spread across Puri, Khordha & Ganjam) was designated India’s first Ramsar site in 1981.","explanation_or":"ପୁରୀ, ଖୋର୍ଦ୍ଧା ଓ ଗଞ୍ଜାମ ଜିଲ୍ଲାରେ ବିସ୍ତୃତ ଚିଲିକା ହ୍ରଦ ୧୯୮୧ରେ ଭାରତର ପ୍ରଥମ ରାମସାର ସ୍ଥଳ ଭାବେ ଘୋଷିତ ହୋଇଥିଲା।"},{"id":"dq2","exam_tag":"Indian Polity (OPSC / OSSC)","question_en":"Which Article of the Indian Constitution deals with the establishment of a Public Service Commission for each State (such as OPSC)?","question_or":"ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ପ୍ରତ୍ୟେକ ରାଜ୍ୟ ପାଇଁ ଲୋକସେବା ଆୟୋଗ (ଯେପରିକି OPSC) ଗଠନ ବିଷୟରେ ଉଲ୍ଲେଖ କରେ?","options_en":["Article 280","Article 315","Article 324","Article 352"],"options_or":["ଅନୁଚ୍ଛେଦ ୨୮୦","ଅନୁଚ୍ଛେଦ ୩୧୫","ଅନୁଚ୍ଛେଦ ୩୨୪","ଅନୁଚ୍ଛେଦ ୩୫୨"],"correct_index":1,"explanation_en":"Article 315 provides for Public Service Commissions for the Union (UPSC) and for the States (OPSC).","explanation_or":"ଅନୁଚ୍ଛେଦ ୩୧୫ କେନ୍ଦ୍ର (UPSC) ଏବଂ ରାଜ୍ୟ (OPSC) ପାଇଁ ଲୋକସେବା ଆୟୋଗ ଗଠନର ବ୍ୟବସ୍ଥା କରେ।"},{"id":"dq3","exam_tag":"UGC NET Paper 1","question_en":"In NEP 2020, the existing 10+2 school curricular structure is replaced by which pedagogical framework?","question_or":"ଜାତୀୟ ଶିକ୍ଷା ନୀତି (NEP) ୨୦୨୦ରେ ପୂର୍ବତନ ୧୦+୨ ବିଦ୍ୟାଳୟ ଢାଞ୍ଚା ବଦଳରେ କେଉଁ ଢାଞ୍ଚା ଗ୍ରହଣ କରାଯାଇଛି?","options_en":["5+3+3+4","5+4+3+2","6+3+3+2","4+4+4+3"],"options_or":["୫+୩+୩+୪","୫+୪+୩+୨","୬+୩+୩+୨","୪+୪+୪+୩"],"correct_index":0,"explanation_en":"NEP 2020 introduces the 5+3+3+4 structure: Foundational (5), Preparatory (3), Middle (3), and Secondary (4).","explanation_or":"NEP ୨୦୨୦ରେ ୫+୩+୩+୪ ଢାଞ୍ଚା (ମୌଳିକ, ପ୍ରସ୍ତୁତି, ମଧ୍ୟମ ଓ ମାଧ୍ୟମିକ) ପ୍ରବର୍ତ୍ତନ କରାଯାଇଛି।"}]', '[{"title":"Exams & Admit Cards Hub","url":"/exams/"},{"title":"CBT Mock Tests","url":"/mock-tests/?exam=central"},{"title":"Study Library","url":"/study-library/?q=SSC"}]', '[]', '', '', '', '[]', '[]', '', '', '', '', '', 1, 1, 1, 0, 0, 0, 0, '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');

INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-od-hist-timeline', 'odisha-special-od-hist-timeline', 'odisha-gk', 'Odisha History Milestone Capsule: Kalinga War (261 BCE) to Utkal Divas (1 April 1936)', 'ଓଡ଼ିଶା ଇତିହାସ କ୍ୟାପସୁଲ୍: କଳିଙ୍ଗ ଯୁଦ୍ଧ (୨୬୧ ଖ୍ରୀ.ପୂ.) ରୁ ଉତ୍କଳ ଦିବସ (୧ ଏପ୍ରିଲ୍ ୧୯୩୬)', 'Covers Kharavela’s Hathigumpha Inscription, Paika Rebellion (1817) led by Buxi Jagabandhu, Utkal Sammilani (1903) by Madhusudan Das, and Linguistic Province Formation on 1 April 1936.', 'ଖାରବେଳଙ୍କ ହାତୀଗୁମ୍ଫା ଶିଳାଲେଖ, ବକ୍ସି ଜଗବନ୍ଧୁଙ୍କ ପାଇକ ବିଦ୍ରୋହ (୧୮୧୭), ମଧୁସୂଦନ ଦାସଙ୍କ ଉତ୍କଳ ସମ୍ମିଳନୀ (୧୯୦୩) ଓ ୧ ଏପ୍ରିଲ୍ ୧୯୩୬ ଓଡ଼ିଶା ପ୍ରଦେଶ ଗଠନ।', '[]', '## Odisha History Milestone Capsule: Kalinga War (261 BCE) to Utkal Divas (1 April 1936)

Covers Kharavela’s Hathigumpha Inscription, Paika Rebellion (1817) led by Buxi Jagabandhu, Utkal Sammilani (1903) by Madhusudan Das, and Linguistic Province Formation on 1 April 1936.

### Exam Relevance (OPSC OAS, OSSC CGLRE, OSSSC, OAVS & OTET)
- High-yield Odisha General Knowledge capsule synced with the interactive **Odisha Special & 30-District Atlas** on `/odisha-special/`.', '## ଓଡ଼ିଶା ଇତିହାସ କ୍ୟାପସୁଲ୍: କଳିଙ୍ଗ ଯୁଦ୍ଧ (୨୬୧ ଖ୍ରୀ.ପୂ.) ରୁ ଉତ୍କଳ ଦିବସ (୧ ଏପ୍ରିଲ୍ ୧୯୩୬)

ଖାରବେଳଙ୍କ ହାତୀଗୁମ୍ଫା ଶିଳାଲେଖ, ବକ୍ସି ଜଗବନ୍ଧୁଙ୍କ ପାଇକ ବିଦ୍ରୋହ (୧୮୧୭), ମଧୁସୂଦନ ଦାସଙ୍କ ଉତ୍କଳ ସମ୍ମିଳନୀ (୧୯୦୩) ଓ ୧ ଏପ୍ରିଲ୍ ୧୯୩୬ ଓଡ଼ିଶା ପ୍ରଦେଶ ଗଠନ।

OPSC, OSSC, OSSSC ଓ OAVS ପରୀକ୍ଷା ପାଇଁ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଓଡ଼ିଶା ସାଧାରଣ ଜ୍ଞାନ ନୋଟ୍ସ।', '', '', '', '[]', '[]', '[{"label":"Explore 30-District Odisha Atlas","url":"/odisha-special/"}]', '{}', '[{"id":"oq1","exam_tag":"OPSC OAS / Odisha History","question_en":"On which date was Odisha formed as India’s first province constituted on a linguistic basis?","question_or":"ଭାଷା ଭିତ୍ତିରେ ଗଠିତ ଭାରତର ପ୍ରଥମ ପ୍ରଦେଶ ଭାବେ ଓଡ଼ିଶା କେଉଁ ତାରିଖରେ ଗଠିତ ହୋଇଥିଲା?","options_en":["15 August 1947","1 April 1936","26 January 1950","1 November 1956"],"options_or":["୧୫ ଅଗଷ୍ଟ ୧୯୪୭","୧ ଏପ୍ରିଲ୍ ୧୯୩୬","୨୬ ଜାନୁଆରୀ ୧୯୫୦","୧ ନଭେମ୍ବର ୧୯୫୬"],"correct_index":1,"explanation_en":"Odisha became a separate linguistic province on 1 April 1936, celebrated every year as Utkal Divas (Odisha Day).","explanation_or":"୧ ଏପ୍ରିଲ୍ ୧୯୩୬ରେ ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର ଭାଷାଭିତ୍ତିକ ପ୍ରଦେଶ ଭାବେ ଗଠିତ ହୋଇଥିଲା, ଯାହା ଉତ୍କଳ ଦିବସ ଭାବେ ପାଳିତ ହୁଏ।"},{"id":"oq2","exam_tag":"OSSC CGL / GI Tags","question_en":"Which district of Odisha received the Geographical Indication (GI) tag for “Kanteimundi Brinjal”?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା “କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ” ପାଇଁ ଭୌଗୋଳିକ ସୂଚକ (GI) ଟ୍ୟାଗ୍ ପାଇଛି?","options_en":["Kandhamal","Nayagarh","Koraput","Dhenkanal"],"options_or":["କନ୍ଧମାଳ","ନୟାଗଡ଼","କୋରାପୁଟ","ଢେଙ୍କାନାଳ"],"correct_index":1,"explanation_en":"Nayagarh Kanteimundi Brinjal was awarded the GI tag in 2024 alongside Cuttack Rupa Tarakasi and Koraput Kalajeera Rice.","explanation_or":"ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ ୨୦୨୪ରେ GI ଟ୍ୟାଗ୍ ଲାଭ କରିଥିଲା।"},{"id":"oq3","exam_tag":"OSSSC / Odisha Geography","question_en":"Which is the highest mountain peak in Odisha, located in the Eastern Ghats of Koraput district?","question_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ପୂର୍ବଘାଟ ପର୍ବତମାଳାରେ ଅବସ୍ଥିତ ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ କେଉଁଟି?","options_en":["Mahendragiri","Malayagiri","Deomali","Meghasani"],"options_or":["ମହେନ୍ଦ୍ରଗିରି","ମଳୟଗିରି","ଦେଓମାଳି","ମେଘାସନୀ"],"correct_index":2,"explanation_en":"Deomali in Koraput district is Odisha’s highest peak at approximately 1,672 metres above sea level.","explanation_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ଦେଓମାଳି (ପ୍ରାୟ ୧,୬୭୨ ମିଟର) ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ।"},{"id":"oq4","exam_tag":"OAVS / Freedom Movement","question_en":"Who led the historic Paika Rebellion of 1817 in Khordha against British East India Company rule?","question_or":"୧୮୧୭ ମସିହାରେ ଖୋର୍ଦ୍ଧାରେ ବ୍ରିଟିଶ୍ ଶାସନ ବିରୁଦ୍ଧରେ ଐତିହାସିକ ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ କିଏ ନେଇଥିଲେ?","options_en":["Veer Surendra Sai","Buxi Jagabandhu","Jayee Rajaguru","Chakhi Khuntia"],"options_or":["ବୀର ସୁରେନ୍ଦ୍ର ସାଏ","ବକ୍ସି ଜଗବନ୍ଧୁ","ଜୟୀ ରାଜଗୁରୁ","ଚାଖି ଖୁଣ୍ଟିଆ"],"correct_index":1,"explanation_en":"Buxi Jagabandhu Bidyadhar Mohapatra led the Paika Rebellion of 1817 in Khordha.","explanation_or":"ବକ୍ସି ଜଗବନ୍ଧୁ ବିଦ୍ୟାଧର ମହାପାତ୍ର ୧୮୧୭ରେ ଖୋର୍ଦ୍ଧାର ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ ନେଇଥିଲେ।"},{"id":"oq5","exam_tag":"OTET / State Governance","question_en":"How many total Ramsar Wetlands of International Importance are located in Odisha?","question_or":"ଓଡ଼ିଶାରେ ମୋଟ କେତୋଟି ଆନ୍ତର୍ଜାତୀୟ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ରାମସାର ଆର୍ଦ୍ରଭୂମି (Ramsar Sites) ଅଛି?","options_en":["2","4","6","8"],"options_or":["୨","୪","୬","୮"],"correct_index":2,"explanation_en":"Odisha has 6 Ramsar sites: Chilika Lake, Bhitarkanika Mangroves, Satkosia Gorge, Tampara Lake, Hirakud Reservoir, and Ansupa Lake.","explanation_or":"ଓଡ଼ିଶାରେ ୬ଟି ରାମସାର ସ୍ଥଳ ଅଛି: ଚିଲିକା, ଭିତରକନିକା, ସାତକୋଶିଆ, ତାମ୍ପରା, ହୀରାକୁଦ ଓ ଅଂଶୁପା।"}]', 8, 'odisha-gk, odisha-special, history, heritage, gi-tags', 'Odisha', 1, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-od-geo-rivers', 'odisha-special-od-geo-rivers', 'odisha-gk', 'Odisha Geography, River Basins & Ramsar Wetlands High-Yield Notes', 'ଓଡ଼ିଶା ଭୂଗୋଳ, ନଦୀ ଉପତ୍ୟକା ଓ ରାମସାର ଆର୍ଦ୍ରଭୂମି ନୋଟ୍ସ', 'Mahanadi, Brahmani, Baitarani, Rushikulya, Subarnarekha & Budhabalanga rivers; 6 Ramsar wetlands (Chilika, Bhitarkanika, Satkosia Gorge, Tampara, Hirakud Reservoir, Ansupa) and Deomali peak (1,672m).', 'ମହାନଦୀ, ବ୍ରାହ୍ମଣୀ, ବୈତରଣୀ, ଋଷିକୂଲ୍ୟା, ସୁବର୍ଣ୍ଣରେଖା ନଦୀ; ୬ଟି ରାମସାର ଆର୍ଦ୍ରଭୂମି (ଚିଲିକା, ଭିତରକନିକା, ସାତକୋଶିଆ, ତାମ୍ପରା, ହୀରାକୁଦ, ଅଂଶୁପା) ଓ ଦେଓମାଳି ଶୃଙ୍ଗ।', '[]', '## Odisha Geography, River Basins & Ramsar Wetlands High-Yield Notes

Mahanadi, Brahmani, Baitarani, Rushikulya, Subarnarekha & Budhabalanga rivers; 6 Ramsar wetlands (Chilika, Bhitarkanika, Satkosia Gorge, Tampara, Hirakud Reservoir, Ansupa) and Deomali peak (1,672m).

### Exam Relevance (OPSC OAS, OSSC CGLRE, OSSSC, OAVS & OTET)
- High-yield Odisha General Knowledge capsule synced with the interactive **Odisha Special & 30-District Atlas** on `/odisha-special/`.', '## ଓଡ଼ିଶା ଭୂଗୋଳ, ନଦୀ ଉପତ୍ୟକା ଓ ରାମସାର ଆର୍ଦ୍ରଭୂମି ନୋଟ୍ସ

ମହାନଦୀ, ବ୍ରାହ୍ମଣୀ, ବୈତରଣୀ, ଋଷିକୂଲ୍ୟା, ସୁବର୍ଣ୍ଣରେଖା ନଦୀ; ୬ଟି ରାମସାର ଆର୍ଦ୍ରଭୂମି (ଚିଲିକା, ଭିତରକନିକା, ସାତକୋଶିଆ, ତାମ୍ପରା, ହୀରାକୁଦ, ଅଂଶୁପା) ଓ ଦେଓମାଳି ଶୃଙ୍ଗ।

OPSC, OSSC, OSSSC ଓ OAVS ପରୀକ୍ଷା ପାଇଁ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଓଡ଼ିଶା ସାଧାରଣ ଜ୍ଞାନ ନୋଟ୍ସ।', '', '', '', '[]', '[]', '[{"label":"Explore 30-District Odisha Atlas","url":"/odisha-special/"}]', '{}', '[{"id":"oq1","exam_tag":"OPSC OAS / Odisha History","question_en":"On which date was Odisha formed as India’s first province constituted on a linguistic basis?","question_or":"ଭାଷା ଭିତ୍ତିରେ ଗଠିତ ଭାରତର ପ୍ରଥମ ପ୍ରଦେଶ ଭାବେ ଓଡ଼ିଶା କେଉଁ ତାରିଖରେ ଗଠିତ ହୋଇଥିଲା?","options_en":["15 August 1947","1 April 1936","26 January 1950","1 November 1956"],"options_or":["୧୫ ଅଗଷ୍ଟ ୧୯୪୭","୧ ଏପ୍ରିଲ୍ ୧୯୩୬","୨୬ ଜାନୁଆରୀ ୧୯୫୦","୧ ନଭେମ୍ବର ୧୯୫୬"],"correct_index":1,"explanation_en":"Odisha became a separate linguistic province on 1 April 1936, celebrated every year as Utkal Divas (Odisha Day).","explanation_or":"୧ ଏପ୍ରିଲ୍ ୧୯୩୬ରେ ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର ଭାଷାଭିତ୍ତିକ ପ୍ରଦେଶ ଭାବେ ଗଠିତ ହୋଇଥିଲା, ଯାହା ଉତ୍କଳ ଦିବସ ଭାବେ ପାଳିତ ହୁଏ।"},{"id":"oq2","exam_tag":"OSSC CGL / GI Tags","question_en":"Which district of Odisha received the Geographical Indication (GI) tag for “Kanteimundi Brinjal”?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା “କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ” ପାଇଁ ଭୌଗୋଳିକ ସୂଚକ (GI) ଟ୍ୟାଗ୍ ପାଇଛି?","options_en":["Kandhamal","Nayagarh","Koraput","Dhenkanal"],"options_or":["କନ୍ଧମାଳ","ନୟାଗଡ଼","କୋରାପୁଟ","ଢେଙ୍କାନାଳ"],"correct_index":1,"explanation_en":"Nayagarh Kanteimundi Brinjal was awarded the GI tag in 2024 alongside Cuttack Rupa Tarakasi and Koraput Kalajeera Rice.","explanation_or":"ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ ୨୦୨୪ରେ GI ଟ୍ୟାଗ୍ ଲାଭ କରିଥିଲା।"},{"id":"oq3","exam_tag":"OSSSC / Odisha Geography","question_en":"Which is the highest mountain peak in Odisha, located in the Eastern Ghats of Koraput district?","question_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ପୂର୍ବଘାଟ ପର୍ବତମାଳାରେ ଅବସ୍ଥିତ ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ କେଉଁଟି?","options_en":["Mahendragiri","Malayagiri","Deomali","Meghasani"],"options_or":["ମହେନ୍ଦ୍ରଗିରି","ମଳୟଗିରି","ଦେଓମାଳି","ମେଘାସନୀ"],"correct_index":2,"explanation_en":"Deomali in Koraput district is Odisha’s highest peak at approximately 1,672 metres above sea level.","explanation_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ଦେଓମାଳି (ପ୍ରାୟ ୧,୬୭୨ ମିଟର) ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ।"},{"id":"oq4","exam_tag":"OAVS / Freedom Movement","question_en":"Who led the historic Paika Rebellion of 1817 in Khordha against British East India Company rule?","question_or":"୧୮୧୭ ମସିହାରେ ଖୋର୍ଦ୍ଧାରେ ବ୍ରିଟିଶ୍ ଶାସନ ବିରୁଦ୍ଧରେ ଐତିହାସିକ ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ କିଏ ନେଇଥିଲେ?","options_en":["Veer Surendra Sai","Buxi Jagabandhu","Jayee Rajaguru","Chakhi Khuntia"],"options_or":["ବୀର ସୁରେନ୍ଦ୍ର ସାଏ","ବକ୍ସି ଜଗବନ୍ଧୁ","ଜୟୀ ରାଜଗୁରୁ","ଚାଖି ଖୁଣ୍ଟିଆ"],"correct_index":1,"explanation_en":"Buxi Jagabandhu Bidyadhar Mohapatra led the Paika Rebellion of 1817 in Khordha.","explanation_or":"ବକ୍ସି ଜଗବନ୍ଧୁ ବିଦ୍ୟାଧର ମହାପାତ୍ର ୧୮୧୭ରେ ଖୋର୍ଦ୍ଧାର ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ ନେଇଥିଲେ।"},{"id":"oq5","exam_tag":"OTET / State Governance","question_en":"How many total Ramsar Wetlands of International Importance are located in Odisha?","question_or":"ଓଡ଼ିଶାରେ ମୋଟ କେତୋଟି ଆନ୍ତର୍ଜାତୀୟ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ରାମସାର ଆର୍ଦ୍ରଭୂମି (Ramsar Sites) ଅଛି?","options_en":["2","4","6","8"],"options_or":["୨","୪","୬","୮"],"correct_index":2,"explanation_en":"Odisha has 6 Ramsar sites: Chilika Lake, Bhitarkanika Mangroves, Satkosia Gorge, Tampara Lake, Hirakud Reservoir, and Ansupa Lake.","explanation_or":"ଓଡ଼ିଶାରେ ୬ଟି ରାମସାର ସ୍ଥଳ ଅଛି: ଚିଲିକା, ଭିତରକନିକା, ସାତକୋଶିଆ, ତାମ୍ପରା, ହୀରାକୁଦ ଓ ଅଂଶୁପା।"}]', 8, 'odisha-gk, odisha-special, geography, heritage, gi-tags', 'Odisha', 1, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-od-gi-tags-art', 'odisha-special-od-gi-tags-art', 'odisha-gk', 'Complete Odisha GI Tags, Classical Odissi & Heritage Crafts Compendium (2026)', 'ଓଡ଼ିଶାର ସମ୍ପୂର୍ଣ୍ଣ GI ଟ୍ୟାଗ୍, ଓଡ଼ିଶୀ ନୃତ୍ୟ ଓ ହସ୍ତଶିଳ୍ପ ସଙ୍କଳନ (୨୦୨୬)', 'Odisha Rasagola, Pattachitra, Konark Stone Carving, Cuttack Rupa Tarakasi, Sambalpuri Bandha, Kotpad Handloom, Kandhamal Haladi, Nayagarh Kanteimundi Brinjal, Koraput Kalajeera Rice, Kai Chutney & Lanjia Saura.', 'ଓଡ଼ିଶା ରସଗୋଲା, ପଟ୍ଟଚିତ୍ର, କୋଣାର୍କ ପଥର କାମ, କଟକ ରୂପା ତାରକସି, ସମ୍ବଲପୁରୀ ବାନ୍ଧ, କୋଟପାଡ଼, କନ୍ଧମାଳ ହଳଦୀ, ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ, କଳାଜୀରା ଚାଉଳ ଓ କାଇ ଚଟଣି।', '[]', '## Complete Odisha GI Tags, Classical Odissi & Heritage Crafts Compendium (2026)

Odisha Rasagola, Pattachitra, Konark Stone Carving, Cuttack Rupa Tarakasi, Sambalpuri Bandha, Kotpad Handloom, Kandhamal Haladi, Nayagarh Kanteimundi Brinjal, Koraput Kalajeera Rice, Kai Chutney & Lanjia Saura.

### Exam Relevance (OPSC OAS, OSSC CGLRE, OSSSC, OAVS & OTET)
- High-yield Odisha General Knowledge capsule synced with the interactive **Odisha Special & 30-District Atlas** on `/odisha-special/`.', '## ଓଡ଼ିଶାର ସମ୍ପୂର୍ଣ୍ଣ GI ଟ୍ୟାଗ୍, ଓଡ଼ିଶୀ ନୃତ୍ୟ ଓ ହସ୍ତଶିଳ୍ପ ସଙ୍କଳନ (୨୦୨୬)

ଓଡ଼ିଶା ରସଗୋଲା, ପଟ୍ଟଚିତ୍ର, କୋଣାର୍କ ପଥର କାମ, କଟକ ରୂପା ତାରକସି, ସମ୍ବଲପୁରୀ ବାନ୍ଧ, କୋଟପାଡ଼, କନ୍ଧମାଳ ହଳଦୀ, ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ, କଳାଜୀରା ଚାଉଳ ଓ କାଇ ଚଟଣି।

OPSC, OSSC, OSSSC ଓ OAVS ପରୀକ୍ଷା ପାଇଁ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଓଡ଼ିଶା ସାଧାରଣ ଜ୍ଞାନ ନୋଟ୍ସ।', '', '', '', '[]', '[]', '[{"label":"Explore 30-District Odisha Atlas","url":"/odisha-special/"}]', '{}', '[{"id":"oq1","exam_tag":"OPSC OAS / Odisha History","question_en":"On which date was Odisha formed as India’s first province constituted on a linguistic basis?","question_or":"ଭାଷା ଭିତ୍ତିରେ ଗଠିତ ଭାରତର ପ୍ରଥମ ପ୍ରଦେଶ ଭାବେ ଓଡ଼ିଶା କେଉଁ ତାରିଖରେ ଗଠିତ ହୋଇଥିଲା?","options_en":["15 August 1947","1 April 1936","26 January 1950","1 November 1956"],"options_or":["୧୫ ଅଗଷ୍ଟ ୧୯୪୭","୧ ଏପ୍ରିଲ୍ ୧୯୩୬","୨୬ ଜାନୁଆରୀ ୧୯୫୦","୧ ନଭେମ୍ବର ୧୯୫୬"],"correct_index":1,"explanation_en":"Odisha became a separate linguistic province on 1 April 1936, celebrated every year as Utkal Divas (Odisha Day).","explanation_or":"୧ ଏପ୍ରିଲ୍ ୧୯୩୬ରେ ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର ଭାଷାଭିତ୍ତିକ ପ୍ରଦେଶ ଭାବେ ଗଠିତ ହୋଇଥିଲା, ଯାହା ଉତ୍କଳ ଦିବସ ଭାବେ ପାଳିତ ହୁଏ।"},{"id":"oq2","exam_tag":"OSSC CGL / GI Tags","question_en":"Which district of Odisha received the Geographical Indication (GI) tag for “Kanteimundi Brinjal”?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା “କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ” ପାଇଁ ଭୌଗୋଳିକ ସୂଚକ (GI) ଟ୍ୟାଗ୍ ପାଇଛି?","options_en":["Kandhamal","Nayagarh","Koraput","Dhenkanal"],"options_or":["କନ୍ଧମାଳ","ନୟାଗଡ଼","କୋରାପୁଟ","ଢେଙ୍କାନାଳ"],"correct_index":1,"explanation_en":"Nayagarh Kanteimundi Brinjal was awarded the GI tag in 2024 alongside Cuttack Rupa Tarakasi and Koraput Kalajeera Rice.","explanation_or":"ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ ୨୦୨୪ରେ GI ଟ୍ୟାଗ୍ ଲାଭ କରିଥିଲା।"},{"id":"oq3","exam_tag":"OSSSC / Odisha Geography","question_en":"Which is the highest mountain peak in Odisha, located in the Eastern Ghats of Koraput district?","question_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ପୂର୍ବଘାଟ ପର୍ବତମାଳାରେ ଅବସ୍ଥିତ ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ କେଉଁଟି?","options_en":["Mahendragiri","Malayagiri","Deomali","Meghasani"],"options_or":["ମହେନ୍ଦ୍ରଗିରି","ମଳୟଗିରି","ଦେଓମାଳି","ମେଘାସନୀ"],"correct_index":2,"explanation_en":"Deomali in Koraput district is Odisha’s highest peak at approximately 1,672 metres above sea level.","explanation_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ଦେଓମାଳି (ପ୍ରାୟ ୧,୬୭୨ ମିଟର) ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ।"},{"id":"oq4","exam_tag":"OAVS / Freedom Movement","question_en":"Who led the historic Paika Rebellion of 1817 in Khordha against British East India Company rule?","question_or":"୧୮୧୭ ମସିହାରେ ଖୋର୍ଦ୍ଧାରେ ବ୍ରିଟିଶ୍ ଶାସନ ବିରୁଦ୍ଧରେ ଐତିହାସିକ ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ କିଏ ନେଇଥିଲେ?","options_en":["Veer Surendra Sai","Buxi Jagabandhu","Jayee Rajaguru","Chakhi Khuntia"],"options_or":["ବୀର ସୁରେନ୍ଦ୍ର ସାଏ","ବକ୍ସି ଜଗବନ୍ଧୁ","ଜୟୀ ରାଜଗୁରୁ","ଚାଖି ଖୁଣ୍ଟିଆ"],"correct_index":1,"explanation_en":"Buxi Jagabandhu Bidyadhar Mohapatra led the Paika Rebellion of 1817 in Khordha.","explanation_or":"ବକ୍ସି ଜଗବନ୍ଧୁ ବିଦ୍ୟାଧର ମହାପାତ୍ର ୧୮୧୭ରେ ଖୋର୍ଦ୍ଧାର ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ ନେଇଥିଲେ।"},{"id":"oq5","exam_tag":"OTET / State Governance","question_en":"How many total Ramsar Wetlands of International Importance are located in Odisha?","question_or":"ଓଡ଼ିଶାରେ ମୋଟ କେତୋଟି ଆନ୍ତର୍ଜାତୀୟ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ରାମସାର ଆର୍ଦ୍ରଭୂମି (Ramsar Sites) ଅଛି?","options_en":["2","4","6","8"],"options_or":["୨","୪","୬","୮"],"correct_index":2,"explanation_en":"Odisha has 6 Ramsar sites: Chilika Lake, Bhitarkanika Mangroves, Satkosia Gorge, Tampara Lake, Hirakud Reservoir, and Ansupa Lake.","explanation_or":"ଓଡ଼ିଶାରେ ୬ଟି ରାମସାର ସ୍ଥଳ ଅଛି: ଚିଲିକା, ଭିତରକନିକା, ସାତକୋଶିଆ, ତାମ୍ପରା, ହୀରାକୁଦ ଓ ଅଂଶୁପା।"}]', 8, 'odisha-gk, odisha-special, culture, heritage, gi-tags', 'Odisha', 1, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-od-gov-polity', 'odisha-special-od-gov-polity', 'odisha-gk', 'Odisha State Governance: 147 Assembly Seats, 21 Lok Sabha, 3 Revenue Divisions & Public Schemes', 'ଓଡ଼ିଶା ଶାସନ ବ୍ୟବସ୍ଥା: ୧୪୭ ବିଧାନସଭା ଆସନ, ୨୧ ଲୋକସଭା, ୩ ରାଜସ୍ୱ ଡିଭିଜନ୍ ଓ ଜନକଲ୍ୟାଣ ଯୋଜନା', 'Exam-ready snapshot of Odisha Legislature, High Court (Cuttack, est. 1948), 314 Blocks, 30 Districts across Central/Northern/Southern divisions, and flagship citizen welfare portals.', 'ଓଡ଼ିଶା ବିଧାନସଭା, ଓଡ଼ିଶା ଉଚ୍ଚ ନ୍ୟାୟାଳୟ (୧୯୪୮), ୩୧୪ ବ୍ଲକ୍, ୩୦ ଜିଲ୍ଲା (କେନ୍ଦ୍ରୀୟ, ଉତ୍ତରାଞ୍ଚଳ, ଦକ୍ଷିଣାଞ୍ଚଳ ଡିଭିଜନ୍) ଓ ରାଜ୍ୟ ସରକାରୀ ପୋର୍ଟାଲ୍।', '[]', '## Odisha State Governance: 147 Assembly Seats, 21 Lok Sabha, 3 Revenue Divisions & Public Schemes

Exam-ready snapshot of Odisha Legislature, High Court (Cuttack, est. 1948), 314 Blocks, 30 Districts across Central/Northern/Southern divisions, and flagship citizen welfare portals.

### Exam Relevance (OPSC OAS, OSSC CGLRE, OSSSC, OAVS & OTET)
- High-yield Odisha General Knowledge capsule synced with the interactive **Odisha Special & 30-District Atlas** on `/odisha-special/`.', '## ଓଡ଼ିଶା ଶାସନ ବ୍ୟବସ୍ଥା: ୧୪୭ ବିଧାନସଭା ଆସନ, ୨୧ ଲୋକସଭା, ୩ ରାଜସ୍ୱ ଡିଭିଜନ୍ ଓ ଜନକଲ୍ୟାଣ ଯୋଜନା

ଓଡ଼ିଶା ବିଧାନସଭା, ଓଡ଼ିଶା ଉଚ୍ଚ ନ୍ୟାୟାଳୟ (୧୯୪୮), ୩୧୪ ବ୍ଲକ୍, ୩୦ ଜିଲ୍ଲା (କେନ୍ଦ୍ରୀୟ, ଉତ୍ତରାଞ୍ଚଳ, ଦକ୍ଷିଣାଞ୍ଚଳ ଡିଭିଜନ୍) ଓ ରାଜ୍ୟ ସରକାରୀ ପୋର୍ଟାଲ୍।

OPSC, OSSC, OSSSC ଓ OAVS ପରୀକ୍ଷା ପାଇଁ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଓଡ଼ିଶା ସାଧାରଣ ଜ୍ଞାନ ନୋଟ୍ସ।', '', '', '', '[]', '[]', '[{"label":"Explore 30-District Odisha Atlas","url":"/odisha-special/"}]', '{}', '[{"id":"oq1","exam_tag":"OPSC OAS / Odisha History","question_en":"On which date was Odisha formed as India’s first province constituted on a linguistic basis?","question_or":"ଭାଷା ଭିତ୍ତିରେ ଗଠିତ ଭାରତର ପ୍ରଥମ ପ୍ରଦେଶ ଭାବେ ଓଡ଼ିଶା କେଉଁ ତାରିଖରେ ଗଠିତ ହୋଇଥିଲା?","options_en":["15 August 1947","1 April 1936","26 January 1950","1 November 1956"],"options_or":["୧୫ ଅଗଷ୍ଟ ୧୯୪୭","୧ ଏପ୍ରିଲ୍ ୧୯୩୬","୨୬ ଜାନୁଆରୀ ୧୯୫୦","୧ ନଭେମ୍ବର ୧୯୫୬"],"correct_index":1,"explanation_en":"Odisha became a separate linguistic province on 1 April 1936, celebrated every year as Utkal Divas (Odisha Day).","explanation_or":"୧ ଏପ୍ରିଲ୍ ୧୯୩୬ରେ ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର ଭାଷାଭିତ୍ତିକ ପ୍ରଦେଶ ଭାବେ ଗଠିତ ହୋଇଥିଲା, ଯାହା ଉତ୍କଳ ଦିବସ ଭାବେ ପାଳିତ ହୁଏ।"},{"id":"oq2","exam_tag":"OSSC CGL / GI Tags","question_en":"Which district of Odisha received the Geographical Indication (GI) tag for “Kanteimundi Brinjal”?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା “କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ” ପାଇଁ ଭୌଗୋଳିକ ସୂଚକ (GI) ଟ୍ୟାଗ୍ ପାଇଛି?","options_en":["Kandhamal","Nayagarh","Koraput","Dhenkanal"],"options_or":["କନ୍ଧମାଳ","ନୟାଗଡ଼","କୋରାପୁଟ","ଢେଙ୍କାନାଳ"],"correct_index":1,"explanation_en":"Nayagarh Kanteimundi Brinjal was awarded the GI tag in 2024 alongside Cuttack Rupa Tarakasi and Koraput Kalajeera Rice.","explanation_or":"ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ ୨୦୨୪ରେ GI ଟ୍ୟାଗ୍ ଲାଭ କରିଥିଲା।"},{"id":"oq3","exam_tag":"OSSSC / Odisha Geography","question_en":"Which is the highest mountain peak in Odisha, located in the Eastern Ghats of Koraput district?","question_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ପୂର୍ବଘାଟ ପର୍ବତମାଳାରେ ଅବସ୍ଥିତ ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ କେଉଁଟି?","options_en":["Mahendragiri","Malayagiri","Deomali","Meghasani"],"options_or":["ମହେନ୍ଦ୍ରଗିରି","ମଳୟଗିରି","ଦେଓମାଳି","ମେଘାସନୀ"],"correct_index":2,"explanation_en":"Deomali in Koraput district is Odisha’s highest peak at approximately 1,672 metres above sea level.","explanation_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ଦେଓମାଳି (ପ୍ରାୟ ୧,୬୭୨ ମିଟର) ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ।"},{"id":"oq4","exam_tag":"OAVS / Freedom Movement","question_en":"Who led the historic Paika Rebellion of 1817 in Khordha against British East India Company rule?","question_or":"୧୮୧୭ ମସିହାରେ ଖୋର୍ଦ୍ଧାରେ ବ୍ରିଟିଶ୍ ଶାସନ ବିରୁଦ୍ଧରେ ଐତିହାସିକ ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ କିଏ ନେଇଥିଲେ?","options_en":["Veer Surendra Sai","Buxi Jagabandhu","Jayee Rajaguru","Chakhi Khuntia"],"options_or":["ବୀର ସୁରେନ୍ଦ୍ର ସାଏ","ବକ୍ସି ଜଗବନ୍ଧୁ","ଜୟୀ ରାଜଗୁରୁ","ଚାଖି ଖୁଣ୍ଟିଆ"],"correct_index":1,"explanation_en":"Buxi Jagabandhu Bidyadhar Mohapatra led the Paika Rebellion of 1817 in Khordha.","explanation_or":"ବକ୍ସି ଜଗବନ୍ଧୁ ବିଦ୍ୟାଧର ମହାପାତ୍ର ୧୮୧୭ରେ ଖୋର୍ଦ୍ଧାର ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ ନେଇଥିଲେ।"},{"id":"oq5","exam_tag":"OTET / State Governance","question_en":"How many total Ramsar Wetlands of International Importance are located in Odisha?","question_or":"ଓଡ଼ିଶାରେ ମୋଟ କେତୋଟି ଆନ୍ତର୍ଜାତୀୟ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ରାମସାର ଆର୍ଦ୍ରଭୂମି (Ramsar Sites) ଅଛି?","options_en":["2","4","6","8"],"options_or":["୨","୪","୬","୮"],"correct_index":2,"explanation_en":"Odisha has 6 Ramsar sites: Chilika Lake, Bhitarkanika Mangroves, Satkosia Gorge, Tampara Lake, Hirakud Reservoir, and Ansupa Lake.","explanation_or":"ଓଡ଼ିଶାରେ ୬ଟି ରାମସାର ସ୍ଥଳ ଅଛି: ଚିଲିକା, ଭିତରକନିକା, ସାତକୋଶିଆ, ତାମ୍ପରା, ହୀରାକୁଦ ଓ ଅଂଶୁପା।"}]', 8, 'odisha-gk, odisha-special, governance, heritage, gi-tags', 'Odisha', 1, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-odisha-30-district-atlas-master', 'odisha-30-districts-314-blocks-official-atlas-compendium', 'odisha-gk', 'Odisha 30-District & 314-Block Official Revenue Division Atlas & GI Tags Directory', 'ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ରାଜସ୍ୱ ଡିଭିଜନ୍ ଆଟଲାସ୍ ଏବଂ ସରକାରୀ ପୋର୍ଟାଲ୍ ନିର୍ଦ୍ଦେଶିକା', 'Complete directory of all 30 Odisha districts across Central, Northern, and Southern Revenue Divisions with headquarters, GI tags, key heritage landmarks, and verified .odisha.gov.in district portals.', 'କେନ୍ଦ୍ରୀୟ, ଉତ୍ତରାଞ୍ଚଳ ଓ ଦକ୍ଷିଣାଞ୍ଚଳ ରାଜସ୍ୱ ଡିଭିଜନ୍ ଅଧୀନରେ ଥିବା ଓଡ଼ିଶାର ସମସ୍ତ ୩୦ଟି ଜିଲ୍ଲାର ମୁଖ୍ୟାଳୟ, GI ଟ୍ୟାଗ୍ ଓ ସରକାରୀ ପୋର୍ଟାଲ୍ ତାଲିକା।', '[]', '## Complete 30-District Odisha Reference Directory

- **01. Angul (Northern Division · HQ: Angul):** Satkosia Tiger Reserve, Talcher Coalfields & NALCO — [District Portal](https://angul.odisha.gov.in/)
- **02. Balangir (Northern Division · HQ: Balangir):** Ranipur-Jharial Chausathi Yogini & Harishankar Temple — [District Portal](https://balangir.odisha.gov.in/)
- **03. Balasore (Central Division · HQ: Balasore):** Chandipur Missile Range (ITR), Panchalingeswar & Fakir Mohan Legacy — [District Portal](https://baleswar.odisha.gov.in/)
- **04. Bargarh (Northern Division · HQ: Bargarh):** Dhanu Yatra (World’s Largest Open-Air Theatre) & Nrusinghanath — [District Portal](https://bargarh.odisha.gov.in/)
- **05. Bhadrak (Central Division · HQ: Bhadrak):** Akhandalamani Temple (Aradi), Dhamra Port & Eram Rakta Tirtha — [District Portal](https://bhadrak.odisha.gov.in/)
- **06. Boudh (Southern Division · HQ: Boudh):** Ancient Buddhist Heritage, Rameswar Temple & Mahanadi Valley — [District Portal](https://boudh.odisha.gov.in/)
- **07. Cuttack (Central Division · HQ: Cuttack):** Barabati Fort, Silver Filigree (GI Tag), Orissa High Court & Bali Yatra — [District Portal](https://cuttack.odisha.gov.in/)
- **08. Deogarh (Northern Division · HQ: Deogarh):** Pradhanpat Waterfall & Kailash Palace Heritage — [District Portal](https://deogarh.odisha.gov.in/)
- **09. Dhenkanal (Northern Division · HQ: Dhenkanal):** Kapilas Temple, Joranda Mahima Gadi & Dhenkanal Magji (GI Tag) — [District Portal](https://dhenkanal.odisha.gov.in/)
- **10. Gajapati (Southern Division · HQ: Paralakhemundi):** Mahendragiri Hills, Jirang Monastery & Maharaja Krushna Chandra Gajapati — [District Portal](https://gajapati.odisha.gov.in/)
- **11. Ganjam (Southern Division · HQ: Chhatrapur):** Gopalpur-on-Sea, Tara Tarini Shakti Peetha & Berhampur Silk (GI Tag) — [District Portal](https://ganjam.odisha.gov.in/)
- **12. Jagatsinghpur (Central Division · HQ: Jagatsinghpur):** Paradip Major Port, Sarala Peetha (Jhankad) & Gorekhnath — [District Portal](https://jagatsinghpur.odisha.gov.in/)
- **13. Jajpur (Central Division · HQ: Panikoili / Jajpur):** Biraja Shakti Peetha, Ratnagiri-Udayagiri-Lalitgiri Buddhist Diamond Triangle & Kalinganagar — [District Portal](https://jajpur.odisha.gov.in/)
- **14. Jharsuguda (Northern Division · HQ: Jharsuguda):** Veer Surendra Sai Airport, Ib Thermal Power & Industrial Hub — [District Portal](https://jharsuguda.odisha.gov.in/)
- **15. Kalahandi (Southern Division · HQ: Bhawanipatna):** Karlapat Wildlife Sanctuary, Indravati Project & Asurgarh Fort — [District Portal](https://kalahandi.odisha.gov.in/)
- **16. Kandhamal (Southern Division · HQ: Phulbani):** Kandhamal Haladi (Turmeric GI Tag), Daringbadi (Kashmir of Odisha) — [District Portal](https://kandhamal.odisha.gov.in/)
- **17. Kendrapara (Central Division · HQ: Kendrapara):** Bhitarkanika National Park (Ramsar), Gahirmatha Olive Ridley & Baladevjew — [District Portal](https://kendrapara.odisha.gov.in/)
- **18. Kendujhar (Northern Division · HQ: Kendujhar):** Ghatagaon Maa Tarini, Sanaghagara Waterfall & Iron/Manganese Belt — [District Portal](https://kendujhar.odisha.gov.in/)
- **19. Khordha (Central Division · HQ: Khordha (Bhubaneswar Capital)):** State Capital Bhubaneswar, Lingaraj Temple, Nandankanan, Dhauli & Paika Rebellion (1817) — [District Portal](https://khordha.odisha.gov.in/)
- **20. Koraput (Southern Division · HQ: Koraput):** Deomali (Odisha’s Highest Peak 1,672m), Koraput Kalajeera Rice (GI) & Kotpad Handloom — [District Portal](https://koraput.odisha.gov.in/)
- **21. Malkangiri (Southern Division · HQ: Malkangiri):** Balimela Hydro Reservoir, Bonda Hills & Gurupriya Setu — [District Portal](https://malkangiri.odisha.gov.in/)
- **22. Mayurbhanj (Central Division · HQ: Baripada):** Simlipal Biosphere Reserve, Mayurbhanj Chhau Dance & Kai Chutney (GI Tag) — [District Portal](https://mayurbhanj.odisha.gov.in/)
- **23. Nabarangpur (Southern Division · HQ: Nabarangpur):** Podagada Historical Site, Papadahandi Freedom Memorial & Maize Bowl — [District Portal](https://nabarangpur.odisha.gov.in/)
- **24. Nayagarh (Central Division · HQ: Nayagarh):** Nayagarh Kanteimundi Brinjal (GI Tag), Kantilo Nilamadhav & Odagaon Raghunath — [District Portal](https://nayagarh.odisha.gov.in/)
- **25. Nuapada (Southern Division · HQ: Nuapada):** Sunabeda Wildlife Sanctuary, Patalganga & Yogeswar Temple — [District Portal](https://nuapada.odisha.gov.in/)
- **26. Puri (Central Division · HQ: Puri):** Shree Jagannath Temple, UNESCO Konark Sun Temple, Pattachitra (GI) & Chilika Lake — [District Portal](https://puri.odisha.gov.in/)
- **27. Rayagada (Southern Division · HQ: Rayagada):** Maa Majhighariani Temple, Niyamgiri Hills & Lanjia Saura Painting (GI Tag) — [District Portal](https://rayagada.odisha.gov.in/)
- **28. Sambalpur (Northern Division · HQ: Sambalpur):** Hirakud Dam (Longest Earthen Dam), Maa Samaleswari, Sambalpuri Bandha Saree (GI) & IIM — [District Portal](https://sambalpur.odisha.gov.in/)
- **29. Subarnapur (Northern Division · HQ: Sonepur):** Bomkai Saree (GI Tag), Sureswari Temple & Mahanadi-Tel Confluence — [District Portal](https://subarnapur.odisha.gov.in/)
- **30. Sundargarh (Northern Division · HQ: Sundargarh):** Rourkela Steel Plant (SAIL), Birsa Munda Hockey Stadium, NIT Rourkela & Vedavyas — [District Portal](https://sundargarh.odisha.gov.in/)', '## ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ସମ୍ପୂର୍ଣ୍ଣ ତାଲିକା

- **1. ଅନୁଗୋଳ (ମୁଖ୍ୟାଳୟ: ଅନୁଗୋଳ):** ସାତକୋଶିଆ ବ୍ୟାଘ୍ର ଅଭୟାରଣ୍ୟ, ତାଳଚେର କୋଇଲା ଓ NALCO
- **2. ବଲାଙ୍ଗୀର (ମୁଖ୍ୟାଳୟ: ବଲାଙ୍ଗୀର):** ରାଣୀପୁର-ଝରିଆଲ ଚଉଷଠି ଯୋଗିନୀ ଓ ହରିଶଙ୍କର ପୀଠ
- **3. ବାଲେଶ୍ୱର (ମୁଖ୍ୟାଳୟ: ବାଲେଶ୍ୱର):** ଚାନ୍ଦିପୁର କ୍ଷେପଣାସ୍ତ୍ର ଘାଟି, ପଞ୍ଚଲିଙ୍ଗେଶ୍ୱର ଓ ଫକୀର ମୋହନ
- **4. ବରଗଡ଼ (ମୁଖ୍ୟାଳୟ: ବରଗଡ଼):** ବିଶ୍ୱପ୍ରସିଦ୍ଧ ଧନୁଯାତ୍ରା ଓ ନୃସିଂହନାଥ ପୀଠ
- **5. ଭଦ୍ରକ (ମୁଖ୍ୟାଳୟ: ଭଦ୍ରକ):** ଆରଡ଼ି ଆଖଣ୍ଡଳମଣି, ଧାମରା ବନ୍ଦର ଓ ରକ୍ତତୀର୍ଥ ଇରମ
- **6. ବୌଦ୍ଧ (ମୁଖ୍ୟାଳୟ: ବୌଦ୍ଧ):** ପ୍ରାଚୀନ ବୌଦ୍ଧ ଐତିହ୍ୟ, ରାମେଶ୍ୱର ମନ୍ଦିର ଓ ମହାନଦୀ ଉପତ୍ୟକା
- **7. କଟକ (ମୁଖ୍ୟାଳୟ: କଟକ):** ବାରବାଟୀ ଦୁର୍ଗ, ରୂପା ତାରକସି (GI ଟ୍ୟାଗ୍), ଉଚ୍ଚ ନ୍ୟାୟାଳୟ ଓ ବାଲିଯାତ୍ରା
- **8. ଦେବଗଡ଼ (ମୁଖ୍ୟାଳୟ: ଦେବଗଡ଼):** ପ୍ରଧାନପାଟ ଜଳପ୍ରପାତ ଓ କୈଳାସ ରାଜପ୍ରସାଦ
- **9. ଢେଙ୍କାନାଳ (ମୁଖ୍ୟାଳୟ: ଢେଙ୍କାନାଳ):** କପିଳାସ ପୀଠ, ଜୋରନ୍ଦା ମହିମା ଗାଦି ଓ ଢେଙ୍କାନାଳ ମାଗଜି (GI)
- **10. ଗଜପତି (ମୁଖ୍ୟାଳୟ: ପାରଳାଖେମୁଣ୍ଡି):** ମହେନ୍ଦ୍ରଗିରି ପର୍ବତ, ଜିରାଙ୍ଗ ବୌଦ୍ଧ ବିହାର ଓ ମହାରାଜା କୃଷ୍ଣଚନ୍ଦ୍ର ଗଜପତି
- **11. ଗଞ୍ଜାମ (ମୁଖ୍ୟାଳୟ: ଛତ୍ରପୁର):** ଗୋପାଳପୁର ବେଳାଭୂମି, ତାରାତାରିଣୀ ପୀଠ ଓ ବ୍ରହ୍ମପୁର ପାଟ (GI)
- **12. ଜଗତସିଂହପୁର (ମୁଖ୍ୟାଳୟ: ଜଗତସିଂହପୁର):** ପାରାଦୀପ ବନ୍ଦର, ଝଙ୍କଡ଼ ମା’ ସାରଳା ପୀଠ ଓ ଗୋରେଖନାଥ
- **13. ଯାଜପୁର (ମୁଖ୍ୟାଳୟ: ଯାଜପୁର):** ମା’ ବିରଜା ପୀଠ, ରତ୍ନଗିରି-ଉଦୟଗିରି-ଲଳିତଗିରି ବୌଦ୍ଧ ତ୍ରିକୋଣ ଓ କଳିଙ୍ଗନଗର
- **14. ଝାରସୁଗୁଡ଼ା (ମୁଖ୍ୟାଳୟ: ଝାରସୁଗୁଡ଼ା):** ବୀର ସୁରେନ୍ଦ୍ର ସାଏ ବିମାନବନ୍ଦର ଓ ଇବ୍ ତାପଜ ବିଦ୍ୟୁତ୍ କେନ୍ଦ୍ର
- **15. କଳାହାଣ୍ଡି (ମୁଖ୍ୟାଳୟ: ଭବାନୀପାଟଣା):** କାର୍ଲାପାଟ ଅଭୟାରଣ୍ୟ, ଇନ୍ଦ୍ରାବତୀ ପ୍ରକଳ୍ପ ଓ ଅସୁରଗଡ଼ ଦୁର୍ଗ
- **16. କନ୍ଧମାଳ (ମୁଖ୍ୟାଳୟ: ଫୁଲବାଣୀ):** କନ୍ଧମାଳ ହଳଦୀ (GI ଟ୍ୟାଗ୍) ଓ ଦାରିଙ୍ଗବାଡ଼ି (ଓଡ଼ିଶାର କାଶ୍ମୀର)
- **17. କେନ୍ଦ୍ରାପଡ଼ା (ମୁଖ୍ୟାଳୟ: କେନ୍ଦ୍ରାପଡ଼ା):** ଭିତରକନିକା ଜାତୀୟ ଉଦ୍ୟାନ, ଗହିରମଥା କଇଁଛ ଓ ବଳଦେବଜୀଉ
- **18. କେନ୍ଦୁଝର (ମୁଖ୍ୟାଳୟ: କେନ୍ଦୁଝର):** ଘଟଗାଁ ମା’ ତାରିଣୀ ପୀଠ, ସାନଘାଗରା ଜଳପ୍ରପାତ ଓ ଖଣିଜ ଭଣ୍ଡାର
- **19. ଖୋର୍ଦ୍ଧା (ମୁଖ୍ୟାଳୟ: ଖୋର୍ଦ୍ଧା (ଭୁବନେଶ୍ୱର ରାଜଧାନୀ)):** ରାଜଧାନୀ ଭୁବନେଶ୍ୱର, ଲିଙ୍ଗରାଜ ମନ୍ଦିର, ନନ୍ଦନକାନନ, ଧଉଳି ଓ ପାଇକ ବିଦ୍ରୋହ (୧୮୧୭)
- **20. କୋରାପୁଟ (ମୁଖ୍ୟାଳୟ: କୋରାପୁଟ):** ଦେଓମାଳି (ସର୍ବୋଚ୍ଚ ଶୃଙ୍ଗ), କୋରାପୁଟ କଳାଜୀରା ଚାଉଳ (GI) ଓ କୋଟପାଡ଼ ବୟନ
- **21. ମାଲକାନଗିରି (ମୁଖ୍ୟାଳୟ: ମାଲକାନଗିରି):** ବାଲିମେଳା ଜଳଭଣ୍ଡାର, ବଣ୍ଡା ଘାଟି ଓ ଗୁରୁପ୍ରିୟା ସେତୁ
- **22. ମୟୂରଭଞ୍ଜ (ମୁଖ୍ୟାଳୟ: ବାରିପଦା):** ଶିମିଳିପାଳ ଜୈବମଣ୍ଡଳ, ମୟୂରଭଞ୍ଜ ଛଉ ନୃତ୍ୟ ଓ କାଇ ଚଟଣି (GI)
- **23. ନବରଙ୍ଗପୁର (ମୁଖ୍ୟାଳୟ: ନବରଙ୍ଗପୁର):** ପୋଡ଼ାଗଡ଼ ଐତିହାସିକ ସ୍ଥଳ ଓ ପାପଡ଼ାହାଣ୍ଡି ସ୍ୱାଧୀନତା ସ୍ମାରକୀ
- **24. ନୟାଗଡ଼ (ମୁଖ୍ୟାଳୟ: ନୟାଗଡ଼):** ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ (GI), କଣ୍ଟିଲୋ ନୀଳମାଧବ ଓ ଓଡ଼ଗାଁ ରଘୁନାଥ
- **25. ନୂଆପଡ଼ା (ମୁଖ୍ୟାଳୟ: ନୂଆପଡ଼ା):** ସୁନାବେଡ଼ା ଅଭୟାରଣ୍ୟ ଓ ପାତାଳଗଙ୍ଗା ତୀର୍ଥ
- **26. ପୁରୀ (ମୁଖ୍ୟାଳୟ: ପୁରୀ):** ଶ୍ରୀଜଗନ୍ନାଥ ମନ୍ଦିର, କୋଣାର୍କ ସୂର୍ଯ୍ୟ ମନ୍ଦିର, ପଟ୍ଟଚିତ୍ର (GI) ଓ ଚିଲିକା ହ୍ରଦ
- **27. ରାୟଗଡ଼ା (ମୁଖ୍ୟାଳୟ: ରାୟଗଡ଼ା):** ମା’ ମଝିଘରିଆଣୀ ପୀଠ, ନିୟମଗିରି ଓ ଲାଞ୍ଜିଆ ସଉରା ଚିତ୍ରକଳା (GI)
- **28. ସମ୍ବଲପୁର (ମୁଖ୍ୟାଳୟ: ସମ୍ବଲପୁର):** ହୀରାକୁଦ ବନ୍ଧ, ମା’ ସମଲେଶ୍ୱରୀ, ସମ୍ବଲପୁରୀ ବାନ୍ଧ ଶାଢ଼ୀ (GI) ଓ IIM
- **29. ସୁବର୍ଣ୍ଣପୁର (ମୁଖ୍ୟାଳୟ: ସୋନପୁର):** ବମକେଇ ଶାଢ଼ୀ (GI), ସୁରେଶ୍ୱରୀ ମନ୍ଦିର ଓ ମହାନଦୀ-ତେଲ ସଙ୍ଗମ
- **30. ସୁନ୍ଦରଗଡ଼ (ମୁଖ୍ୟାଳୟ: ସୁନ୍ଦରଗଡ଼):** ରାଉରକେଲା ଇସ୍ପାତ କାରଖାନା, ବିର୍ସା ମୁଣ୍ଡା ହକି ଷ୍ଟାଡିୟମ୍ ଓ ବେଦବ୍ୟାସ', '', '', '', '[]', '[]', '[{"label":"Interactive 30-District & 314-Block Atlas","url":"/odisha-special/"}]', '{}', '[{"id":"oq1","exam_tag":"OPSC OAS / Odisha History","question_en":"On which date was Odisha formed as India’s first province constituted on a linguistic basis?","question_or":"ଭାଷା ଭିତ୍ତିରେ ଗଠିତ ଭାରତର ପ୍ରଥମ ପ୍ରଦେଶ ଭାବେ ଓଡ଼ିଶା କେଉଁ ତାରିଖରେ ଗଠିତ ହୋଇଥିଲା?","options_en":["15 August 1947","1 April 1936","26 January 1950","1 November 1956"],"options_or":["୧୫ ଅଗଷ୍ଟ ୧୯୪୭","୧ ଏପ୍ରିଲ୍ ୧୯୩୬","୨୬ ଜାନୁଆରୀ ୧୯୫୦","୧ ନଭେମ୍ବର ୧୯୫୬"],"correct_index":1,"explanation_en":"Odisha became a separate linguistic province on 1 April 1936, celebrated every year as Utkal Divas (Odisha Day).","explanation_or":"୧ ଏପ୍ରିଲ୍ ୧୯୩୬ରେ ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର ଭାଷାଭିତ୍ତିକ ପ୍ରଦେଶ ଭାବେ ଗଠିତ ହୋଇଥିଲା, ଯାହା ଉତ୍କଳ ଦିବସ ଭାବେ ପାଳିତ ହୁଏ।"},{"id":"oq2","exam_tag":"OSSC CGL / GI Tags","question_en":"Which district of Odisha received the Geographical Indication (GI) tag for “Kanteimundi Brinjal”?","question_or":"ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା “କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ” ପାଇଁ ଭୌଗୋଳିକ ସୂଚକ (GI) ଟ୍ୟାଗ୍ ପାଇଛି?","options_en":["Kandhamal","Nayagarh","Koraput","Dhenkanal"],"options_or":["କନ୍ଧମାଳ","ନୟାଗଡ଼","କୋରାପୁଟ","ଢେଙ୍କାନାଳ"],"correct_index":1,"explanation_en":"Nayagarh Kanteimundi Brinjal was awarded the GI tag in 2024 alongside Cuttack Rupa Tarakasi and Koraput Kalajeera Rice.","explanation_or":"ନୟାଗଡ଼ କଣ୍ଟେଇମୁଣ୍ଡି ବାଇଗଣ ୨୦୨୪ରେ GI ଟ୍ୟାଗ୍ ଲାଭ କରିଥିଲା।"},{"id":"oq3","exam_tag":"OSSSC / Odisha Geography","question_en":"Which is the highest mountain peak in Odisha, located in the Eastern Ghats of Koraput district?","question_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ପୂର୍ବଘାଟ ପର୍ବତମାଳାରେ ଅବସ୍ଥିତ ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ କେଉଁଟି?","options_en":["Mahendragiri","Malayagiri","Deomali","Meghasani"],"options_or":["ମହେନ୍ଦ୍ରଗିରି","ମଳୟଗିରି","ଦେଓମାଳି","ମେଘାସନୀ"],"correct_index":2,"explanation_en":"Deomali in Koraput district is Odisha’s highest peak at approximately 1,672 metres above sea level.","explanation_or":"କୋରାପୁଟ ଜିଲ୍ଲାର ଦେଓମାଳି (ପ୍ରାୟ ୧,୬୭୨ ମିଟର) ଓଡ଼ିଶାର ସର୍ବୋଚ୍ଚ ପର୍ବତ ଶୃଙ୍ଗ।"},{"id":"oq4","exam_tag":"OAVS / Freedom Movement","question_en":"Who led the historic Paika Rebellion of 1817 in Khordha against British East India Company rule?","question_or":"୧୮୧୭ ମସିହାରେ ଖୋର୍ଦ୍ଧାରେ ବ୍ରିଟିଶ୍ ଶାସନ ବିରୁଦ୍ଧରେ ଐତିହାସିକ ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ କିଏ ନେଇଥିଲେ?","options_en":["Veer Surendra Sai","Buxi Jagabandhu","Jayee Rajaguru","Chakhi Khuntia"],"options_or":["ବୀର ସୁରେନ୍ଦ୍ର ସାଏ","ବକ୍ସି ଜଗବନ୍ଧୁ","ଜୟୀ ରାଜଗୁରୁ","ଚାଖି ଖୁଣ୍ଟିଆ"],"correct_index":1,"explanation_en":"Buxi Jagabandhu Bidyadhar Mohapatra led the Paika Rebellion of 1817 in Khordha.","explanation_or":"ବକ୍ସି ଜଗବନ୍ଧୁ ବିଦ୍ୟାଧର ମହାପାତ୍ର ୧୮୧୭ରେ ଖୋର୍ଦ୍ଧାର ପାଇକ ବିଦ୍ରୋହର ନେତୃତ୍ୱ ନେଇଥିଲେ।"},{"id":"oq5","exam_tag":"OTET / State Governance","question_en":"How many total Ramsar Wetlands of International Importance are located in Odisha?","question_or":"ଓଡ଼ିଶାରେ ମୋଟ କେତୋଟି ଆନ୍ତର୍ଜାତୀୟ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ରାମସାର ଆର୍ଦ୍ରଭୂମି (Ramsar Sites) ଅଛି?","options_en":["2","4","6","8"],"options_or":["୨","୪","୬","୮"],"correct_index":2,"explanation_en":"Odisha has 6 Ramsar sites: Chilika Lake, Bhitarkanika Mangroves, Satkosia Gorge, Tampara Lake, Hirakud Reservoir, and Ansupa Lake.","explanation_or":"ଓଡ଼ିଶାରେ ୬ଟି ରାମସାର ସ୍ଥଳ ଅଛି: ଚିଲିକା, ଭିତରକନିକା, ସାତକୋଶିଆ, ତାମ୍ପରା, ହୀରାକୁଦ ଓ ଅଂଶୁପା।"}]', 8, 'odisha-gk, 30-districts, 314-blocks, revenue-divisions, odisha-special, atlas', 'Odisha', 1, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-results-opsc-oas-cutoff', 'opsc-oas-prelims-cutoff-merit-benchmark-guide', 'exam-strategy', 'OPSC OAS / OCS Prelims Category-Wise Cut-Off & Safe Score Benchmark Guide', 'OPSC OAS / OCS ପ୍ରିଲିମ୍ସ ବର୍ଗ-ଅନୁଯାୟୀ କଟଅଫ୍ ଓ ସୁରକ୍ଷିତ ସ୍କୋର୍ ଗାଇଡ୍', 'Official OPSC OCS GS Paper-I category-wise cut-off benchmarks (UR 76.09 / Female 69.70, SEBC 73.32, SC 56.92, ST 44.94) with negative marking margin analysis and Mains qualification strategy.', 'OPSC OCS ପ୍ରିଲିମ୍ସ GS ପେପର୍-୧ ବର୍ଗ-ଅନୁଯାୟୀ କଟଅଫ୍ (UR 76.09, SEBC 73.32, SC 56.92, ST 44.94) ଏବଂ ନେଗେଟିଭ୍ ମାର୍କିଂ ବିଶ୍ଳେଷଣ।', '[]', '## OPSC OAS / OCS Prelims Official Cut-Off Benchmarks (GS Paper-I, 200 Marks)

- **UR (General):** 76.09 (Male) · 69.70 (Women)
- **SEBC:** 73.32 (Male) · 65.41 (Women)
- **SC:** 56.92 (Male) · 50.49 (Women)
- **ST:** 44.94 (Male) · 43.45 (Women)
- **PwBD:** 45.00 – 50.00 (Category-dependent)

### How to Estimate Your Rank on /results/
Use the interactive **Odisha Result, Cut-Off & Merit Rank Estimator** on `/results/` to calculate net marks after 1/3rd negative marking and verify CSAT Paper-II (66/200 qualifying) readiness.', '## OPSC OAS / OCS ପ୍ରିଲିମ୍ସ କଟଅଫ୍ ମାନଦଣ୍ଡ (GS ପେପର୍-୧, ୨୦୦ ମାର୍କ)

- **UR:** 76.09 (ପୁରୁଷ) · 69.70 (ମହିଳା)
- **SEBC:** 73.32 (ପୁରୁଷ) · 65.41 (ମହିଳା)
- **SC:** 56.92 · **ST:** 44.94

`/results/` ପୃଷ୍ଠାରେ ଥିବା ଇଣ୍ଟରାକ୍ଟିଭ୍ କଟଅଫ୍ କାଲକୁଲେଟର ବ୍ୟବହାର କରି ନିଜର ନେଟ୍ ସ୍କୋର୍ ଯାଞ୍ଚ କରନ୍ତୁ।', '', '', '', '[]', '[]', '[{"label":"OPSC Results Portal","url":"https://www.opsc.gov.in"},{"label":"Interactive Cut-Off Estimator","url":"/results/"}]', '{}', '', 7, 'results, cutoff, opsc, oas, merit list, prelims', 'Odisha', 1, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-results-ossc-osssc-cutoff', 'ossc-cglre-osssc-combined-oprb-cutoff-archive', 'exam-strategy', 'OSSC CGLRE, OSSSC Combined (RI/ARI/Amin/PEO) & OPRB Police SI Cut-Off Archive', 'OSSC CGLRE, OSSSC (RI/ARI/ଅମିନ୍/PEO) ଓ OPRB ପୋଲିସ୍ SI କଟଅଫ୍ ସଙ୍କଳନ', 'Consolidated normalized CBT cut-off trends for OSSC CGLRE (150M), OSSSC Combined District Cadre (100M/180M), and OPRB Police SI (300M) across UR, SEBC, SC, ST, Women, and Ex-Servicemen.', 'OSSC CGLRE, OSSSC ଜିଲ୍ଲା କ୍ୟାଡର୍ (RI/ARI/ଅମିନ୍/PEO) ଏବଂ OPRB ପୋଲିସ୍ SI ପରୀକ୍ଷାର ପୂର୍ବ ବର୍ଷ କଟଅଫ୍ ଓ ମେଧା ତାଲିକା ବିଶ୍ଳେଷଣ।', '[]', '## Key Odisha CBT Recruitment Cut-Off Reference

- **OSSC CGLRE Prelims (150 Marks):** UR 106.50 (W: 97.50) · SEBC 104.25 (W: 94.25) · SC 84.75 · ST 66.25
- **OSSSC Combined RI/ARI/Amin Prelims:** Safe target 68%–74% (UR/SEBC) after 0.25/0.33 negative marking
- **OPRB Odisha Police SI:** Written + Physical Efficiency Test qualification checklist

Check live scorecards and merit PDFs directly on `/results/`.', '## ଓଡ଼ିଶା CBT ପରୀକ୍ଷା କଟଅଫ୍ ରେଫରେନ୍ସ

- **OSSC CGLRE ପ୍ରିଲିମ୍ସ (୧୫୦ ମାର୍କ):** UR 106.50 · SEBC 104.25 · SC 84.75 · ST 66.25
- **OSSSC RI/ARI/Amin:** ୬୮%–୭୪% ସୁରକ୍ଷିତ ଲକ୍ଷ୍ୟ ସ୍କୋର୍।', '', '', '', '[]', '[]', '[{"label":"OSSC Official Results","url":"https://www.ossc.gov.in"},{"label":"OSSSC Official Portal","url":"https://www.osssc.gov.in"}]', '{}', '', 7, 'results, cutoff, ossc cgl, osssc ri ari amin peo, oprb si, merit list', 'Odisha', 0, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-admissions-sams-odisha', 'sams-odisha-plus2-plus3-pg-bed-admissions-counselling', 'how-to', 'SAMS Odisha Admission & Counselling Guide (+2, +3 UG, CPET PG & State B.Ed./M.Ed.)', 'SAMS ଓଡ଼ିଶା ନାମଲେଖା ଓ କାଉନସେଲିଂ ଗାଇଡ୍ (+୨, +୩ ସ୍ନାତକ, CPET PG ଓ B.Ed.)', 'Complete CAF registration, choice locking, Freeze/Float/Slide allotment rules, Intimation Letter download, and SPOT admission checklist on samsodisha.gov.in across all 30 Odisha districts.', 'samsodisha.gov.in ପୋର୍ଟାଲ୍ ମାଧ୍ୟମରେ +୨, +୩ UG, CPET PG ଓ ରାଜ୍ୟ B.Ed./D.El.Ed. ନାମଲେଖା ପାଇଁ CAF ପଞ୍ଜୀକରଣ, ଫ୍ରିଜ୍/ଫ୍ଲୋଟ୍/ସ୍ଲାଇଡ୍ ଓ SPOT ରାଉଣ୍ଡ ସମ୍ପୂର୍ଣ୍ଣ ନିୟମାବଳୀ।', '[]', '## SAMS Odisha Unified e-Admission Workflow

1. **Common Application Form (CAF):** Register mobile & email on `https://samsodisha.gov.in`, enter HSC/+2/UG marks, and select preferred institutions.
2. **Slide / Float / Freeze Options:** After Round-1 allotment, choose **Freeze** to lock your seat, or **Slide/Float** for higher-preference upgradation after paying the admission fee online.
3. **Mandatory Reporting Documents:** Intimation Letter, original SLC/CLC, Conduct Certificate, Marksheets, Aadhaar, Resident & Caste Certificate (e-District), and passport photos.', '## SAMS ଓଡ଼ିଶା ଇ-ନାମଲେଖା ପ୍ରକ୍ରିୟା

1. **CAF ପଞ୍ଜୀକରଣ:** `https://samsodisha.gov.in` ରେ ଅନଲାଇନ୍ ଫର୍ମ ପୂରଣ ଓ କଲେଜ୍ ବିକଳ୍ପ ଚୟନ।
2. **Freeze / Slide / Float:** ସିଟ୍ ଆଲଟମେଣ୍ଟ ପରେ ଅନଲାଇନ୍ ଫି ଦାଖଲ ଓ ଅପଗ୍ରେଡେସନ୍ ଚୟନ।
3. **ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର:** ଇଣ୍ଟିମେସନ୍ ଲେଟର୍, ମୂଳ SLC/CLC, ମାର୍କସିଟ୍, ଆଧାର ଓ ଜାତି/ବାସିନ୍ଦା ପ୍ରମାଣପତ୍ର।', '', '', '', '[]', '[]', '[{"label":"SAMS Odisha Portal","url":"https://samsodisha.gov.in/"},{"label":"Live Admissions Tracker","url":"/admissions/"}]', '{}', '', 7, 'admissions, counselling, sams odisha, plus2, plus3, cpet pg, bed, results', 'Odisha', 1, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');
INSERT OR IGNORE INTO informative_guides (id, slug, category, title_en, title_or, summary_en, summary_or, takeaways_json, body_en, body_or, cover_image, cover_caption_en, cover_caption_or, photos_json, pdfs_json, links_json, related_cta_json, quiz_json, read_minutes, tags, scope, is_pinned, is_exam, status, author_email, created_at, updated_at) VALUES ('ig-admissions-ojee-dtet-itep', 'ojee-dtet-diploma-iti-ncet-itep-counselling-guide', 'how-to', 'OJEE (B.Tech/MBA/MCA/B.Pharm), DTE&T Diploma/ITI & NCET 4-Year ITEP Counselling Guide', 'OJEE, DTE&T ଡିପ୍ଲୋମା/ITI ଓ ୪-ବର୍ଷୀୟ ITEP B.Ed. କାଉନସେଲିଂ ମାର୍ଗଦର୍ଶିକା', 'Step-by-step JEE Main / OJEE rank counselling, mock seat allotment, document verification nodal centres, DTE&T Polytechnic/ITI admission, and NTA NCET 4-Year Integrated B.Ed. (ITEP) Odisha college seats.', 'OJEE କାଉନସେଲିଂ (B.Tech/MBA/MCA/B.Pharm), DTE&T ଡିପ୍ଲୋମା/ITI ନାମଲେଖା ଏବଂ ଓଡ଼ିଶାର ସରକାରୀ ମହାବିଦ୍ୟାଳୟରେ ୪-ବର୍ଷୀୟ ITEP B.Ed. କାଉନସେଲିଂ ଗାଇଡ୍।', '[]', '## Technical & Teacher-Ed Counselling Portals in Odisha

- **OJEE Counselling (`ojee.nic.in`):** Covers JEE Main B.Tech, Lateral Entry B.Tech, MBA, MCA, M.Tech & B.Pharm across VSSUT Burla, OUTR Bhubaneswar, IGIT Sarang, and government/private colleges.
- **DTE&T Odisha (`skill.samsodisha.gov.in`):** Class 10th/+2 merit-based admission into Govt Polytechnics (3-Yr Engineering Diploma) and Govt ITIs.
- **NCET 4-Year ITEP:** Integrated B.A. B.Ed. / B.Sc. B.Ed. admissions in NCTE-approved Odisha autonomous colleges & central institutions.', '## ବୈଷୟିକ ଓ ଶିକ୍ଷକ ଶିକ୍ଷା କାଉନସେଲିଂ

- **OJEE (`ojee.nic.in`):** VSSUT ବୁର୍ଲା, OUTR ଭୁବନେଶ୍ୱର, IGIT ସାରଙ୍ଗ ସମେତ B.Tech, MBA, MCA, B.Pharm ନାମଲେଖା।
- **DTE&T ଓଡ଼ିଶା:** ସରକାରୀ ପଲିଟେକ୍ନିକ୍ ଡିପ୍ଲୋମା ଓ ITI ନାମଲେଖା।
- **NCET ITEP:** ୪-ବର୍ଷୀୟ ଇଣ୍ଟିଗ୍ରେଟେଡ୍ B.Ed. ନାମଲେଖା।', '', '', '', '[]', '[]', '[{"label":"OJEE Official Portal","url":"https://ojee.nic.in/"},{"label":"Admissions & Counselling Hub","url":"/admissions/"}]', '{}', '', 7, 'admissions, counselling, ojee, btech, mba, mca, diploma, iti, ncet, itep, cutoffs', 'Odisha', 0, 1, 'published', '', '2026-11-29T04:02:01.443Z', '2026-11-29T04:02:01.443Z');

INSERT OR IGNORE INTO homepage_blocks (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_en, icon, href, cta_label_en, cta_label_or, accent_variant, sort_order, is_published, clicks_count, meta_json, updated_at) VALUES ('hp_sync_jobs_command', 'action_hub', 'Live Odisha & National Jobs Hub', 'ଲାଇଭ୍ ଓଡ଼ିଶା ଓ ଜାତୀୟ ନିଯୁକ୍ତି ହବ୍', 'Verified OPSC, OSSC, OSSSC, OAVS, University & NVS Walk-In Notices', '', 'LIVE D1', '💼', '/jobs/', 'Explore Jobs →', '', '', 1, 1, 0, '{}', '2026-11-29 04:02:01');
INSERT OR IGNORE INTO homepage_blocks (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_en, icon, href, cta_label_en, cta_label_or, accent_variant, sort_order, is_published, clicks_count, meta_json, updated_at) VALUES ('hp_sync_careers_18_roadmaps', 'opportunity_compass', '18 Bilingual Career Roadmaps & ORSP Pay Explorer', '୧୮ କ୍ୟାରିୟର୍ ରୋଡମ୍ୟାପ୍ ଓ ORSP ବେତନ ଗାଇଡ୍', 'Civil Services, PSU GATE, Banking, Healthcare, Agriculture & Post-10th/+2 Pathways', '', '18 TRACKS', '🧭', '/careers/', 'Open Roadmaps →', '', '', 2, 1, 0, '{}', '2026-11-29 04:02:01');
INSERT OR IGNORE INTO homepage_blocks (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_en, icon, href, cta_label_en, cta_label_or, accent_variant, sort_order, is_published, clicks_count, meta_json, updated_at) VALUES ('hp_sync_odisha_atlas_30', 'trending_topics', 'Odisha Special: 30-District & 314-Block Atlas + GI Tags', 'ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର: ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ଆଟଲାସ୍', 'Revenue divisions, headquarters, Ramsar wetlands, GI crafts & exam MCQs', '', '30 DISTRICTS', '🗺️', '/odisha-special/', 'Open Atlas →', '', '', 3, 1, 0, '{}', '2026-11-29 04:02:01');

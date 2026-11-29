# CS Odisha (`csodisha.com`) — Full-Website Content Audit Manifest (Read-Only)

> **Audit Date:** 2026-11-29 · **Repository Commit:** `05535d73` (v463) · **Mode:** **STRICT READ-ONLY** (zero D1 rows deleted/modified, zero existing site files altered).
> **Database Audited:** Cloudflare D1 `cso-database` (remote, 280 total tables scanned).
> **Purpose:** Complete item-by-item inventory of every D1 row, static HTML card, client JS fallback/demo default, Worker API fallback library, and SQL/MJS seed script, classified into **BUCKET A (KEEP)**, **BUCKET B (DELETE)**, and **BUCKET C (REVIEW)**.

---

## Executive Summary & Bucket Totals

| Audit Dimension | Total Scanned | Bucket A — KEEP (Owner Real Content) | Bucket B — DELETE (Mock / Demo / Stub / Junk) | Bucket C — REVIEW (Utilities / Evergreen / Scaffolding) |
|---|---:|---:|---:|---:|
| **Primary D1 Content Tables** (`job_articles`, `scheme_articles`, `study_articles`, `informative_guides`, `cso_current_affairs`, `community_posts`, `careers_articles`, `about_articles`) | **68 rows** | **15 rows** (5 jobs, 6 guides, 4 CA) | **5 rows** (5 seeded `community_posts`) | **48 rows** (18 careers, 12 schemes, 7 study tracks, 9 v461 guides, 2 about) |
| **D1 Homepage, Drafts, Media & Site Meta** (`homepage_blocks`, `crawl_gov_drafts`, `site_pages`, `about_official_sources`, `media_files`, `media_assets`, `cso_latest_updates_meta`) | **138 rows** | **27 rows** (2 HP updates, 4 meta, 16 media files, 5 media assets) | **51 rows** (31 broken scraper drafts, 7 system dummy media, 1 orphan meta, 12 stale/filler HP blocks) | **60 rows** (26 structural HP blocks, 23 `site_pages`, 11 `.gov.in` official sources) |
| **D1 Taxonomy & Config Tables** (`job/scheme/study/community/career/about_taxonomy_nodes`, `exam_taxonomy`, `nav_*`, `content_categories`, `candidate_*`, `editorial/career_snippets`, `community_reward_rules`) | **347 rows** | **2 rows** (2 owner-created `job_taxonomy_nodes`: Teaching → OAVS) | **98 rows** (30 legacy/orphan `scheme_taxonomy_nodes`, 42 legacy/orphan `study_taxonomy_nodes`, 26 legacy/orphan `community_taxonomy_nodes`) | **247 rows** (48 job tax, 24 active scheme tax, 16 active study tax, 4 active comm tax, 38 career tax, 18 about tax, 44 exam tax, 55 nav/snippets/candidate config) |
| **D1 Legacy/Secondary Batch Tables** (`urc_*`, `mkt_*`, `comm_*`, `fin_*`, `edu_*`) | **54 rows** | **3 rows** (3 real owner rows in `urc_users`) | **47 rows** (8 fake/test `urc_users`, 11 fake `urc_*` Q&A/comments/errata/mod, 10 fake `mkt_*` sponsors/banners, 4 fake `comm_*` alerts, 10 fake `fin_*` products/plans, 4 `edu_*` seed rows) | **4 rows** (`edu_tools_registry` 4 calculator definitions) |
| **TOTAL D1 ROWS AUDITED (All Non-Empty Content / Taxonomy / Legacy Tables)** | **607 rows** | **47 rows** | **201 rows** | **359 rows** |
| **Empty D1 Content Tables Verified** (`mock_tests`, `mock_questions`, `support_tickets`, `about_public_inquiries`, `community_post_replies`, `posts`, `resources`, `*_directory_*`, etc.) | **36 tables (0 rows)** | 0 | 0 | 0 |
| **Static HTML Fallback Cards** (`index.html`) | **27 `<article>` cards** | **5 cards** (real owner notices; note #11 & #12 have slug mismatch) | **20 cards** (generic/placeholder hub fallback cards) | **2 cards** (Quick-Launch Results & Admissions utility hub cards) |
| **Client JS / Worker Mock & Stub Code** | **12 code locations + 15 seed/enrichment files** | **2 dedicated notice SQL scripts + 1 hosted PDF** (`assets/docs/`) | **9 mock arrays/defaults** (`sampleLedger` "Total Applied: 2", `FALLBACK_NOTICES`, `FALLBACK_ITEMS`, `DEFAULT_NOTICES`, `CURATED_BULLETINS`, `CURATED_SCHEDULE`, `EXAM_COUNTDOWNS`) + **10 stub string locations** (`As per scheme norms`, `Eligible Citizens`) + **6 legacy seed scripts** + **8 legacy enrichment libs** | **35+ interactive evergreen utilities** (30-District/314-Block Atlas, 18 Roadmaps, Eligibility/Scholarship Finders, 5 Commission Helpdesks, ORSP/Tax/Pension/Arrear/CGPA/Negative-Marking calculators, 75-MCQ mock banks, 30 GK flashcards) |

### Critical Structural Findings Highlighted by This Audit
1. **Pre-filled Demo Tracker ("Total Applied: 2"):** `assets/js/application-status-grievance-tracker.js:L167-L184` calls `sampleLedger()` whenever `localStorage['cso_personal_applications_ledger_v1']` is empty, injecting 2 fake entries (`SAMPLE-0001` OSSC CGLRE & `SAMPLE-0002` OSSSC RI/ARI/Amin).
2. **Hardcoded Mock Notices Always Mixed Into Live Pages:**
   - `assets/js/current-affairs-hub.js:L733` executes `liveCa.concat(CURATED_BULLETINS)`, unconditionally appending 6 synthetic Nov 2026 bulletins below the 4 real D1 bulletins.
   - `assets/js/exam-calendar-tracker.js:L385` executes `mergeD1Items(CURATED_SCHEDULE, items)`, injecting 7 hardcoded 2026–27 exam dates alongside live D1 items.
   - `assets/js/mock-tests-hub.js:L36-L97` renders 6 hardcoded `EXAM_COUNTDOWNS` with fabricated 2027 dates (e.g., OAVS `18 Jan 2027`, OPSC OAS `14 Mar 2027`).
   - `assets/js/qr-flyer-generator.js:L266-L311`, `assets/js/weekly-digest-composer.js:L24-L97`, `assets/js/subscription-alert-hub.js:L40-L91`, and `assets/js/multi-post-eligibility-matrix.js:L32-L145` ship hardcoded 2026 OPSC/OSSC/OSSSC/OPRB fallback notices.
3. **Broken Cross-Generation Taxonomy Split (`scheme_taxonomy_nodes`, `study_taxonomy_nodes`, `community_taxonomy_nodes`):**
   - Migrations `0019`, `0020`/`0021`, and `0022` unpublished old L1 nodes (`is_published = 0`) while leaving **78 legacy L2/L3 child rows still `is_published = 1`** pointing at unpublished parents.
   - Worse: `scripts/seed-full-site-admin-sync-v461.sql` linked all 12 `scheme_articles` to the **unpublished** migration `0139` L1 IDs (`stax_l1_odisha`, `stax_l1_central`) rather than the 6 active `0019` L1 IDs (`stax_l1_odisha_welfare`, etc.).
4. **Stub Fallback Strings (`"As per scheme norms"` / `"Eligible Citizens"`):** Rendered in `functions/_lib/schemes-directory-ssr.js:L327-L328`, auto-inserted by `functions/_lib/schemes-directory-studio.js:L471`, and used as JSON-LD/broadcast fallbacks in `assets/js/schemes-portal.js:L299` and `admin/schemes-publishing-studio.js:L134,L140`.
5. **Broken Scraper Queue (`crawl_gov_drafts` — 31 rows):** Contains raw scraped navigation chrome (`"Advertisements"`, `"Notifications"`, `"![revised_syllabus"`, `"![youtube_online"`, `"SS Recruitment 2016"`).
6. **Fake Seeded Personas & Sponsors (Nov 17 Legacy Batch):** `urc_users`, `urc_comments`, `urc_student_questions`, `urc_error_reports`, `urc_topic_suggestions`, `urc_moderation_queue`, `mkt_sponsors`, `mkt_promo_*`, `comm_*_alerts`, and `fin_*` contain synthetic personas (`ananya.balasore@example.in`, `debasis.khordha@example.in`, `partners@kalingaias.example`, `sales@utkalvidya.example`) and demo paid kits.
7. **Broken Static Link Slugs on `index.html`:** Cards #11 and #12 on `index.html:L363,L370` link to shortened slugs (`/guides/ugc-net-december-2026-schedule-nta-guidelines`, `/guides/ctet-february-2026-information-bulletin-syllabus-guide`) that differ from the actual D1 slugs in `informative_guides`.

---

## Section 1 — Complete Remote D1 Database Audit (`cso-database`)

### 1.1 `job_articles` (5 rows — ALL BUCKET A)

| # | ID | Slug | Title | Status | Published / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| 1 | `job_mmu_bhawanipatna_itep_2026` | `mmu-bhawanipatna-itep-teaching-recruitment-2026` | Maa Manikeshwari University (MMU) Bhawanipatna Walk-in: 31 ITEP Teaching Posts | published (notification) | 2026-11-27 02:14:53 / 2026-11-27 02:35:58 | Manual Admin Studio publish (`cso_usr_mwdleu6k_1rfgh`, `audit_log` #1189/#1194) | **A (KEEP)** |
| 2 | `job_cbse_ctet_dec_2026_22nd_edition` | `cbse-ctet-december-2026-22nd-edition-exam-dates-admit-card-notice` | CTET December 2026 (22nd Edition) Exam Dates, City Slip & Admit Card Schedule | published (admit_card) | 2026-11-27 01:51:21 / 2026-11-27 02:03:56 | Manual Admin Studio publish (`cso_usr_mwdleu6k_1rfgh`, `audit_log` #1192) | **A (KEEP)** |
| 3 | `job_bse_odisha_osstet_result_2026` | `bse-odisha-osstet-result-2026-scorecard-certificate-omr` | BSE Odisha OSSTET Result 2026 Out (79.15% Pass): Direct Link, Certificate & OMR Sheet | published (result) | 2026-11-27 02:36:18 / 2026-11-27 02:36:18 | Owner-published official BSE Odisha Press Note (Nov 27) | **A (KEEP)** |
| 4 | `job_sb_womens_college_cuttack_itep_2027_28` | `sb-womens-college-cuttack-itep-guest-faculty-2027-28` | Shailabala Women's (Auto.) College, Cuttack — ITEP Guest Faculty Recruitment 2027–28 (10 Posts) | published (notification) | 2026-11-28 17:02:30 / 2026-11-28 17:02:30 | Owner dedicated notice script (`scripts/seed-sb-womens-college-cuttack-itep-2027-28.sql`, commit `1e99d005`) | **A (KEEP)** |
| 5 | `job_jnv_sundargarh_contractual_teacher_2026_27` | `jnv-sundargarh-contractual-teacher-walk-in-2026-27` | PM SHRI School JNV Sundargarh — Contractual Teacher Recruitment 2026–27 (05 Posts) | published (notification) | 2026-11-29 03:25:06 / 2026-11-29 03:25:06 | Owner dedicated notice script (`scripts/seed-jnv-sundargarh-contractual-teacher-2026-27.sql`, commit `5662c48e`, hosted PDF) | **A (KEEP)** |

### 1.2 `informative_guides` (15 rows — 6 BUCKET A, 9 BUCKET C)

| # | ID | Slug | Title | Status | Created / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| 1 | `guide_oavs_recruitment_2026_advt_1` | `oavs-recruitment-2026-advt-1-2026-815-posts-complete-guide` | OAVS Recruitment 2026 (Advt. No. 1/2026): Complete Verbatim Guide to 815 Regular Principal & Teacher Posts | published (exam-strategy) | 2026-11-26T11:39:30.858Z / 2026-11-26T11:39:30.858Z | Owner-authored official guide (Nov 26–27) | **A (KEEP)** |
| 2 | `guide_oavs_2026_remaining_days_strategy` | `oavs-recruitment-2026-remaining-days-preparation-strategy-expected-exam-date` | OAVS Recruitment 2026 Remaining Days Preparation Strategy & Expected Exam Date (25-Day Blueprint) | published (exam-strategy) | 2026-11-26T12:06:08.646Z / 2026-11-26T12:06:08.646Z | Owner-authored official guide (Nov 26–27) | **A (KEEP)** |
| 3 | `guide_ugc_net_dec_2026_schedule_nta` | `ugc-net-december-2026-complete-exam-schedule-subject-wise-dates-and-key-nta-guidelines` | UGC NET December 2026: Complete Exam Schedule, Subject-Wise Dates & Key NTA Guidelines | published (exam-strategy) | 2026-11-27 01:11:20 / 2026-11-27T01:33:33.513Z | Owner-authored official guide (Nov 26–27) | **A (KEEP)** |
| 4 | `guide_ctet_feb_2026_bulletin_syllabus` | `ctet-february-2026-complete-information-bulletin-detailed-syllabus-fee-rules-and-odisha-centres` | CTET February 2026: Complete Information Bulletin, Detailed Syllabus, Fee Rules & Odisha Centres | published (exam-strategy) | 2026-11-27 01:11:20 / 2026-11-27T01:26:01.490Z | Owner-authored official guide (Nov 26–27) | **A (KEEP)** |
| 5 | `guide_cbse_ctet_dec_2026_22nd_edition` | `cbse-ctet-december-2026-22nd-edition-exam-dates-admit-card-notice` | CTET December 2026 (22nd Edition) Exam Dates, City Slip & Admit Card Schedule | published (exam-strategy) | 2026-11-27 01:53:21 / 2026-11-27 01:53:21 | Owner-authored official guide (Nov 26–27) | **A (KEEP)** |
| 6 | `guide_bse_odisha_osstet_result_2026` | `bse-odisha-osstet-result-2026-scorecard-certificate-omr` | BSE Odisha OSSTET Result 2026 Out (79.15% Pass): Direct Link, Certificate & OMR Sheet | published (exam-strategy) | 2026-11-27 02:36:18 / 2026-11-27 02:36:18 | Owner-authored official guide (Nov 26–27) | **A (KEEP)** |
| 7 | `ig-od-hist-timeline` | `odisha-special-od-hist-timeline` | Odisha History Milestone Capsule: Kalinga War (261 BCE) to Utkal Divas (1 April 1936) | published (odisha-gk) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 8 | `ig-od-geo-rivers` | `odisha-special-od-geo-rivers` | Odisha Geography, River Basins & Ramsar Wetlands High-Yield Notes | published (odisha-gk) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 9 | `ig-od-gi-tags-art` | `odisha-special-od-gi-tags-art` | Complete Odisha GI Tags, Classical Odissi & Heritage Crafts Compendium (2026) | published (odisha-gk) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 10 | `ig-od-gov-polity` | `odisha-special-od-gov-polity` | Odisha State Governance: 147 Assembly Seats, 21 Lok Sabha, 3 Revenue Divisions & Public Schemes | published (odisha-gk) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 11 | `ig-odisha-30-district-atlas-master` | `odisha-30-districts-314-blocks-official-atlas-compendium` | Odisha 30-District & 314-Block Official Revenue Division Atlas & GI Tags Directory | published (odisha-gk) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 12 | `ig-results-opsc-oas-cutoff` | `opsc-oas-prelims-cutoff-merit-benchmark-guide` | OPSC OAS / OCS Prelims Category-Wise Cut-Off & Safe Score Benchmark Guide | published (exam-strategy) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 13 | `ig-results-ossc-osssc-cutoff` | `ossc-cglre-osssc-combined-oprb-cutoff-archive` | OSSC CGLRE, OSSSC Combined (RI/ARI/Amin/PEO) & OPRB Police SI Cut-Off Archive | published (exam-strategy) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 14 | `ig-admissions-sams-odisha` | `sams-odisha-plus2-plus3-pg-bed-admissions-counselling` | SAMS Odisha Admission & Counselling Guide (+2, +3 UG, CPET PG & State B.Ed./M.Ed.) | published (how-to) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 15 | `ig-admissions-ojee-dtet-itep` | `ojee-dtet-diploma-iti-ncet-itep-counselling-guide` | OJEE (B.Tech/MBA/MCA/B.Pharm), DTE&T Diploma/ITI & NCET 4-Year ITEP Counselling Guide | published (how-to) | 2026-11-29T04:02:01.443Z / 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |

### 1.3 `cso_current_affairs` (4 rows — ALL BUCKET A)

| # | ID | Slug | Title | Status | Created / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| 1 | `ca-2026-11-26-ug-net-december-2026-exam-city-intimatio` | `ca-2026-11-26-ug-net-december-2026-exam-city-intimatio` | UGC NET December 2026 City Intimation Slip Out Now | published (Exam Special) | 2026-11-26T00:39:54.768Z / 2026-11-26T00:39:54.768Z | Owner-published exam/result alert (Nov 26–27) | **A (KEEP)** |
| 2 | `ca-2026-11-27-ugc-net-december-2026-schedule-guide` | `ca-2026-11-27-ugc-net-december-2026-schedule-guide` | UGC NET December 2026 Complete Schedule (Dec 14–18 & 21), Odia Exam Date & NTA Guidelines | published (Exam Alert) | 2026-11-27 01:11:20 / 2026-11-27 01:11:20 | Owner-published exam/result alert (Nov 26–27) | **A (KEEP)** |
| 3 | `ca-2026-11-27-cbse-ctet-22nd-edition-dec-2026-notice` | `ca-2026-11-27-cbse-ctet-22nd-edition-dec-2026-notice` | CTET December 2026 (22nd Edition) Exam Dates, City Slip & Admit Card Schedule | published (Exam Alert) | 2026-11-27 01:53:21 / 2026-11-27 01:53:21 | Owner-published exam/result alert (Nov 26–27) | **A (KEEP)** |
| 4 | `ca-2026-11-27-bse-odisha-osstet-result-2026` | `ca-2026-11-27-bse-odisha-osstet-result-2026` | BSE Odisha OSSTET Result 2026 Out (79.15% Pass): Direct Link, Certificate & OMR Sheet | published (Odisha) | 2026-11-27 02:36:18 / 2026-11-27 02:36:18 | Owner-published exam/result alert (Nov 26–27) | **A (KEEP)** |

### 1.4 `scheme_articles` (12 rows — ALL BUCKET C · v461 Synced Reference Profiles)

> **Note:** All 12 rows were inserted in one batch at `2026-11-29T04:02:01.443Z` via `scripts/seed-full-site-admin-sync-v461.sql` (mirroring `FLAGSHIP_ODISHA_WELFARE_SCHEMES` + `FLAGSHIP_SCHOLARSHIPS`). None were individually authored in Admin Studio, and their `category_l1_id` points to unpublished migration-0139 taxonomy IDs (`stax_l1_odisha`, `stax_l1_central`). Classify as **BUCKET C (REVIEW)** — keep & re-link to active `0019` taxonomy if desired as evergreen welfare reference cards, or delete if owner prefers a 100% owner-authored Schemes directory.

| # | ID | Slug | Title | Status | Published / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| 1 | `sch-odisha-subhadra-yojana` | `subhadra-yojana-odisha-women-dbt` | SUBHADRA Yojana — ₹50,000 Direct Benefit Transfer for Odisha Women | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 2 | `sch-odisha-cm-kisan` | `cm-kisan-odisha-farmer-assistance` | CM-KISAN Odisha — Kharif & Rabi Cultivation Assistance + Krushi Vidya Nidhi | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 3 | `sch-odisha-gjay-ayushman` | `gopabandhu-jana-arogya-yojana-odisha-health` | Gopabandhu Jana Arogya Yojana (GJAY) & Ayushman Bharat Cashless Health Cover | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 4 | `sch-odisha-mbpy-pension` | `madhu-babu-pension-yojana-ssepd-odisha` | Madhu Babu Pension Yojana (MBPY) — Enhanced Monthly Social Security Pension | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 5 | `sch_portal_odisha_post_matric` | `scholarship-odisha-post-matric` | Odisha Post-Matric Scholarship (SC / ST / OBC / SEBC / EBC) | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 6 | `sch_portal_odisha_pre_matric` | `scholarship-odisha-pre-matric` | Odisha Pre-Matric Scholarship (Class 9–10 SC / ST / OBC) | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 7 | `sch_portal_odisha_e_medhabruti` | `scholarship-odisha-e-medhabruti` | e-Medhabruti Merit Scholarship (UG / PG / Technical & Professional) | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 8 | `sch_portal_gopabandhu_sikhya_sahayata` | `scholarship-gopabandhu-sikhya-sahayata` | Gopabandhu Sikhya Sahayata Yojana (UG / PG Financial Aid) | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 9 | `sch_portal_nirman_shramik_education` | `scholarship-nirman-shramik-education` | Nirman Shramik Kalyan Yojana (Education Assistance for Worker Wards) | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 10 | `sch_portal_kalia_chhatra_brutti` | `scholarship-kalia-chhatra-brutti` | KALIA Chhatra Brutti (Scholarship for Farmers’ Children) | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 11 | `sch_portal_sudakshya_girls_stipend` | `scholarship-sudakshya-girls-stipend` | Sudakshya Technical Stipend for Girl Students (ITI / Polytechnic) | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 12 | `sch_portal_nsp_central_sector_nmms` | `scholarship-nsp-central-sector-nmms` | National Scholarship Portal (NSP) — Central Sector & NMMS Scholarship | published (active) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |

### 1.5 `study_articles` (7 rows — ALL BUCKET C · v461 Synced Exam Track Guides)

> **Note:** All 7 rows were inserted at `2026-11-29T04:02:01.443Z` via `scripts/seed-full-site-admin-sync-v461.sql` (mirroring `FLAGSHIP_EXAM_TRACKS` in `functions/api/public/exams-hub.js`).

| # | ID | Slug | Title | Status | Published / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| 1 | `study_track_oavs_2026` | `exam-track-oavs-2026-syllabus-pattern-prep` | OAVS Teacher & Principal Recruitment 2026 — Official Exam Pattern, Syllabus & Countdown Guide | published (OAVS (Govt. of Odisha)) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 2 | `study_track_opsc_oas` | `exam-track-opsc-oas-syllabus-pattern-prep` | OPSC Odisha Civil Services (OAS) — Official Exam Pattern, Syllabus & Countdown Guide | published (OPSC) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 3 | `study_track_ossc_cgl` | `exam-track-ossc-cgl-syllabus-pattern-prep` | OSSC Combined Graduate Level (CGLRE) — Official Exam Pattern, Syllabus & Countdown Guide | published (OSSC) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 4 | `study_track_osssc_ri_peo` | `exam-track-osssc-ri-peo-syllabus-pattern-prep` | OSSSC Combined RI, ARI, Amin, ICDS & PEO — Official Exam Pattern, Syllabus & Countdown Guide | published (OSSSC) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 5 | `study_track_otet_osstet` | `exam-track-otet-osstet-syllabus-pattern-prep` | OTET & OSSTET Teacher Eligibility Test — Official Exam Pattern, Syllabus & Countdown Guide | published (BSE Odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 6 | `study_track_ugc_net_dec_2026` | `exam-track-ugc-net-dec-2026-syllabus-pattern-prep` | NTA UGC NET / JRF December 2026 — Official Exam Pattern, Syllabus & Countdown Guide | published (NTA) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 7 | `study_track_ssc_banking_rrb` | `exam-track-ssc-banking-rrb-syllabus-pattern-prep` | SSC CGL/CHSL, IBPS PO/Clerk & RRB NTPC — Official Exam Pattern, Syllabus & Countdown Guide | published (SSC / IBPS / RRB) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |

### 1.6 `careers_articles` (18 rows — ALL BUCKET C · v461 Synced 18 Career Roadmaps)

> **Note:** All 18 rows were inserted at `2026-11-29T04:02:01.443Z` via `scripts/seed-full-site-admin-sync-v461.sql` (mirroring `BUILT_IN_CAREER_ROADMAPS_D1` in `functions/_lib/built-in-roadmaps-data.js`).

| # | ID | Slug | Title | Status | Created / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| 1 | `cso-rm-opsc-oas` | `opsc-oas-ofs-ops-ors` | OPSC Odisha Civil Services (OAS / OFS / OPS / ORS) | published (civil-services / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 2 | `cso-rm-ossc-cglre` | `ossc-cglre-departmental-cadres` | OSSC CGLRE & Departmental Cadres (Inspector, Auditor, ASO) | published (civil-services / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 3 | `cso-rm-osssc-district-police` | `osssc-district-cadre-police-si` | OSSSC District Cadre (RI / ARI / Amin / Forest Guard) & Police SI | published (civil-services / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 4 | `cso-rm-psu-gate-engineer` | `optcl-ohpc-gridco-psu-gate` | OPTCL / OHPC / GRIDCO / OPGC & Central PSU GATE Engineer | published (engineering-it / all-india) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 5 | `cso-rm-opsc-ossc-aee-je` | `ossc-opsc-aee-je-civil-elec-mech` | OSSC / OPSC AEE & JE (Civil / Electrical / Mechanical) | published (engineering-it / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 6 | `cso-rm-odisha-it-semiconductor` | `odisha-it-semiconductor-gcc-startup` | IT / Software Engineering & Odisha Semiconductor / GCC Track | published (engineering-it / all-india) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 7 | `cso-rm-sbi-ibps-rrb` | `sbi-ibps-po-clerk-odisha-rrb` | SBI / IBPS PO & Clerk · Odisha Gramya & Utkal Grameen Bank | published (banking-finance / all-india) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 8 | `cso-rm-rbi-nabard-sebi` | `rbi-grade-b-nabard-sebi-officer` | RBI Grade B / NABARD Grade A / SEBI Regulatory Officer | published (banking-finance / central) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 9 | `cso-rm-oscb-dccb` | `oscb-dccb-assistant-manager-clerk` | Odisha State Cooperative Bank (OSCB) & DCCB Officer / Assistant | published (banking-finance / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 10 | `cso-rm-opsc-medical-officer` | `opsc-medical-officer-omhs-dental` | OPSC Medical Officer (OMHS Cadre) & Dental Surgeon | published (healthcare / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 11 | `cso-rm-osssc-nursing-paramed` | `osssc-nursing-pharmacist-paramedical` | OSSSC Nursing Officer, Pharmacist, Radiographer & Lab Tech | published (healthcare / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 12 | `cso-rm-ayush-nhm-cho` | `opsc-ayush-mo-nhm-odisha-cho` | OPSC Ayurvedic / Homoeopathic MO (AYUSH) & NHM Odisha CHO | published (healthcare / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 13 | `cso-rm-opsc-aao-aho` | `opsc-aao-aho-agriculture-horticulture` | OPSC Assistant Agriculture Officer (AAO) & Horticulture (AHO) | published (agriculture / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 14 | `cso-rm-vas-livestock-inspector` | `opsc-vas-osssc-livestock-inspector` | OPSC Veterinary Assistant Surgeon (VAS) & OSSSC Livestock Inspector | published (agriculture / odisha) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 15 | `cso-rm-ouat-icar-agribusiness` | `ouat-icar-jrf-agribusiness-fpo` | OUAT / ICAR JRF-SRF, Agriculture Extension & Agri-Business Track | published (agriculture / all-india) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 16 | `cso-rm-after-10th-12th-early` | `after-10th-12th-early-entry-govt-skill` | After 10th & +2 Early-Entry Govt & Skill Pathways | published (pathways / all-india) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 17 | `cso-rm-final-year-grad-matrix` | `final-year-graduate-parallel-exam-blueprint` | Final-Year Graduate Parallel Exam Blueprint (12-Month Matrix) | published (pathways / all-india) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |
| 18 | `cso-rm-in-service-macp-switch` | `in-service-promotion-macp-career-switch` | In-Service Promotion, MACP & Working Professional Switch Track | published (pathways / all-india) | 2026-11-29T04:02:01.443Z | v461 built-in sync (`scripts/seed-full-site-admin-sync-v461.sql`) | **C (REVIEW)** |

### 1.7 `community_posts` (5 rows — ALL BUCKET B · Seeded Demo Posts)

> **Note:** Zero organic member posts exist. Rows 1–3 were seeded by `migrations/0141_community_platform.sql` (`2026-11-24 08:56:40`) and rows 4–5 by `migrations/0023_community_clean_threads.sql` (`2026-11-25 07:12:18`).

| # | ID | Slug | Title | Type / Status | Created / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| 1 | `cpost_welcome_spotlight` | `welcome-cs-odisha-community-pro-rewards` | Welcome to CS Odisha Community — Exam Doubts, Scheme Help & Peer Study Circles | editorial_spotlight / approved | 2026-11-24 08:56:40 / 2026-11-25 07:12:18 | Migration `0141_community_platform.sql` (updated by `0023`) | **B (DELETE)** |
| 2 | `cpost_odisha_exam_poll` | `poll-which-odisha-exam-study-pack-next` | Community Poll: Which High-Yield Odisha Revision Pack should we publish next? | poll / approved | 2026-11-24 08:56:40 / 2026-11-25 12:13:20 | Migration `0141_community_platform.sql` (updated by `0023`) | **B (DELETE)** |
| 3 | `cpost_daily_quiz_odisha_gk` | `daily-peer-quiz-odisha-gk-sprint-1` | Daily 5-Question Peer Quiz Challenge: Odisha Geography, History & Polity Sprint | quiz_challenge / approved | 2026-11-24 08:56:40 / 2026-11-25 07:12:18 | Migration `0141_community_platform.sql` (updated by `0023`) | **B (DELETE)** |
| 4 | `cpost_scheme_dbt_help_guide` | `subhadra-cm-kisan-dbt-npci-aadhaar-seeding-checklist` | Subhadra Yojana & CM-KISAN DBT: Step-by-Step NPCI Aadhaar Seeding & e-KYC Fix | scheme_playbook / approved | 2026-11-25 07:12:18 / 2026-11-25 07:12:18 | Migration `0023_community_clean_threads.sql` | **B (DELETE)** |
| 5 | `cpost_opsc_mentorship_strategy` | `opsc-oas-ossc-cgl-6-month-study-strategy-mentorship` | OPSC OAS & OSSC CGL: Practical 6-Month Prelims-to-Mains Preparation Roadmap | editorial_spotlight / approved | 2026-11-25 07:12:18 / 2026-11-25 07:12:18 | Migration `0023_community_clean_threads.sql` | **B (DELETE)** |

### 1.8 `homepage_blocks` (40 rows — 2 BUCKET A, 12 BUCKET B, 26 BUCKET C)

> **Classification Note:** The 2 `lu_chain_jobs_*` blocks auto-link the owner's personally published MMU & CTET notices (**Bucket A**). Blocks with stale legacy `/jobs-careers#*`, `#`, or `/#cso-trending-topics` links or v461 duplicate sync blocks (`hp_sync_*`) are flagged **Bucket B** (delete or replace); clean structural UI chrome blocks (Popular Searches pills, Latest Updates tab definitions, Important Tools shortcuts, valid Action Hub links) are **Bucket C (REVIEW)**.

| # | ID | Section | Title | Target URL | Status | Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|---|
| 1 | `hb_popular_searches_01` | `popular_searches` | OSSTET | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 2 | `hb_popular_searches_02` | `popular_searches` | OTET | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 3 | `hb_popular_searches_03` | `popular_searches` | UGC NET | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 4 | `hb_popular_searches_04` | `popular_searches` | Scholarship | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 5 | `hb_popular_searches_05` | `popular_searches` | Odisha Jobs | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 6 | `hb_popular_searches_06` | `popular_searches` | CTET | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 7 | `hb_popular_searches_07` | `popular_searches` | OPSC | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 8 | `hb_popular_searches_08` | `popular_searches` | OAVS | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 9 | `hb_popular_searches_09` | `popular_searches` | B.Ed | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 10 | `hb_popular_searches_10` | `popular_searches` | Admit Card | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 11 | `hb_popular_searches_11` | `popular_searches` | Result | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 12 | `hb_latest_updates_tabs_02` | `latest_updates_tabs` | Jobs | `—` | published | 2026-11-24 06:24:28 | Migration `0136` (touched in Admin Studio Nov 24) | **C (REVIEW)** |
| 13 | `hb_latest_updates_tabs_03` | `latest_updates_tabs` | Schemes | `—` | published | 2026-11-24 06:24:28 | Migration `0136` (touched in Admin Studio Nov 24) | **C (REVIEW)** |
| 14 | `hb_latest_updates_tabs_04` | `latest_updates_tabs` | Education | `—` | published | 2026-11-24 06:24:28 | Migration `0136` (touched in Admin Studio Nov 24) | **C (REVIEW)** |
| 15 | `hb_latest_updates_tabs_05` | `latest_updates_tabs` | Odisha | `—` | published | 2026-11-24 06:24:28 | Migration `0136` (touched in Admin Studio Nov 24) | **C (REVIEW)** |
| 16 | `hb_latest_updates_tabs_06` | `latest_updates_tabs` | National | `—` | published | 2026-11-24 06:24:28 | Migration `0136` (touched in Admin Studio Nov 24) | **C (REVIEW)** |
| 17 | `hb_opportunity_compass_01` | `opportunity_compass` | Job Opportunities | `/jobs-careers#jobs` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 18 | `hb_opportunity_compass_02` | `opportunity_compass` | Admissions & Study | `/study-library/` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 19 | `hb_opportunity_compass_03` | `opportunity_compass` | Schemes & Aid | `/schemes-benefits/` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 20 | `hb_opportunity_compass_04` | `opportunity_compass` | Career Guidance | `/jobs-careers#guidance` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 21 | `hb_trending_topics_01` | `trending_topics` | Jobs & Recruitment | `/jobs-careers#jobs` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 22 | `hb_trending_topics_02` | `trending_topics` | Exams & Prep | `/jobs-careers#exams` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 23 | `hb_trending_topics_03` | `trending_topics` | Scholarships | `/schemes-benefits/` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 24 | `hb_trending_topics_04` | `trending_topics` | Study Materials | `/study-library/` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 25 | `hb_trending_topics_05` | `trending_topics` | Career Paths | `/jobs-careers#guidance` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 26 | `hb_trending_topics_06` | `trending_topics` | Odisha Special | `/#cso-trending-topics` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 27 | `hb_important_tools_01` | `important_tools` | Age & Eligibility Date Calculator | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 28 | `hb_important_tools_02` | `important_tools` | Marks, Percentage & CGPA Calculator | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 29 | `hb_important_tools_03` | `important_tools` | Application Document Checklist | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 30 | `hb_important_tools_04` | `important_tools` | Exam Countdown & Study Planner | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 31 | `hb_important_tools_05` | `important_tools` | Resume & Biodata Builder | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 32 | `hb_important_tools_06` | `important_tools` | Flashcard & Self-Quiz Maker | `—` | published | 2026-11-24 04:17:42 | Migration `0136_homepage_studio.sql` | **C (REVIEW)** |
| 33 | `hb_action_hub_01` | `action_hub` | CSO Community Forum | `community/` | published | 2026-11-24 06:27:10 | Migration `0136` (touched in Admin Studio Nov 24) | **C (REVIEW)** |
| 34 | `hb_action_hub_02` | `action_hub` | Free Study Library | `study-library/` | published | 2026-11-24 06:26:43 | Migration `0136` (touched in Admin Studio Nov 24) | **C (REVIEW)** |
| 35 | `hb_action_hub_03` | `action_hub` | Instant Notice Alerts | `#` | published | 2026-11-24 06:26:43 | Migration `0136_homepage_studio.sql` (stale/legacy route) | **B (DELETE)** |
| 36 | `lu_chain_jobs_job_mmu_bhawanipatna_itep_2026` | `latest_updates` | Maa Manikeshwari University (MMU) Bhawanipatna Walk-in: 31 ITEP Teaching Posts | `/jobs/?slug=mmu-bhawanipatna-itep-teaching-recruitment-2026` | published | 2026-11-27T02:35:59.604Z | Owner job publish auto-sync (Nov 27) | **A (KEEP)** |
| 37 | `lu_chain_jobs_job_cbse_ctet_dec_2026_22nd_edition` | `latest_updates` | CTET December 2026 (22nd Edition) Exam Dates, City Slip & Admit Card Schedule | `/jobs/?slug=cbse-ctet-december-2026-22nd-edition-exam-dates-admit-card-notice` | published | 2026-11-27T02:03:58.163Z | Owner job publish auto-sync (Nov 27) | **A (KEEP)** |
| 38 | `hp_sync_jobs_command` | `action_hub` | Live Odisha & National Jobs Hub | `/jobs/` | published | 2026-11-29 04:02:01 | v461 built-in sync (`seed-full-site-admin-sync-v461.sql`) | **B (DELETE)** |
| 39 | `hp_sync_careers_18_roadmaps` | `opportunity_compass` | 18 Bilingual Career Roadmaps & ORSP Pay Explorer | `/careers/` | published | 2026-11-29 04:02:01 | v461 built-in sync (`seed-full-site-admin-sync-v461.sql`) | **B (DELETE)** |
| 40 | `hp_sync_odisha_atlas_30` | `trending_topics` | Odisha Special: 30-District & 314-Block Atlas + GI Tags | `/odisha-special/` | published | 2026-11-29 04:02:01 | v461 built-in sync (`seed-full-site-admin-sync-v461.sql`) | **B (DELETE)** |

### 1.9 `crawl_gov_drafts` (31 rows — ALL BUCKET B · Broken Scraper Junk)

> **Note:** All 31 rows were fetched on `2026-11-22T01:51:29Z` by an automated crawler scraping nav links (`"Advertisements"`, `"Notifications"`, `"Apply Online"`), broken markdown images (`"![revised_syllabus"`, `"![youtube_online"`), and a 2016 archive (`"SS Recruitment 2016"`). Zero rows are usable.

| # | ID | Source Domain | Agency | Title | Status | Last Date | Fetched At | Bucket |
|---|---|---|---|---|---|---|---|---|
| 1 | `1` | `www.opsc.gov.in` | OPSC | Hon&#39;ble Chairman, OPSC attended the UPSC Centenary Celebration Preparator… | pending | 2025-09-02 | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 2 | `2` | `www.opsc.gov.in` | OPSC | Advertisements | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 3 | `3` | `www.opsc.gov.in` | OPSC | Notifications | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 4 | `4` | `www.opsc.gov.in` | OPSC | Rejection Notice | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 5 | `5` | `www.opsc.gov.in` | OPSC | Results | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 6 | `6` | `www.opsc.gov.in` | OPSC | Recruitment Calendar | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 7 | `7` | `www.opsc.gov.in` | OPSC | Examination Syllabus | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 8 | `8` | `www.ossc.gov.in` | OSSC | Apply Online | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 9 | `9` | `www.ossc.gov.in` | OSSC | Post Notice | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 10 | `10` | `www.ossc.gov.in` | OSSC | Upcoming Exam | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 11 | `11` | `www.ossc.gov.in` | OSSC | Download Admit Card | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 12 | `12` | `www.ossc.gov.in` | OSSC | Advertisements | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 13 | `13` | `www.ossc.gov.in` | OSSC | Notifications | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 14 | `14` | `www.ossc.gov.in` | OSSC | Rejection Notice | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 15 | `15` | `www.ossc.gov.in` | OSSC | Results | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 16 | `16` | `www.ossc.gov.in` | OSSC | Recruitment Calendar | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 17 | `17` | `www.ossc.gov.in` | OSSC | Instructions to Apply online | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 18 | `18` | `www.osssc.gov.in` | OSSSC | Apply Online | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 19 | `19` | `www.osssc.gov.in` | OSSSC | RECRUITMENT | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 20 | `20` | `www.osssc.gov.in` | OSSSC | Recruitment Calender | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 21 | `21` | `www.osssc.gov.in` | OSSSC | Advertisements | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 22 | `22` | `www.osssc.gov.in` | OSSSC | Notifications | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 23 | `23` | `www.osssc.gov.in` | OSSSC | Results | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 24 | `24` | `osepa.odisha.gov.in` | OSEPA | Advertisement | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 25 | `25` | `osepa.odisha.gov.in` | OSEPA | Notice | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 26 | `26` | `osepa.odisha.gov.in` | OSEPA | Junior Teacher Recruitment | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 27 | `27` | `ntse.scertodisha.nic.in` | OSEPA | SS Recruitment 2016 | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 28 | `28` | `osepa.odisha.gov.in` | OSEPA | Notifications | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 29 | `29` | `osepa.odisha.gov.in` | OSEPA | ![revised_syllabus | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 30 | `30` | `osepa.odisha.gov.in` | OSEPA | ![youtube_online | pending | — | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |
| 31 | `31` | `osepa.odisha.gov.in` | OSEPA | 16-01-2026 EMPANELLED CA FIRMS TO CONDUCT DIFFERENT AUDIT OF OSEPA | pending | 2026-01-16 | 2026-11-22T01:51:29.929631+00:00 | **B (DELETE)** |

### 1.10 `about_articles` (2 rows) & `about_official_sources` (11 rows) — ALL BUCKET C

| Table | ID | Slug / Sector | Title / Portal | URL | Status | Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|---|
| `about_articles` | `aart_charter_cso` | `common-sense-odisha-institutional-charter` | About Common Sense Odisha — Independent Public Knowledge Charter | `/about/?slug=common-sense-odisha-institutional-charter` | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_articles` | `aart_editorial_protocol` | `editorial-verification-and-fact-checking-policy` | 3-Step .gov.in Editorial Verification & Anti-Fraud Policy | `/about/?slug=editorial-verification-and-fact-checking-policy` | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_opsc` | Recruitment Commissions | Odisha Public Service Commission (OPSC) | https://www.opsc.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_ossc` | Recruitment Commissions | Odisha Staff Selection Commission (OSSC) | https://www.ossc.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_osssc` | Recruitment Commissions | Odisha Sub-ordinate Staff Selection Commission (OSSSC) | https://www.osssc.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_oprb` | Recruitment Commissions | Odisha Police Recruitment Board (OPRB) | https://odishapolice.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_scholarship` | Scholarships & DBT | Odisha State Scholarship Portal | https://scholarship.odisha.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_edistrict` | Odisha State | e-District Odisha Portal | https://edistrict.odisha.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_subhadra` | Scholarships & DBT | Subhadra Yojana Official Portal (Odisha) | https://subhadra.odisha.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_cmkisan` | Scholarships & DBT | CM-KISAN Odisha Portal | https://cmkisan.odisha.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_upsc` | Central Govt | Union Public Service Commission (UPSC) | https://upsc.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_ssc` | Central Govt | Staff Selection Commission (SSC — GoI) | https://ssc.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |
| `about_official_sources` | `asrc_myscheme` | Central Govt | myScheme — National Scheme Discovery Portal | https://www.myscheme.gov.in/ | published | 2026-11-24 09:22:21 | Migration `0142_about_institutional_studio.sql` | **C (REVIEW)** |

### 1.11 `site_pages` (23 rows — ALL BUCKET C · Legal & Core Portal Metadata)

| # | ID | Route | Title | Category | Status | Created By | Created / Updated | Bucket |
|---|---|---|---|---|---|---|---|---|
| 1 | `1` | `/about.html` | About Us \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 10:33:20 / 2026-11-13 10:49:43 | **C (REVIEW)** |
| 2 | `2` | `/contact.html` | Contact Us \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 10:33:20 / 2026-11-13 10:49:43 | **C (REVIEW)** |
| 3 | `5` | `/privacy.html` | Privacy Policy \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 10:39:00 / 2026-11-13 10:49:43 | **C (REVIEW)** |
| 4 | `9` | `/disclaimer.html` | Disclaimer \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 10:49:43 / 2026-11-13 10:49:43 | **C (REVIEW)** |
| 5 | `10` | `/terms.html` | Terms & Conditions \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:04:03 / 2026-11-13 11:04:03 | **C (REVIEW)** |
| 6 | `11` | `/cookies.html` | Cookie Policy \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:09:39 / 2026-11-14 00:43:46 | **C (REVIEW)** |
| 7 | `12` | `/copyright.html` | Copyright & DMCA \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:14:18 / 2026-11-13 11:14:18 | **C (REVIEW)** |
| 8 | `13` | `/editorial-policy.html` | Editorial Policy \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:19:32 / 2026-11-13 11:19:32 | **C (REVIEW)** |
| 9 | `14` | `/corrections.html` | Corrections Policy \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:23:55 / 2026-11-14 00:43:46 | **C (REVIEW)** |
| 10 | `15` | `/accessibility.html` | Accessibility Statement \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:30:49 / 2026-11-13 11:30:49 | **C (REVIEW)** |
| 11 | `16` | `/refund.html` | Refund & Cancellation Policy \| Common Sense Odisha | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:34:46 / 2026-11-14 00:43:47 | **C (REVIEW)** |
| 12 | `17` | `/delivery.html` | Shipping & Digital Delivery Policy \| Common Sense Odisha | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:39:32 / 2026-11-14 00:43:48 | **C (REVIEW)** |
| 13 | `18` | `/community-guidelines.html` | Community Guidelines \| Common Sense Odisha (csodisha.com) | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 11:43:49 / 2026-11-13 11:43:49 | **C (REVIEW)** |
| 14 | `19` | `/faqs.html` | Frequently Asked Questions (FAQs) \| Common Sense Odisha | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 12:12:33 / 2026-11-13 12:12:33 | **C (REVIEW)** |
| 15 | `20` | `/pages/odisha-districts-guide.html` | Odisha 30 Districts & Divisions Guide \| Common Sense Odisha | Information & Legal | published | `editorial@csodisha.com` | 2026-11-13 12:19:33 / 2026-11-14 00:43:48 | **C (REVIEW)** |
| 16 | `21` | `/current-affairs/` | Current Affairs & Daily Updates \| Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:40 / 2026-11-14 00:43:40 | **C (REVIEW)** |
| 17 | `22` | `/jobs-careers/` | Jobs & Careers Explorer \| Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:41 / 2026-11-14 00:43:41 | **C (REVIEW)** |
| 18 | `23` | `/mock-tests/` | Mock Tests & Practice Series \| Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:42 / 2026-11-14 00:43:42 | **C (REVIEW)** |
| 19 | `24` | `/resources/` | Syllabus & Previous Year Papers (PYQs) \| Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:43 / 2026-11-14 00:43:43 | **C (REVIEW)** |
| 20 | `25` | `/schemes-benefits/` | Schemes & Benefits Explorer \| Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:43 / 2026-11-14 00:43:43 | **C (REVIEW)** |
| 21 | `26` | `/study-library/` | Study Library Explorer \| Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:44 / 2026-11-14 00:43:44 | **C (REVIEW)** |
| 22 | `27` | `/study/examinations/` | Examination Hub \| Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:45 / 2026-11-14 00:43:45 | **C (REVIEW)** |
| 23 | `28` | `/study/` | I Want to Study — Common Sense Odisha | Core Portal | published | `cso_usr_mwdleu6k_1rfgh` | 2026-11-14 00:43:45 / 2026-11-14 00:43:45 | **C (REVIEW)** |

### 1.12 `media_files` (23 rows — 16 BUCKET A, 7 BUCKET B), `media_assets` (5 rows — ALL BUCKET A) & `cso_latest_updates_meta` (5 rows — 4 BUCKET A, 1 BUCKET B)

| Table | ID | Name / Key / Entity | Type / Scope | Uploaded By | Created / Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|
| `media_files` | `mfile-4bf7731b-f` | `(empty key)` | image/webp (0 B) | `commonsenseodisha@gmail.com` | 2026-11-27 01:33:25 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-d2642215-f` | `(empty key)` | image/webp (0 B) | `commonsenseodisha@gmail.com` | 2026-11-27 01:25:54 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mf_1795703004456_2de84fbb71b3` | `RECRUITMENT_OAVS_20260923110917.pdf` | application/pdf (151283 B) | `commonsenseodisha@gmail.com` | 2026-11-26T14:23:24.456Z | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-f7529b21-e` | `(empty key)` | image/png (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 08:03:41 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-0402c01f-2` | `(empty key)` | image/png (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 07:12:49 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-071b878f-4` | `(empty key)` | image/png (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 06:58:49 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-ai-mwx7b3yp-psnl` | `(empty key)` | image/jpeg (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 06:58:25 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-9aac9cfe-6` | `(empty key)` | image/png (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 06:19:21 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-ai-mwx5vwkd-i5k9` | `(empty key)` | image/jpeg (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 06:18:35 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-ai-mwx5uwit-jnmk` | `(empty key)` | image/jpeg (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 06:17:49 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-ai-mwx5ukhk-4ami` | `(empty key)` | image/jpeg (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 06:17:33 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-ai-mwx5u19r-kc61` | `(empty key)` | image/jpeg (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 06:17:09 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-dacd6fea-f` | `(empty key)` | image/png (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 05:33:33 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-183b17b6-4` | `(empty key)` | image/jpeg (0 B) | `commonsenseodisha@gmail.com` | 2026-11-26 00:00:57 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-cdfe9ba2-8` | `(empty key)` | image/jpeg (0 B) | `commonsenseodisha@gmail.com` | 2026-11-25 23:55:29 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-1c71b4a8-9` | `(empty key)` | application/pdf (0 B) | `commonsenseodisha@gmail.com` | 2026-11-24 06:09:54 | Owner upload via Admin Studio | **A (KEEP)** |
| `media_files` | `mfile-av-paika-lecture` | `(empty key)` | video/mp4 (0 B) | `system` | 2026-11-17 01:04:01 | System seed (`functions/_lib/files-media-batch1.js` `STARTER_FILES`, 0 bytes) | **B (DELETE)** |
| `media_files` | `mfile-edu-edu-np-ossc-cgl-arithmetic-notes` | `(empty key)` | application/pdf (0 B) | `system` | 2026-11-17 00:57:24 | System seed (`functions/_lib/files-media-batch1.js` `STARTER_FILES`, 0 bytes) | **B (DELETE)** |
| `media_files` | `mfile-edu-edu-br-chse-plus2-history-ref` | `(empty key)` | application/pdf (0 B) | `system` | 2026-11-17 00:57:24 | System seed (`functions/_lib/files-media-batch1.js` `STARTER_FILES`, 0 bytes) | **B (DELETE)** |
| `media_files` | `mfile-odisha-gk-compendium` | `(empty key)` | application/pdf (0 B) | `system` | 2026-11-17 00:57:23 | System seed (`functions/_lib/files-media-batch1.js` `STARTER_FILES`, 0 bytes) | **B (DELETE)** |
| `media_files` | `mfile-portal-hero-banner` | `(empty key)` | image/webp (0 B) | `system` | 2026-11-17 00:57:23 | System seed (`functions/_lib/files-media-batch1.js` `STARTER_FILES`, 0 bytes) | **B (DELETE)** |
| `media_files` | `mfile-edu-edu-dl-bse-odia-textbook-10` | `(empty key)` | application/pdf (0 B) | `system` | 2026-11-17 00:57:23 | System seed (`functions/_lib/files-media-batch1.js` `STARTER_FILES`, 0 bytes) | **B (DELETE)** |
| `media_files` | `mfile-edu-edu-sm-opsc-oas-prelims-pack` | `(empty key)` | application/pdf (0 B) | `system` | 2026-11-17 00:57:23 | System seed (`functions/_lib/files-media-batch1.js` `STARTER_FILES`, 0 bytes) | **B (DELETE)** |
| `media_assets` | `mfile-ai-mwx5u19r-kc61` | `guides/ai-1795673828079-oavs-recruitment-2026-guide-to-815-posts.jpg` | image/jpeg (640382 B) | `cso_usr_mwdleu6k_1rfgh` | 2026-11-26 06:17:09 | Owner OAVS guide cover image upload | **A (KEEP)** |
| `media_assets` | `mfile-ai-mwx5ukhk-4ami` | `guides/ai-1795673852984-oavs-recruitment-2026-guide-to-815-posts.jpg` | image/jpeg (600457 B) | `cso_usr_mwdleu6k_1rfgh` | 2026-11-26 06:17:34 | Owner OAVS guide cover image upload | **A (KEEP)** |
| `media_assets` | `mfile-ai-mwx5uwit-jnmk` | `guides/ai-1795673868581-oavs-recruitment-2026-guide-to-815-posts.jpg` | image/jpeg (142314 B) | `cso_usr_mwdleu6k_1rfgh` | 2026-11-26 06:17:49 | Owner OAVS guide cover image upload | **A (KEEP)** |
| `media_assets` | `mfile-ai-mwx5vwkd-i5k9` | `guides/ai-1795673915293-oavs-recruitment-2026-guide-to-815-posts.jpg` | image/jpeg (235570 B) | `cso_usr_mwdleu6k_1rfgh` | 2026-11-26 06:18:35 | Owner OAVS guide cover image upload | **A (KEEP)** |
| `media_assets` | `mfile-ai-mwx7b3yp-psnl` | `guides/ai-1795676304337-oavs-recruitment-2026-guide.jpg` | image/jpeg (503449 B) | `cso_usr_mwdleu6k_1rfgh` | 2026-11-26 06:58:25 | Owner OAVS guide cover image upload | **A (KEEP)** |
| `cso_latest_updates_meta` | `guide_mwx9ngcj_e3e9q` | guide (pinned=0) | Odisha | owner | 2026-11-26T11:28:54.624Z | Orphaned pointer to deleted guide | **B (DELETE)** |
| `cso_latest_updates_meta` | `guide_oavs_recruitment_2026_advt_1` | guide (pinned=1) | Odisha | owner | 2026-11-26T11:39:30.858Z | Valid metadata for owner guide | **A (KEEP)** |
| `cso_latest_updates_meta` | `guide_oavs_2026_remaining_days_strategy` | guide (pinned=1) | Odisha | owner | 2026-11-26T12:06:08.646Z | Valid metadata for owner guide | **A (KEEP)** |
| `cso_latest_updates_meta` | `guide_ctet_feb_2026_bulletin_syllabus` | guide (pinned=1) | National | owner | 2026-11-27T01:26:02.853Z | Valid metadata for owner guide | **A (KEEP)** |
| `cso_latest_updates_meta` | `guide_ugc_net_dec_2026_schedule_nta` | guide (pinned=1) | National | owner | 2026-11-27T01:33:34.902Z | Valid metadata for owner guide | **A (KEEP)** |

### 1.13 D1 Taxonomy, Navigation, Snippets & Candidate Config Tables (347 rows)

#### 1.13a `job_taxonomy_nodes` (50 rows — 2 BUCKET A, 48 BUCKET C)
> **Structure Note:** Contains 2 overlapping L2 taxonomies under `jtax_l1_government` — commission nodes from migration `0138` (`OPSC`, `OSSC`, `OSSSC`, `OPRB`, `UPSC`, `SSC`, `RRB`) AND scope nodes from migration `0018` (`Odisha State Govt`, `Central Govt`, `District & Block`). Owner personally added `jtax_l2_mwud1byk_587811` ("Teaching") & `jtax_l3_mwud1xi2_cc36fb` ("OAVS") on Nov 24.

| # | ID | Level | Parent ID | Slug | Title (EN) | Published | Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `jtax_l1_private` | L1 | `—` | `private` | Private | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 2 | `jtax_l2_opsc` | L2 | `jtax_l1_government` | `opsc` | OPSC | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 3 | `jtax_l2_ossc` | L2 | `jtax_l1_government` | `ossc` | OSSC | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 4 | `jtax_l2_osssc` | L2 | `jtax_l1_government` | `osssc` | OSSSC | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 5 | `jtax_l2_oprb` | L2 | `jtax_l1_government` | `oprb` | OPRB | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 6 | `jtax_l2_upsc` | L2 | `jtax_l1_government` | `upsc` | UPSC | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 7 | `jtax_l2_ssc` | L2 | `jtax_l1_government` | `ssc` | SSC | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 8 | `jtax_l2_rrb` | L2 | `jtax_l1_government` | `railway-rrb` | Railway (RRB) | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 9 | `jtax_l2_ibps_psu` | L2 | `jtax_l1_psu` | `ibps-sbi-psu` | IBPS / SBI / Odisha PSUs | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 10 | `jtax_l2_it_sw` | L2 | `jtax_l1_private` | `it-software` | IT & Software | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 11 | `jtax_l3_opsc_perm` | L3 | `jtax_l2_opsc` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 12 | `jtax_l3_opsc_groupa` | L3 | `jtax_l2_opsc` | `group-a-gazetted` | Group-A / Gazetted | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 13 | `jtax_l3_ossc_perm` | L3 | `jtax_l2_ossc` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 14 | `jtax_l3_ossc_groupbc` | L3 | `jtax_l2_ossc` | `group-b-group-c` | Group-B / Group-C | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 15 | `jtax_l3_osssc_perm` | L3 | `jtax_l2_osssc` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 16 | `jtax_l3_osssc_contract` | L3 | `jtax_l2_osssc` | `temporary-contractual` | Temporary / Contractual | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 17 | `jtax_l3_oprb_perm` | L3 | `jtax_l2_oprb` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 18 | `jtax_l3_upsc_groupa` | L3 | `jtax_l2_upsc` | `group-a-gazetted` | Group-A / Gazetted | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 19 | `jtax_l3_ssc_groupbc` | L3 | `jtax_l2_ssc` | `group-b-group-c` | Group-B / Group-C | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 20 | `jtax_l3_rrb_perm` | L3 | `jtax_l2_rrb` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 21 | `jtax_l3_rrb_apprentice` | L3 | `jtax_l2_rrb` | `apprentice-trainee` | Apprentice / Trainee | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 22 | `jtax_l3_psu_perm` | L3 | `jtax_l2_ibps_psu` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 23 | `jtax_l3_it_outsource` | L3 | `jtax_l2_it_sw` | `outsourced-project` | Outsourced / Project | 1 | 2026-11-24 07:05:59 | Migration `0138_jobs_publishing_house.sql` | **C (REVIEW)** |
| 24 | `jtax_l2_mwud1byk_587811` | L2 | `jtax_l1_government` | `teaching` | Teaching | 1 | 2026-11-24 07:15:27 | Owner manual create (`audit_log` #1108–#1109) | **A (KEEP)** |
| 25 | `jtax_l3_mwud1xi2_cc36fb` | L3 | `jtax_l2_mwud1byk_587811` | `oavs` | OAVS | 1 | 2026-11-24 07:15:55 | Owner manual create (`audit_log` #1108–#1109) | **A (KEEP)** |
| 26 | `jtax_l1_government` | L1 | `—` | `government` | Government | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 27 | `jtax_l1_psu` | L1 | `—` | `psu` | PSUs | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 28 | `jtax_l1_ngo` | L1 | `—` | `ngo` | NGOs / Non-Profit | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 29 | `jtax_l1_foreign` | L1 | `—` | `foreign` | Foreign Jobs | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 30 | `jtax_l2_gov_odisha` | L2 | `jtax_l1_government` | `odisha-state-govt` | Odisha State Govt | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 31 | `jtax_l2_gov_central` | L2 | `jtax_l1_government` | `central-govt` | Central Govt | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 32 | `jtax_l2_gov_district` | L2 | `jtax_l1_government` | `district-block-govt` | District & Block / All Over India | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 33 | `jtax_l2_priv_odisha_it` | L2 | `jtax_l1_private` | `odisha-private-it` | Odisha Private & IT | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 34 | `jtax_l2_priv_all_india` | L2 | `jtax_l1_private` | `all-india-corporate-tech` | All-India Corporate & Tech | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 35 | `jtax_l2_priv_freshers` | L2 | `jtax_l1_private` | `freshers-off-campus` | Freshers & Off-Campus | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 36 | `jtax_l2_psu_odisha` | L2 | `jtax_l1_psu` | `odisha-state-psus` | Odisha State PSUs | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 37 | `jtax_l2_psu_central` | L2 | `jtax_l1_psu` | `central-maharatna-navratna` | Central Maharatna & Navratna | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 38 | `jtax_l2_psu_all_india` | L2 | `jtax_l1_psu` | `all-india-psus` | All Over India PSUs | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 39 | `jtax_l2_ngo_odisha` | L2 | `jtax_l1_ngo` | `odisha-livelihoods-social` | Odisha Livelihoods & Social Impact | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 40 | `jtax_l2_ngo_national` | L2 | `jtax_l1_ngo` | `national-development-csr` | National Development & CSR | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 41 | `jtax_l2_ngo_fellowships` | L2 | `jtax_l1_ngo` | `fellowships-field-roles` | Fellowships & Field Roles | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 42 | `jtax_l2_foreign_mea` | L2 | `jtax_l1_foreign` | `mea-verified-overseas` | MEA-Verified Overseas | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 43 | `jtax_l2_foreign_gulf` | L2 | `jtax_l1_foreign` | `gulf-middle-east-tech` | Gulf & Middle East Technical | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 44 | `jtax_l2_foreign_global` | L2 | `jtax_l1_foreign` | `global-skilled-migration` | Global / Skilled Migration | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 45 | `jtax_l3_gov_odisha_perm` | L3 | `jtax_l2_gov_odisha` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 46 | `jtax_l3_gov_central_perm` | L3 | `jtax_l2_gov_central` | `permanent-regular` | Permanent / Regular | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 47 | `jtax_l3_priv_fulltime` | L3 | `jtax_l2_priv_odisha_it` | `full-time-private` | Full-Time Corporate | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 48 | `jtax_l3_psu_exec` | L3 | `jtax_l2_psu_odisha` | `executive-trainee` | Executive / Management Trainee | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 49 | `jtax_l3_ngo_project` | L3 | `jtax_l2_ngo_odisha` | `project-fellowship` | Project / Fellowship | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |
| 50 | `jtax_l3_foreign_contract` | L3 | `jtax_l2_foreign_mea` | `overseas-contract` | Verified Overseas Contract | 1 | 2026-11-24 15:12:39 | Migration `0018_jobs_5sector_dropdown_sync.sql` | **C (REVIEW)** |

#### 1.13b `scheme_taxonomy_nodes` (54 rows — 30 BUCKET B legacy/orphaned, 24 BUCKET C active `0019` tree)
> **Broken Cross-Generation Split:** Migration `0019` unpublished the 4 old `0139` L1 rows (`stax_l1_odisha`, `stax_l1_central`, `stax_l1_joint`, `stax_l1_csr`) but left all 26 of their L2/L3 children `is_published = 1` (orphans!). Meanwhile `seed-full-site-admin-sync-v461.sql` linked the 12 `scheme_articles` to those unpublished old L1/L2 IDs (`stax_l1_odisha`, `stax_l1_central`, `stax_l2_odisha_edu/agri/women`). Clean up the 30 legacy `0139` nodes together with any decision on the 12 `scheme_articles`.

| # | ID | Level | Parent ID | Slug | Title (EN) | Published | Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `stax_l1_odisha` | L1 | `—` | `odisha-state-government` | Odisha State Government | 0 | 2026-11-25 05:04:49 | Migration `0139` (unpublished L1 by `0019`; still referenced by v461 schemes) | **B (DELETE)** |
| 2 | `stax_l1_central` | L1 | `—` | `central-government-goi` | Central Government (GoI) | 0 | 2026-11-25 05:04:49 | Migration `0139` (unpublished L1 by `0019`; still referenced by v461 schemes) | **B (DELETE)** |
| 3 | `stax_l1_joint` | L1 | `—` | `centrally-sponsored-joint` | Centrally Sponsored (Joint) | 0 | 2026-11-25 05:04:49 | Migration `0139` (unpublished L1 by `0019`; still referenced by v461 schemes) | **B (DELETE)** |
| 4 | `stax_l1_csr` | L1 | `—` | `institutional-csr-scholarships` | Institutional & CSR Scholarships | 0 | 2026-11-25 05:04:49 | Migration `0139` (unpublished L1 by `0019`; still referenced by v461 schemes) | **B (DELETE)** |
| 5 | `stax_l2_odisha_edu` | L2 | `stax_l1_odisha` | `education-scholarships` | Education & Scholarships | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 6 | `stax_l2_odisha_agri` | L2 | `stax_l1_odisha` | `agriculture-farmers` | Agriculture & Farmers (CM-KISAN / KALIA) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 7 | `stax_l2_odisha_women` | L2 | `stax_l1_odisha` | `women-child-empowerment` | Women & Child Empowerment (Subhadra) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 8 | `stax_l2_odisha_health` | L2 | `stax_l1_odisha` | `health-insurance-gjay` | Health & Insurance (GJAY / Ayushman) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 9 | `stax_l2_odisha_pension` | L2 | `stax_l1_odisha` | `social-security-pension` | Social Security & Pension | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 10 | `stax_l2_odisha_scst` | L2 | `stax_l1_odisha` | `sc-st-obc-minority-welfare` | SC / ST / OBC / Minority Welfare | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 11 | `stax_l2_odisha_labour` | L2 | `stax_l1_odisha` | `labour-construction-workers` | Labour & Construction Workers (OBOCWWB) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 12 | `stax_l2_central_edu` | L2 | `stax_l1_central` | `nsp-central-scholarships` | Education & Scholarships (NSP) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 13 | `stax_l2_central_agri` | L2 | `stax_l1_central` | `pm-kisan-central-agri` | Agriculture & Farmers (PM-KISAN) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 14 | `stax_l2_central_msme` | L2 | `stax_l1_central` | `skill-development-msme` | Skill Development & MSME | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 15 | `stax_l2_joint_housing` | L2 | `stax_l1_joint` | `housing-rural-development` | Housing & Rural Development | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 16 | `stax_l2_csr_merit` | L2 | `stax_l1_csr` | `psu-csr-merit-grants` | PSU & Corporate Merit Scholarships | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 17 | `stax_l3_edu_postmatric` | L3 | `stax_l2_odisha_edu` | `pre-post-matric-scholarship` | Pre/Post-Matric Scholarship | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 18 | `stax_l3_edu_merit` | L3 | `stax_l2_odisha_edu` | `direct-cash-transfer-dbt` | Direct Cash Transfer (DBT) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 19 | `stax_l3_agri_dbt` | L3 | `stax_l2_odisha_agri` | `direct-cash-transfer-dbt` | Direct Cash Transfer (DBT) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 20 | `stax_l3_agri_subsidy` | L3 | `stax_l2_odisha_agri` | `subsidy-loan-assistance` | Subsidy / Loan Assistance | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 21 | `stax_l3_women_dbt` | L3 | `stax_l2_odisha_women` | `direct-cash-transfer-dbt` | Direct Cash Transfer (DBT) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 22 | `stax_l3_health_cashless` | L3 | `stax_l2_odisha_health` | `cashless-health-insurance` | Cashless Health Insurance | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 23 | `stax_l3_pension_monthly` | L3 | `stax_l2_odisha_pension` | `monthly-pension-aid` | Monthly Pension / Aid | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 24 | `stax_l3_scst_schol` | L3 | `stax_l2_odisha_scst` | `pre-post-matric-scholarship` | Pre/Post-Matric Scholarship | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 25 | `stax_l3_labour_tool` | L3 | `stax_l2_odisha_labour` | `tool-equipment-housing-grant` | Tool / Equipment / Housing Grant | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 26 | `stax_l3_nsp_schol` | L3 | `stax_l2_central_edu` | `pre-post-matric-scholarship` | Pre/Post-Matric Scholarship | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 27 | `stax_l3_pmkisan_dbt` | L3 | `stax_l2_central_agri` | `direct-cash-transfer-dbt` | Direct Cash Transfer (DBT) | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 28 | `stax_l3_msme_loan` | L3 | `stax_l2_central_msme` | `subsidy-loan-assistance` | Subsidy / Loan Assistance | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 29 | `stax_l3_housing_grant` | L3 | `stax_l2_joint_housing` | `tool-equipment-housing-grant` | Tool / Equipment / Housing Grant | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 30 | `stax_l3_csr_grant` | L3 | `stax_l2_csr_merit` | `pre-post-matric-scholarship` | Pre/Post-Matric Scholarship | 1 | 2026-11-24 07:43:54 | Migration `0139` (orphaned L2/L3 child of unpublished L1) | **B (DELETE)** |
| 31 | `stax_l1_odisha_welfare` | L1 | `—` | `odisha-state-welfare` | Odisha State Welfare | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 32 | `stax_l1_central_welfare` | L1 | `—` | `central-welfare` | Central Welfare Schemes | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 33 | `stax_l1_agriculture_farmers` | L1 | `—` | `agriculture-farmers` | Agriculture & Farmers | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 34 | `stax_l1_education_scholarships` | L1 | `—` | `education-scholarships` | Education & Scholarships | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 35 | `stax_l1_women_child_social` | L1 | `—` | `women-child-social` | Women, Child & Social Security | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 36 | `stax_l1_health_msme_livelihoods` | L1 | `—` | `health-msme-livelihoods` | Health, MSME & Livelihoods | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 37 | `stax_l2_food_security_ration` | L2 | `stax_l1_odisha_welfare` | `food-security-ration` | Food Security & Ration | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 38 | `stax_l2_financial_assistance_pensions` | L2 | `stax_l1_odisha_welfare` | `financial-assistance-pensions` | Financial Assistance & Pensions | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 39 | `stax_l2_housing_rural_infrastructure` | L2 | `stax_l1_odisha_welfare` | `housing-rural-infrastructure` | Housing & Rural Infrastructure | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 40 | `stax_l2_direct_benefit_transfer_dbt` | L2 | `stax_l1_central_welfare` | `direct-benefit-transfer-dbt` | Direct Benefit Transfer (DBT) | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 41 | `stax_l2_national_housing_sanitation` | L2 | `stax_l1_central_welfare` | `national-housing-sanitation` | National Housing & Sanitation | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 42 | `stax_l2_citizen_identity_social_cover` | L2 | `stax_l1_central_welfare` | `citizen-identity-social-cover` | Citizen Identity & Social Cover | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 43 | `stax_l2_income_support_crop_insurance` | L2 | `stax_l1_agriculture_farmers` | `income-support-crop-insurance` | Income Support & Crop Insurance | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 44 | `stax_l2_irrigation_seeds_machinery` | L2 | `stax_l1_agriculture_farmers` | `irrigation-seeds-machinery` | Irrigation, Seeds & Machinery | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 45 | `stax_l2_fisheries_animal_husbandry` | L2 | `stax_l1_agriculture_farmers` | `fisheries-animal-husbandry` | Fisheries & Animal Husbandry | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 46 | `stax_l2_pre_matric_post_matric` | L2 | `stax_l1_education_scholarships` | `pre-matric-post-matric` | Pre-Matric & Post-Matric | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 47 | `stax_l2_higher_education_merit_aid` | L2 | `stax_l1_education_scholarships` | `higher-education-merit-aid` | Higher Education & Merit Aid | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 48 | `stax_l2_skill_training_laptops` | L2 | `stax_l1_education_scholarships` | `skill-training-laptops` | Skill Training & Laptops | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 49 | `stax_l2_women_empowerment_shgs` | L2 | `stax_l1_women_child_social` | `women-empowerment-shgs` | Women Empowerment & SHGs | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 50 | `stax_l2_girl_child_maternal_care` | L2 | `stax_l1_women_child_social` | `girl-child-maternal-care` | Girl Child & Maternal Care | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 51 | `stax_l2_divyangjan_senior_citizens` | L2 | `stax_l1_women_child_social` | `divyangjan-senior-citizens` | Divyangjan & Senior Citizens | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 52 | `stax_l2_cashless_health_insurance` | L2 | `stax_l1_health_msme_livelihoods` | `cashless-health-insurance` | Cashless Health Insurance | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 53 | `stax_l2_youth_self_employment_loans` | L2 | `stax_l1_health_msme_livelihoods` | `youth-self-employment-loans` | Youth Self-Employment & Loans | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |
| 54 | `stax_l2_labour_construction_workers` | L2 | `stax_l1_health_msme_livelihoods` | `labour-construction-workers` | Labour & Construction Workers | 1 | 2026-11-25 05:04:49 | Migration `0019_schemes_6category_taxonomy.sql` (active 6-category tree) | **C (REVIEW)** |

#### 1.13c `study_taxonomy_nodes` (58 rows — 42 BUCKET B legacy/orphaned, 16 BUCKET C active 4-track tree)
> **Broken Cross-Generation Split:** Migrations `0020` & `0021` unpublished all 8 `0140` L1s (`stax_l1_*`) plus 2 `0020` L1s (`stl_l1_skill_coding`, `stl_l1_pyq_mocks`), leaving 32 orphaned L2/L3 children still `is_published = 1`!

| # | ID | Level | Parent ID | Slug | Title (EN) | Published | Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `stax_l1_opsc_oas` | L1 | `—` | `opsc-oas` | Odisha Civil Services (OPSC OAS) | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 2 | `stax_l1_ossc_osssc` | L1 | `—` | `ossc-osssc-combined` | OSSC & OSSSC Combined Exams (CGL / RI / ARI / PEO) | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 3 | `stax_l1_teaching_tet` | L1 | `—` | `teaching-tet` | Teaching & TET (OTET / OSSTET / OAVS / B.Ed) | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 4 | `stax_l1_odisha_gk` | L1 | `—` | `odisha-gk-culture` | Odisha GK, History & Culture | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 5 | `stax_l1_odia_lang` | L1 | `—` | `odia-language-grammar` | Odia Language & Grammar | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 6 | `stax_l1_ugc_net` | L1 | `—` | `ugc-net-higher-ed` | UGC NET & Higher Education | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 7 | `stax_l1_central_exams` | L1 | `—` | `central-exams` | Central Exams (UPSC / SSC / Banking / RRB) | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 8 | `stax_l1_school_board` | L1 | `—` | `school-board-foundation` | School & Board Foundation (BSE Odisha / CHSE) | 0 | 2026-11-25 05:05:20 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 9 | `stax_l2_opsc_gs1` | L2 | `stax_l1_opsc_oas` | `general-studies-paper-1` | General Studies Paper-I | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 10 | `stax_l2_opsc_ca` | L2 | `stax_l1_opsc_oas` | `current-affairs-digest` | Current Affairs Digest | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 11 | `stax_l2_ossc_quant` | L2 | `stax_l1_ossc_osssc` | `quantitative-aptitude-reasoning` | Quantitative Aptitude & Reasoning | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 12 | `stax_l2_ossc_comp` | L2 | `stax_l1_ossc_osssc` | `computer-digital-literacy` | Computer & Digital Literacy | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 13 | `stax_l2_tet_cdp` | L2 | `stax_l1_teaching_tet` | `child-development-pedagogy` | Child Development & Pedagogy | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 14 | `stax_l2_ogk_hist_geo` | L2 | `stax_l1_odisha_gk` | `odisha-history-geography` | Odisha History & Geography | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 15 | `stax_l2_odia_gram` | L2 | `stax_l1_odia_lang` | `odia-grammar-comprehension` | Odia Grammar & Comprehension | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 16 | `stax_l2_ugc_p1` | L2 | `stax_l1_ugc_net` | `ugc-net-paper-1` | Teaching & Research Aptitude (Paper-I) | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 17 | `stax_l2_central_gs` | L2 | `stax_l1_central_exams` | `central-gk-polity-econ` | Indian Polity, Economy & General Science | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 18 | `stax_l2_school_scert` | L2 | `stax_l1_school_board` | `bse-chse-core-subjects` | BSE Class 10 & CHSE +2 Core Subjects | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 19 | `stax_l3_opsc_syl` | L3 | `stax_l2_opsc_gs1` | `official-syllabus-pattern` | Official Syllabus & Exam Pattern | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 20 | `stax_l3_opsc_notes` | L3 | `stax_l2_opsc_gs1` | `chapter-study-notes` | Chapter Study Notes & Mind Maps | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 21 | `stax_l3_opsc_pyq` | L3 | `stax_l2_opsc_gs1` | `previous-year-papers` | Previous Year Question Papers (PYQs) | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 22 | `stax_l3_opsc_mcq` | L3 | `stax_l2_opsc_gs1` | `topic-practice-mcqs` | Topic-Wise Practice MCQ Sets | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 23 | `stax_l3_opsc_rev` | L3 | `stax_l2_opsc_gs1` | `quick-revision-sheets` | Quick Revision & Formula Sheets | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 24 | `stax_l3_opsc_ncert` | L3 | `stax_l2_opsc_gs1` | `ncert-scert-digests` | NCERT / SCERT Reference Digests | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 25 | `stax_l3_ossc_quant_notes` | L3 | `stax_l2_ossc_quant` | `chapter-study-notes` | Chapter Study Notes & Formula Sheets | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 26 | `stax_l3_ossc_quant_pyq` | L3 | `stax_l2_ossc_quant` | `previous-year-papers` | Previous Year Question Papers (PYQs) | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 27 | `stax_l3_ossc_comp_notes` | L3 | `stax_l2_ossc_comp` | `chapter-study-notes` | Computer Practical & Theory Notes | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 28 | `stax_l3_tet_cdp_notes` | L3 | `stax_l2_tet_cdp` | `chapter-study-notes` | Chapter Study Notes & Mind Maps | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 29 | `stax_l3_ogk_notes` | L3 | `stax_l2_ogk_hist_geo` | `chapter-study-notes` | Chapter Study Notes & District Profiles | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 30 | `stax_l3_ogk_rev` | L3 | `stax_l2_ogk_hist_geo` | `quick-revision-sheets` | Quick Revision & One-Liners | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 31 | `stax_l3_odia_notes` | L3 | `stax_l2_odia_gram` | `chapter-study-notes` | Grammar Rules & Practice Sheets | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 32 | `stax_l3_ugc_pyq` | L3 | `stax_l2_ugc_p1` | `previous-year-papers` | Previous Year Question Papers (PYQs) | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 33 | `stax_l3_central_notes` | L3 | `stax_l2_central_gs` | `ncert-scert-digests` | NCERT / Standard Book Digests | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 34 | `stax_l3_school_rev` | L3 | `stax_l2_school_scert` | `quick-revision-sheets` | Board Model Papers & Revision Sheets | 1 | 2026-11-24 08:23:40 | Migration `0140` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 35 | `stl_l1_odisha_state` | L1 | `—` | `odisha-state-exams` | Odisha State Exams | 1 | 2026-11-25 05:05:20 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 36 | `stl_l1_central_exams` | L1 | `—` | `central-competitive-exams` | Central Competitive Exams | 1 | 2026-11-25 05:05:20 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 37 | `stl_l1_teaching_educator` | L1 | `—` | `teaching-educator-exams` | Teaching & Educator Exams | 1 | 2026-11-25 05:05:20 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 38 | `stl_l1_school_board` | L1 | `—` | `school-board-notes` | School & Board Exams | 1 | 2026-11-25 05:05:20 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 39 | `stl_l1_skill_coding` | L1 | `—` | `skill-coding-digital` | Skill, Coding & Digital Literacy | 0 | 2026-11-25 05:05:20 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |
| 40 | `stl_l1_pyq_mocks` | L1 | `—` | `previous-papers-mock-tests` | Previous Papers & Mock Tests | 0 | 2026-11-25 05:05:20 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |
| 41 | `stl_l2_opsc_oas` | L2 | `stl_l1_odisha_state` | `opsc-oas-ojs-aso` | OPSC (OAS / OJS / ASO) | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 42 | `stl_l2_ossc_osssc` | L2 | `stl_l1_odisha_state` | `ossc-osssc-cgl-ri-amin` | OSSC & OSSSC (CGL / RI / Amin) | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 43 | `stl_l2_odisha_police` | L2 | `stl_l1_odisha_state` | `odisha-police-oprb-high-court` | Odisha Police (OPRB) & High Court | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 44 | `stl_l2_upsc_nda` | L2 | `stl_l1_central_exams` | `upsc-civil-services-nda-cds` | UPSC Civil Services & NDA/CDS | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 45 | `stl_l2_ssc_cgl` | L2 | `stl_l1_central_exams` | `ssc-cgl-chsl-mts-gd` | SSC (CGL / CHSL / MTS / GD) | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 46 | `stl_l2_banking_rrb` | L2 | `stl_l1_central_exams` | `banking-ibps-sbi-rbi-railways-rrb` | Banking (IBPS / SBI / RBI) & Railways (RRB) | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 47 | `stl_l2_otet_osstet` | L2 | `stl_l1_teaching_educator` | `otet-osstet-odisha-teacher` | OTET & OSSTET (Odisha Teacher Eligibility) | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 48 | `stl_l2_ctet_kvs` | L2 | `stl_l1_teaching_educator` | `ctet-kvs-nvs-emrs` | CTET & KVS / NVS / EMRS | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 49 | `stl_l2_oavs_ltr` | L2 | `stl_l1_teaching_educator` | `oavs-ltr-pgt-tgt-bed-pedagogy` | OAVS, LTR, PGT / TGT & B.Ed Pedagogy | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 50 | `stl_l2_bse_class10` | L2 | `stl_l1_school_board` | `class-10-bse-odisha-matric` | Class 10 (BSE Odisha Matric) | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 51 | `stl_l2_chse_sci_com` | L2 | `stl_l1_school_board` | `class-12-science-commerce-chse` | Class 12 Science & Commerce (CHSE) | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 52 | `stl_l2_chse_arts_ncert` | L2 | `stl_l1_school_board` | `class-12-arts-ncert-foundation` | Class 12 Arts & NCERT Foundation | 1 | 2026-11-25 05:05:12 | Migrations `0020`/`0021` (active 4-track study tree) | **C (REVIEW)** |
| 53 | `stl_l2_comp_office` | L2 | `stl_l1_skill_coding` | `computer-fundamentals-ms-office` | Computer Fundamentals & MS Office | 1 | 2026-11-25 05:05:12 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |
| 54 | `stl_l2_web_python_ai` | L2 | `stl_l1_skill_coding` | `web-dev-python-ai-basics` | Web Development, Python & AI Basics | 1 | 2026-11-25 05:05:12 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |
| 55 | `stl_l2_english_interview` | L2 | `stl_l1_skill_coding` | `spoken-english-interview-prep` | Spoken English & Interview Prep | 1 | 2026-11-25 05:05:12 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |
| 56 | `stl_l2_odisha_pyq` | L2 | `stl_l1_pyq_mocks` | `odisha-govt-pyq-archive` | Odisha Govt PYQ Archive | 1 | 2026-11-25 05:05:12 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |
| 57 | `stl_l2_central_pyq` | L2 | `stl_l1_pyq_mocks` | `central-govt-pyq-archive` | Central Govt PYQ Archive | 1 | 2026-11-25 05:05:12 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |
| 58 | `stl_l2_practice_syllabus` | L2 | `stl_l1_pyq_mocks` | `topic-wise-practice-sets-syllabus` | Topic-Wise Practice Sets & Syllabus PDFs | 1 | 2026-11-25 05:05:12 | Migration `0020` (unpublished by `0021` or orphaned L2 child) | **B (DELETE)** |

#### 1.13d `community_taxonomy_nodes` (30 rows — 26 BUCKET B legacy/orphaned, 4 BUCKET C active `0022` channels)

| # | ID | Level | Parent ID | Slug | Title (EN) | Published | Updated | Origin | Bucket |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `ctax_l1_exam_circles` | L1 | `—` | `exam-preparation-circles` | Exam Preparation Circles | 0 | 2026-11-25 05:40:43 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 2 | `ctax_l1_districts` | L1 | `—` | `odisha-district-chapters` | 30 Odisha District Chapters | 0 | 2026-11-25 05:40:43 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 3 | `ctax_l1_welfare` | L1 | `—` | `citizen-welfare-helpdesk` | Citizen Welfare & Scheme Helpdesk | 0 | 2026-11-25 05:40:43 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 4 | `ctax_l1_toppers` | L1 | `—` | `topper-spotlights-stories` | Topper Spotlights & Success Stories | 0 | 2026-11-25 05:40:43 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 5 | `ctax_l1_pods` | L1 | `—` | `study-pods-reading-rooms` | Study Pods & Reading Rooms | 0 | 2026-11-25 05:40:43 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 6 | `ctax_l1_pro_lounge` | L1 | `—` | `pro-permanent-contributors-lounge` | Pro & Permanent Contributors Lounge | 0 | 2026-11-25 05:40:43 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 7 | `ctax_l2_opsc_oas` | L2 | `ctax_l1_exam_circles` | `opsc-oas-civil-services` | OPSC OAS & Civil Services | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 8 | `ctax_l2_ossc_osssc` | L2 | `ctax_l1_exam_circles` | `ossc-osssc-combined` | OSSC & OSSSC Combined | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 9 | `ctax_l2_teaching_tet` | L2 | `ctax_l1_exam_circles` | `teaching-tet-oavs` | Teaching & TET (OTET / OSSTET / OAVS) | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 10 | `ctax_l2_khordha` | L2 | `ctax_l1_districts` | `khordha-bhubaneswar` | Khordha & Bhubaneswar | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 11 | `ctax_l2_cuttack` | L2 | `ctax_l1_districts` | `cuttack` | Cuttack | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 12 | `ctax_l2_balasore` | L2 | `ctax_l1_districts` | `balasore` | Balasore | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 13 | `ctax_l2_ganjam` | L2 | `ctax_l1_districts` | `ganjam` | Ganjam | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 14 | `ctax_l2_sambalpur` | L2 | `ctax_l1_districts` | `sambalpur` | Sambalpur | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 15 | `ctax_l2_dbt_help` | L2 | `ctax_l1_welfare` | `scholarship-dbt-peer-help` | Scholarship & DBT Peer Help | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 16 | `ctax_l2_topper_ama` | L2 | `ctax_l1_toppers` | `odisha-rankholders-ama` | Odisha Rank-Holders & Strategy AMAs | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 17 | `ctax_l2_daily_pods` | L2 | `ctax_l1_pods` | `daily-accountability-pods` | Daily Study Accountability Pods | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 18 | `ctax_l2_pro_mentors` | L2 | `ctax_l1_pro_lounge` | `pro-contributors-council` | Pro & Permanent Mentors Council | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 19 | `ctax_l3_opsc_qa` | L3 | `ctax_l2_opsc_oas` | `ask-question-peer-qa` | Ask a Question / Peer Q&A | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 20 | `ctax_l3_opsc_notes` | L3 | `ctax_l2_opsc_oas` | `share-study-notes-mindmaps` | Share Study Notes & Mind Maps | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 21 | `ctax_l3_opsc_memory` | L3 | `ctax_l2_opsc_oas` | `memory-based-exam-questions` | Memory-Based Exam Questions | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 22 | `ctax_l3_opsc_obj` | L3 | `ctax_l2_opsc_oas` | `answer-key-objection-watch` | Answer Key Objection & Proof Watch | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 23 | `ctax_l3_ossc_quiz` | L3 | `ctax_l2_ossc_osssc` | `peer-quiz-challenge-poll` | Peer Quiz Challenge / Poll | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 24 | `ctax_l3_khordha_radar` | L3 | `ctax_l2_khordha` | `exam-day-center-radar` | Exam-Day Center Radar & Travel Buddy | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 25 | `ctax_l3_dbt_playbook` | L3 | `ctax_l2_dbt_help` | `scheme-resolution-playbook` | Scheme Resolution Playbook | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 26 | `ctax_l3_pods_checkin` | L3 | `ctax_l2_daily_pods` | `daily-study-checkin-pod` | Daily Study Check-In & Pod | 1 | 2026-11-24 08:56:40 | Migration `0141_community_platform.sql` (unpublished L1 or orphaned L2/L3 child) | **B (DELETE)** |
| 27 | `comm_l1_exam_career_qa` | L1 | `—` | `exam-career-qa` | Exam & Career Q&A | 1 | 2026-11-25 05:40:43 | Migration `0022_community_4channel_taxonomy.sql` (active 4 channels) | **C (REVIEW)** |
| 28 | `comm_l1_schemes_citizen_help` | L1 | `—` | `schemes-citizen-help` | Odisha Schemes & Citizen Help | 1 | 2026-11-25 05:40:43 | Migration `0022_community_4channel_taxonomy.sql` (active 4 channels) | **C (REVIEW)** |
| 29 | `comm_l1_study_groups_notes` | L1 | `—` | `study-groups-notes` | Study Groups & Peer Notes | 1 | 2026-11-25 05:40:43 | Migration `0022_community_4channel_taxonomy.sql` (active 4 channels) | **C (REVIEW)** |
| 30 | `comm_l1_success_stories` | L1 | `—` | `success-stories-mentorship` | Success Stories & Mentorship | 1 | 2026-11-25 05:40:43 | Migration `0022_community_4channel_taxonomy.sql` (active 4 channels) | **C (REVIEW)** |

#### 1.13e `career_taxonomy_nodes` (38 rows — ALL BUCKET C), `about_taxonomy_nodes` (18 rows — ALL BUCKET C) & `exam_taxonomy` (44 rows — ALL BUCKET C)

| Table | Row Count | Origin | Summary of Rows | Bucket |
|---|---:|---|---|---|
| `career_taxonomy_nodes` | 38 | Migrations `0016`/`0017` & `seed-full-site-admin-sync-v461.sql` | 6 Tracks (`civil-services`, `engineering-it`, `banking-finance`, `healthcare`, `agriculture`, `pathways`), 3 Regions, 5 Stages, 12 Sub-tracks (L2), 12 Target Roles (L3) | **C (REVIEW)** |
| `about_taxonomy_nodes` | 18 | Migration `0142_about_institutional_studio.sql` (`2026-11-24 09:22:21`) | 6 L1 institutional sections, 6 L2 sub-sections, 6 L3 page types | **C (REVIEW)** |
| `exam_taxonomy` | 44 | Migration `0008_exam_taxonomy_and_candidate_controls.sql` (`2026-11-13 16:49:46`) | 44 canonical exam keys (`odisha-bed`, `otet`, `osstet`, `ctet`, `oavs-tgt-pgt`, `ugc-net`, `opsc-oas`, `ossc-cgl`, `osssc-ri-ari-amin`, `upsc-cse`, `ssc-cgl`, etc.) | **C (REVIEW)** |

#### 1.13f Platform Navigation, Candidate Hub & Editor Snippets (55 rows — ALL BUCKET C)

| Table | Row Count | Origin | Contents | Bucket |
|---|---:|---|---|---|
| `nav_categories` | 5 | Migration `0132`/`0134` (`2026-11-24 01:41:45`) | 5 top-level pillars (`jobs-careers`, `schemes-benefits`, `study-library`, `community`, `about`) | **C (REVIEW)** |
| `nav_menu_items` | 5 | Migration `0132`/`0134` (`2026-11-24 03:21:20`) | 5 top-level header menu definitions | **C (REVIEW)** |
| `content_categories` | 6 | Early seed (`2026-11-15`) | `odisha-news`, `current-affairs`, `government-schemes`, `exam-alerts`, `education-policy`, `editorial-analysis` | **C (REVIEW)** |
| `candidate_doc_templates` | 8 | Migration `0137` (`2026-11-24 05:30:59`) | 8 Odisha Document Vault checklist items (Aadhaar, 10th, Graduation, Resident, Caste, Odia Pass, Employment Reg, Photo/Sig) | **C (REVIEW)** |
| `candidate_hub_modules` | 8 | Migration `0137` (`2026-11-24 05:30:59`) | 8 `/student-dashboard/` module toggles | **C (REVIEW)** |
| `editorial_snippets` | 12 | Migrations `0138`/`0139`/`0140` (`2026-11-24`) | 12 reusable EN+ଓଡ଼ିଆ editorial snippet templates (Age Relaxation, Odia Proficiency, NPCI Seeding, OTR, PYQ Callout) | **C (REVIEW)** |
| `career_bilingual_snippets` | 10 | Migration `0017` (`2026-11-24 14:51:01`) | 10 reusable EN+ଓଡ଼ିଆ career roadmap snippet templates | **C (REVIEW)** |
| `community_reward_rules` | 1 | Migration `0141` | 1 default XP/Pro tier threshold rule (`default`) | **C (REVIEW)** |

### 1.14 Legacy / Secondary Seeded Batch Tables in Remote D1 (54 rows — 3 BUCKET A, 47 BUCKET B, 4 BUCKET C)

> **High-Impact Discovery:** Early November 16–17 batch migrations populated demo users, fake Q&As, fake `@example.in` errata, fake coaching-institute sponsors (`@kalingaias.example`, `@utkalvidya.example`), fake Dec 2026 OPSC/OSSC hall-ticket alerts, and fake paid study kits across 21 legacy tables.

| Table | ID | Summary / Title | Status / Meta | Origin | Bucket |
|---|---|---|---|---|---|
| `urc_users` | `urc-u-001` | Rajesh Behera (`founder@csodisha.com`, super_admin) | fake seeded persona | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_users` | `urc-u-002` | Subhashree Mohanty (`moderator@csodisha.com`, moderator) | fake seeded persona | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_users` | `urc-u-003` | Prof. Biswajit Panigrahi (`educator@csodisha.com`, educator) | fake seeded persona | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_users` | `urc-u-004` | Ananya Senapati (`ananya.balasore@example.in`, student) | fake seeded persona | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_users` | `urc-u-005` | Debasis Pradhan (`debasis.khordha@example.in`, student) | fake seeded persona | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_users` | `urc-u-006` | Smita Naik (`smita.cuttack@example.in`, student) | fake seeded persona | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_users` | `cso_usr_mwaz1pti_du460` | Candidate Aspirant (`verified_aspirant@csodisha.com`) | automated test account | Auth / test signup | **B (DELETE)** |
| `urc_users` | `cso_usr_mwazsf6j_ooptu` | Tapas Jena (`otp_test_aspirant@csodisha.com`) | automated OTP test account | Auth / test signup | **B (DELETE)** |
| `urc_users` | `cso_usr_mwaz465d_gspcv` | RAMESH BISWAL (`ramesh.biswal717@gmail.com`) | real owner account | Auth / test signup | **A (KEEP)** |
| `urc_users` | `cso_usr_mwbjr5zi_5jrvi` | RAMESH BISWAL (`rameshbiswalenglish@gmail.com`) | real owner account | Auth / test signup | **A (KEEP)** |
| `urc_users` | `cso_usr_mwdleu6k_1rfgh` | Common Sense Odisha (`commonsenseodisha@gmail.com`, admin) | real owner admin account | Auth / test signup | **A (KEEP)** |
| `urc_student_questions` | `urc-qna-001` | Who led the Paika Rebellion of 1817 in Khordha and what were its main c… (by Ananya Senapati) | featured_faq | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_student_questions` | `urc-qna-002` | What is the recommended pupil-teacher ratio for upper primary schools u… (by Smita Naik) | unanswered | Legacy Nov 17 URC seed | **B (DELETE)** |
| `urc_comments` | `urc-cmt-001` | Thank you Sir! Could you also share the 1936 Odisha Province formation time… | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_comments` | `urc-cmt-002` | Yes Ananya, I have uploaded the 1903-1936 Utkal Sammilani chronology in the… | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_comments` | `urc-cmt-003` | Check out this external telegram group for leaked mock PDFs! | pending_review | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_topic_suggestions` | `urc-top-001` | OSSC CGL Data Interpretation & Ratio Shortcuts Pack | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_topic_suggestions` | `urc-top-002` | UGC NET Paper-I ICT & Higher Education Digest (Bilingual) | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_error_reports` | `urc-err-001` | OPSC OAS 2024 Polity PYQ Q14 | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_error_reports` | `urc-err-002` | Odisha KALIA Scheme Eligibility | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_moderation_queue` | `urc-mod-001` | Check out this external telegram group for leaked mock PDFs! | keyword_guard | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `urc_moderation_queue` | `urc-mod-002` | OTET & OSSTET Odia Pedagogy Revision Checklist | pre_publish_filter | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_promo_banners` | `mkt-bnr-01` | OPSC OAS 2026 Bilingual GS-1 & CSAT Free Mock Pack | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_promo_banners` | `mkt-bnr-02` | OSSC & OSSSC Complete 10-Year Solved PYQ PDF Library | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_promo_landing_pages` | `mkt-lp-01` | OPSC OAS 2026 Bilingual Crash Kit & Free Mock Series | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_promo_landing_pages` | `mkt-lp-02` | Odisha State Scholarship & Direct Benefit Sanction Guide | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_social_share_cards` | `mkt-soc-01` | OPSC OAS 2026 Free Bilingual Study Library & PYQs | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_social_share_cards` | `mkt-soc-02` | Subhadra Yojana 2026 e-KYC & DBT Status Checklist | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_sponsors` | `mkt-spn-01` | Kalinga Civil Services Academy | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_sponsors` | `mkt-spn-02` | Utkal Vidya Prakashan | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_campaigns` | `mkt-cmp-01` | OPSC OAS 2026 Prelims Test Series Drive | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `mkt_campaigns` | `mkt-cmp-02` | CS Odisha Bilingual PYQ & Study Library Drive | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `comm_admit_card_alerts` | `comm-adm-01` | OPSC OAS Prelims 2026 Hall Ticket | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `comm_admit_card_alerts` | `comm-adm-02` | OSSC CGL Mains Skill Test Admit Card | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `comm_scheme_dbt_alerts` | `comm-sch-01` | Subhadra Yojana Odisha | ekyc_npci_seeding_reminder | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `comm_scheme_dbt_alerts` | `comm-sch-02` | Odisha State Post-Matric Scholarship | sanction_list_released | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `edu_question_bank` | `qb-paika-1817-01` | Who led the historic Paika Rebellion of 1817 in Khordha, Odisha? | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `edu_resource_links` | `link-seed-1` | edu-dl-bse-odia-textbook-10 -> edu-sm-opsc-oas-prelims-pack | seeded | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `edu_tools_registry` | `tool-odisha-age-calc` | Odisha Govt Exam Age-Eligibility Calculator (OPSC/OSSC/OSSSC) | published | Legacy Nov 16–17 batch seed | **C (REVIEW)** |
| `edu_tools_registry` | `tool-cgpa-converter` | 10-Point CGPA to Percentage Converter (BSE/CHSE/UGC) | published | Legacy Nov 16–17 batch seed | **C (REVIEW)** |
| `edu_tools_registry` | `tool-negative-marking` | Negative Marking Score Calculator | published | Legacy Nov 16–17 batch seed | **C (REVIEW)** |
| `edu_tools_registry` | `tool-study-timetable` | Daily Smart Study Timetable Planner | published | Legacy Nov 16–17 batch seed | **C (REVIEW)** |
| `edu_student_dashboard_widgets` | `sdw-todays-odisha-digest` | Today's Odisha Exam & Scholarship Digest | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `edu_student_dashboard_widgets` | `sdw-opsc-oas-countdown` | OPSC OAS 2026 Prelims Countdown | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_products` | `fprd-kit` | Complete OPSC/OSSC Study Kit 2026 | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_products` | `fprd-mock-bundle` | OSSC CGL Mock Test Bundle (20 Tests) | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_products` | `fprd-mentor` | 1-on-1 Mentorship Session (60 min) | draft | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_paid_resources` | `fpr-oas-mock` | OPSC OAS Prelims Mock Test Series (30 Tests) | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_paid_resources` | `fpr-eco-ebook` | Odisha Economy & Budget e-Book (OPSC Mains) | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_paid_resources` | `fpr-gk-preview` | Odisha GK Complete Notes (Free Preview) | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_paid_resources` | `fpr-mains-member` | OPSC Mains Answer Writing Collection | draft | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_donation_campaigns` | `fdon-camp-001` | Rural Odisha Student Digital Library Drive | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_subscription_plans` | `fsub-monthly` | CS Odisha Pro — Monthly | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |
| `fin_subscription_plans` | `fsub-annual` | CS Odisha Pro — Annual | published | Legacy Nov 16–17 batch seed | **B (DELETE)** |

### 1.15 Verified Empty (0-Row) D1 Content Tables (36 Tables)

Confirmed `COUNT(*) = 0` in remote `cso-database` (no cleanup required):
`mock_tests`, `mock_questions`, `support_tickets`, `about_public_inquiries`, `community_post_replies`, `community_feedback`, `institutional_pages`, `site_snippets`, `posts`, `resources`, `schemes_directory`, `jobs_directory_items`, `schemes_directory_items`, `study_library_items`, `community_directory_items`, `jobs_directory_nodes`, `schemes_directory_nodes`, `study_library_nodes`, `community_directory_nodes`, `about_directory_nodes`, `ad_slots`, `semantic_index_items`, `candidate_assigned_items`, `candidate_assignments`, `edu_resources`, `edu_examinations`, `edu_scholarships`, `edu_career_paths`, `edu_mock_tests`, `edu_pyq_papers`, `edu_syllabi`, `edu_quizzes`, `urc_community_posts`, `urc_forum_threads`, `evt_exam_calendar`, `evt_deadline_countdowns`.

---

## Section 2 — Static HTML, Client JS, Server Lib & Seed Script Audit

### 2.1 Static `index.html` Fallback `<article>` Cards (27 Cards — 5 BUCKET A, 20 BUCKET B, 2 BUCKET C)

> **Note:** All other 18 hub `*/index.html` pages (`jobs/`, `careers/`, `schemes/`, `scholarships/`, `exams/`, `results/`, `admissions/`, `study-library/`, `current-affairs/`, `mock-tests/`, `odisha-special/`, `community/`, `about/`, `updates/`, `tools/`, `resources/`, `student-dashboard/`, `career-paths/`) contain **0 hardcoded `<article>` cards** — they render dynamically from D1 or JS widgets. Only `index.html` embeds 27 static `<article>` cards.

| # | Line | Link (`href`) | Card Headline / Text | Bucket | Notes |
|---|---:|---|---|---|---|
| 1 | L164 | `/jobs/` | Odisha Govt Recruitments — OPSC, OSSC & OSSSC Active Notices | **B (DELETE)** | Generic fallback card in hero/featured strip |
| 2 | L169 | `/mock-tests/` | Live CBT Mock Tests — OPSC OAS, OSSC CGL, OTET & OSSTET | **B (DELETE)** | Generic fallback card (`mock_tests` D1 table has 0 rows) |
| 3 | L174 | `/study-library/` | Official Exam Syllabus, Previous Year Papers (PYQ) & Answer Keys | **B (DELETE)** | Generic fallback card |
| 4 | L179 | `/schemes/` | Odisha State Scholarships & Citizen Welfare Schemes Tracker | **B (DELETE)** | Generic fallback card |
| 5 | L296 | `/results/` | Results, Cut-Offs & Merit Rank Estimator | **C (REVIEW)** | Quick-launch card for Results utility hub |
| 6 | L306 | `/admissions/` | Odisha Admissions & Counselling Tracker | **C (REVIEW)** | Quick-launch card for SAMS/OJEE utility hub |
| 7 | L326 | `/jobs/?slug=mmu-bhawanipatna-itep-teaching-recruitment-2026` | Maa Manikeshwari University (MMU) Bhawanipatna Walk-in: 31 ITEP Teaching Posts | **A (KEEP)** | Real owner-published notice |
| 8 | L333 | `/jobs/?org=opsc` | Odisha State Government & PSU Recruitments (OPSC / OSSC) | **B (DELETE)** | Generic placeholder job card |
| 9 | L340 | `/jobs/?org=central` | SSC, RRB, IBPS & Central Government Job Deadlines | **B (DELETE)** | Generic placeholder job card |
| 10 | L356 | `/guides/cbse-ctet-december-2026-22nd-edition-exam-dates-admit-card-notice` | CTET December 2026 (22nd Edition) Exam Dates, City Slip & Admit Card Schedule | **A (KEEP)** | Real owner-published notice |
| 11 | L363 | `/guides/ugc-net-december-2026-schedule-nta-guidelines` | UGC NET December 2026: Complete Exam Schedule, Subject-Wise Dates & Key NTA Guidelines | **A (KEEP)** | Real owner guide (**Fix slug:** D1 slug is `ugc-net-december-2026-complete-exam-schedule-subject-wise-dates-and-key-nta-guidelines`) |
| 12 | L370 | `/guides/ctet-february-2026-information-bulletin-syllabus-guide` | CTET February 2026: Complete Information Bulletin, Detailed Syllabus, Fee Rules & Odisha Centres | **A (KEEP)** | Real owner guide (**Fix slug:** D1 slug is `ctet-february-2026-complete-information-bulletin-detailed-syllabus-fee-rules-and-odisha-centres`) |
| 13 | L387 | `/jobs/?slug=bse-odisha-osstet-result-2026-scorecard-certificate-omr` | BSE Odisha OSSTET Result 2026 Out (79.15% Pass): Direct Link, Certificate & OMR Sheet | **A (KEEP)** | Real owner-published notice |
| 14 | L394 | `/jobs/?stage=result` | OPSC, OSSC & OSSSC Written Exam Results & Merit Lists | **B (DELETE)** | Generic placeholder result card |
| 15 | L401 | `/exams/#results` | OTET, OSSTET, OAVS & Central Teaching Exam Scorecards | **B (DELETE)** | Generic placeholder result card |
| 16 | L417 | `/current-affairs/` | Odisha State Governance, Schemes & Economy Daily Capsule | **B (DELETE)** | Generic placeholder CA card |
| 17 | L424 | `/current-affairs/` | National Polity, Economy & Science Competitive Digest | **B (DELETE)** | Generic placeholder CA card |
| 18 | L431 | `/current-affairs/` | Exam-Special Monthly Revision Highlights & Quiz Bank | **B (DELETE)** | Generic placeholder CA card |
| 19 | L448 | `/mock-tests/` | OPSC OAS & OSSC CGL Full-Length Bilingual CBT Series | **B (DELETE)** | Generic placeholder mock test card |
| 20 | L455 | `/mock-tests/` | OSSSC RI, ARI, Amin & PEO Pattern Mini Mock Tests | **B (DELETE)** | Generic placeholder mock test card |
| 21 | L462 | `/mock-tests/` | OTET, OSSTET & Odisha GK Subject Practice Quizzes | **B (DELETE)** | Generic placeholder mock test card |
| 22 | L478 | `/study-library/` | OPSC Civil Services (OAS) Official Syllabus & Prelims PYQs | **B (DELETE)** | Generic placeholder study card |
| 23 | L485 | `/study-library/` | OSSC CGL, PEO, RI/ARI & Forest Guard Solved Question Sets | **B (DELETE)** | Generic placeholder study card |
| 24 | L492 | `/resources/` | OTET, OSSTET, B.Ed & UGC NET Previous Year Papers | **B (DELETE)** | Generic placeholder study card |
| 25 | L509 | `/schemes/` | Odisha State Scholarship Portal & Post-Matric Stipends | **B (DELETE)** | Generic placeholder scheme card |
| 26 | L516 | `/schemes/` | Gopabandhu Sikhya Sahayata & Merit Financial Aid | **B (DELETE)** | Generic placeholder scheme card |
| 27 | L523 | `/schemes/` | Family Welfare, Women Empowerment & Farmer Support | **B (DELETE)** | Generic placeholder scheme card |

### 2.2 Client JS Mock Arrays, Demo `localStorage` Defaults & Hardcoded Notices (BUCKET B — DELETE / REPLACE WITH LIVE D1 OR EMPTY STATE)

| File | Lines | Symbol | Items | Behavior & Exact Mock Contents | Bucket |
|---|---|---|---:|---|---|
| `assets/js/application-status-grievance-tracker.js` | L167–L184 | `sampleLedger()` | 2 | **Pre-fills `localStorage` on first visit** with `sample-ossc-cgl` (`SAMPLE-0001`) & `sample-osssc-ri` (`SAMPLE-0002` / `SAMPLE-ROLL-77`), displaying **"Total Applied: 2"** to every brand-new user. *(Keep the tracker & 5 Commission Helpdesks in Bucket C; remove `sampleLedger()` default!)* | **B (DELETE)** |
| `assets/js/qr-flyer-generator.js` | L266–L311 | `FALLBACK_NOTICES` | 4 | Hardcoded fake 2026 recruitment posters: `opsc-oas` (399 Posts, Dec 20), `ossc-cglre` (586 Posts, Dec 24), `osssc-ri-amin` (2,895 Posts, Dec 28), `oprb-si` (933 Posts, Dec 30). | **B (DELETE)** |
| `assets/js/weekly-digest-composer.js` | L24–L97 | `FALLBACK_ITEMS` | 8 | Hardcoded fake Dec 2026 digest items (`opsc-oas-closing`, `ossp-scholarship-closing`, `ossc-cglre-new`, `osssc-district-new`, `oavs-admit-card`, `oprb-si-exam`, `ossc-key-result`, `otet-result`). | **B (DELETE)** |
| `assets/js/subscription-alert-hub.js` | L40–L91 | `FALLBACK_ITEMS` | 5 | Hardcoded fake Dec 2026 RSS/JSON/ICS alerts (`opsc-oas-2026`, `ossc-cglre-2026`, `osssc-ri-admit-2026`, `oprb-si-result-2026`, `odisha-scholarship-2026`). | **B (DELETE)** |
| `assets/js/multi-post-eligibility-matrix.js` | L32–L145 | `DEFAULT_NOTICES` | 8 | Hardcoded sample 2026 drives (`opsc-oas-2026`, `ossc-cglre-2026`, `osssc-district-2026`, `oprb-police-si-2026`, `osssc-forest-2026`, `oavs-ltr-teacher-2026`, `ssc-cgl-2026`, `rrb-ntpc-2026`). | **B (DELETE)** |
| `assets/js/current-affairs-hub.js` | L36–L109, L733 | `CURATED_BULLETINS` | 6 | **Always concatenated onto live D1 bulletins** (`liveCa.concat(CURATED_BULLETINS)`): 6 synthetic Nov 2026 bulletins (`ca:paradip-green-hydrogen-2026`, `ca:bbsr-semiconductor-design-2026`, `ca:opsc-osssc-digital-governance-2026`, `ca:odisha-hockey-kalinga-sports-2026`, `ca:india-dpi-upi-global-2026`, `ca:subhadra-dbt-financial-inclusion-2026`). | **B (DELETE)** |
| `assets/js/exam-calendar-tracker.js` | L45–L179, L385 | `CURATED_SCHEDULE` | 7 | **Always merged with D1 schedule** (`mergeD1Items(CURATED_SCHEDULE, items)`): 7 hardcoded schedules including fabricated 2026–27 dates for OSSC CGLRE Specialist 2025, OPSC OCS Mains/Interview, OSSSC Combined Jan–Feb 2027, OPRB, etc. | **B (DELETE)** |
| `assets/js/mock-tests-hub.js` | L36–L97 | `EXAM_COUNTDOWNS` | 6 | Hardcoded exam countdown cards with invented dates (`oavs-2026`: `18 Jan 2027`, `otet-osstet`: `28 Jan 2027`, `ossc-cgl`: `08 Feb 2027`, `opsc-oas`: `14 Mar 2027`) + stale `/guides/ugc-net-december-2026-schedule-nta-guidelines` URL. | **B (DELETE)** |
| `assets/js/photo-signature-resizer.js` | L217–L266, L496 | `createSampleSourceCanvas()` | 1 | On-demand "Try Sample Photo / Signature" canvas preview (only triggered when user clicks button; benign utility preview, noted for completeness). | **C (REVIEW)** |

### 2.3 Hardcoded Stub Fallback Strings (`"As per scheme norms"`, `"Eligible Citizens"`) & Dead Legacy Generators (BUCKET B)

| File | Lines | Exact Code / Symbol | Impact | Bucket |
|---|---|---|---|---|
| `functions/_lib/schemes-directory-ssr.js` | L327–L328 | `item.beneficiary_group \|\| 'Eligible Citizens'` & `item.benefit_amount \|\| 'As per scheme norms'` | Renders placeholder metadata on legacy SSR `/schemes/<slug>` pages whenever D1 fields are blank | **B (DELETE)** |
| `functions/_lib/schemes-directory-studio.js` | L471 | `meta.beneficiary_group \|\| 'Eligible Citizens'` | Auto-injects `"Eligible Citizens"` stub when syncing legacy directory nodes into `schemes_directory_items` | **B (DELETE)** |
| `assets/js/schemes-portal.js` | L299 | `scheme.target_beneficiaries \|\| 'Eligible Citizens'` | JSON-LD `GovernmentService.audience.audienceType` fallback | **B (DELETE)** |
| `admin/schemes-publishing-studio.js` | L134, L140 | `'As per norms'` / `'Eligible Citizens'` | Broadcast WhatsApp/Telegram copy fallback when scheme fields are blank | **B (DELETE)** |
| `functions/_lib/admin-pdf-to-post.js` | L290 | `'As per Odisha Govt. / Official Notification Norms'` | Auto-fills default pay-scale string during PDF-to-Post extraction | **C (REVIEW)** |
| `functions/api/public/scholarships-hub.js` | L304 | `'As per official portal norms'` | Income ceiling fallback when scholarship row lacks income limit | **C (REVIEW)** |
| `functions/api/public/careers-hub.js` | L242 | `'As per Odisha Govt / Central recruitment norms'` | Age-range fallback on careers hub | **C (REVIEW)** |
| `assets/js/jobs-hub.js` | L259 | `'As per Central Norms'` | Fee fallback for central notices | **C (REVIEW)** |
| `functions/_lib/files-media-batch1.js` | L104–L145 | `STARTER_FILES` | Source of the 7 fake 0-byte `uploaded_by = "system"` rows in `media_files` | **B (DELETE)** |
| `functions/_lib/jobs-*-cat0[1-8]-enrichment.js` | 8 files (~2,400 lines) | `CAT01_HANDBOOKS` .. `CAT08_HANDBOOKS` | Legacy auto-enrichment handbook generators imported by `jobs-directory-studio.js` (legacy directory tables are now 0 rows) | **B (DELETE)** |
| `scripts/seed-about-d1.mjs`, `seed-ecosystem-d1.mjs`, `seed-schemes-tree-d1.mjs`, `seed-study-library-d1.mjs`, `seed-local-users.mjs`, `migrations/0129_seed_live_odisha_content.sql` | 6 files | Legacy D1 seeders | Obsolete bulk sample/mock seed scripts targeting purged legacy tables (`posts`, `schemes_directory`, `*_directory_nodes`, etc.). *(Note: `functions/api/admin/seed-odisha.js` already has empty arrays `SEED_JOBS = []`, `SEED_CA = []`, `SEED_TESTS = []`.)* | **B (DELETE)** |
| `scripts/seed-jnv-sundargarh-contractual-teacher-2026-27.sql`, `scripts/seed-sb-womens-college-cuttack-itep-2027-28.sql`, `assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf` | 3 files | Owner notice SQL + PDF | Real owner-published recruitment notices & official hosted PDF | **A (KEEP)** |
| `scripts/seed-full-site-admin-sync-v461.sql` | 1 file (263 KB) | v461 full-site sync SQL | Re-seeds the 18 careers, 12 schemes, 7 study tracks, 9 guides, 3 HP blocks & taxonomy into D1 — align with Bucket C review decision | **C (REVIEW)** |

### 2.4 Built-In Evergreen Reference Libraries & Structural Utilities (BUCKET C — REVIEW)

| Category | Files & Key Symbols | Item Count | Purpose |
|---|---|---:|---|
| **30-District & 314-Block Odisha Atlas** | `assets/js/odisha-admin-directory.js` (`DISTRICTS`), `functions/api/public/odisha-hub.js` (`ODISHA_30_DISTRICTS_ATLAS`, `CORE_ODISHA_CAPSULES`, `ODISHA_GK_QUIZ`), `assets/js/odisha-district-filter.js`, `assets/js/odisha-districts.js`, `assets/js/district-exam-center-planner.js` (`DISTRICT_HUBS`), `assets/js/district-reservation-roster.js` (`DISTRICTS`) | 30 districts / 314 blocks + 4 capsules + 5 GK MCQs | Core Odisha geographic, administrative, exam-center transit, and reservation reference platform |
| **18 Career Roadmaps Library** | `functions/_lib/built-in-roadmaps-data.js` (`BUILT_IN_CAREER_ROADMAPS_D1`), `assets/js/careers-roadmap-library.js`, `functions/api/public/careers-hub.js` (`CORE_CAREER_ROADMAPS`), `functions/_lib/career-hubs-data.js` (`HUBS`) | 18 roadmaps (+ 8 legacy hub summaries) | Bilingual Odisha & National career pathways explorer (`/careers/`) |
| **Eligibility, Scheme & Scholarship Finders** | `assets/js/schemes-eligibility-finder.js` (`FLAGSHIP_SCHEMES`), `assets/js/scholarship-aid-finder.js` (`SCHOLARSHIP_SCHEMES`), `functions/api/public/scholarships-hub.js` (`FLAGSHIP_SCHOLARSHIPS`), `assets/js/teacher-eligibility-checker.js`, `assets/js/pet-pst-standards-checker.js`, `assets/js/job-readiness-checker.js` | 7 welfare + 8 scholarship profiles + 3 checkers | Interactive citizen & candidate eligibility evaluators |
| **Commission Helpdesk & RTI Directory** | `assets/js/application-status-grievance-tracker.js` (`DIRECTORY`, `ESCALATION_PORTALS`, RTI/representation template builder) | 5 official commissions (OPSC, OSSC, OSSSC, OPRB, OAVS) | Personal tracker & official helpdesk/grievance generator *(after deleting `sampleLedger()` in Bucket B!)* |
| **Admissions, Cut-Offs & PYQ Vault** | `assets/js/admissions-counselling-tracker.js` (`ADMISSION_TRACKS`), `assets/js/results-cutoff-estimator.js` (`BENCHMARKS`), `assets/js/pyq-vault-analyzer.js` (`PYQ_PAPERS`), `functions/api/public/exams-hub.js` (`FLAGSHIP_EXAM_TRACKS`, `DAILY_QUIZ_BANK`), `functions/api/public/study-hub.js` (`CORE_STUDY_PACKS`) | 8 admission tracks, 7 exam cut-offs, 12 PYQ papers, 7 exam tracks, 7 study packs | Evergreen exam-prep & counselling utilities |
| **Offline Practice MCQ & Flashcard Banks** | `assets/js/mock-tests-hub.js` (`ODISHA_GK_QUESTIONS` 25, `TEACHING_QUESTIONS` 25, `REASONING_QUANT_QUESTIONS` 25), `assets/js/gk-flashcard-deck.js` (`FLASHCARD_DECK` 30), `assets/js/current-affairs-hub.js` (`MCQ_BANK` 12), `functions/_lib/article-mini-quiz.js` (3 banks) | 75 CBT MCQs + 30 flashcards + 12 CA MCQs + 3 mini-quiz banks | Static bilingual self-test practice libraries *(keep or replace with D1 `mock_tests`)* |
| **Odisha Govt Employee & Candidate Calculators (20 Tools)** | `orsp-salary-estimator.js`, `income-tax-takehome-estimator.js`, `pay-arrear-calculator.js`, `retirement-corpus-calculator.js`, `macp-progression-simulator.js`, `employee-advance-gpf-calculator.js`, `transfer-tada-calculator.js`, `service-rules-pension-guide.js`, `negative-marking-simulator.js`, `answer-key-normalizer.js`, `cgpa-percentage-converter.js`, `certificate-fee-matrix.js`, `edistrict-service-walkthrough.js`, `holiday-exam-logistics.js`, `document-pack-validator.js`, `photo-signature-resizer.js`, `typing-skill-arena.js`, `syllabus-mastery-tracker.js`, `study-packet-compiler.js`, `study-streak-planner.js`, `tools-quick-jump-directory.js` (`TOOL_CATALOG` 25), `offline-toolkit-hub.js` | 22 client-side tools | Pure zero-backend calculators & checklists (zero fake notices) |
| **Homepage Trending Topics Fallback** | `functions/_lib/trending-topics.js` (`DEFAULT_TRENDING_TOPICS`) | 6 hub topic cards | Static fallback metadata if `homepage_blocks` is empty |

---

## Section 3 — Consolidated 3-Bucket Action Manifest

### BUCKET A — KEEP (Personally Published Real Content — ZERO Touch / Preserve 100%)

1. **`job_articles` (5 rows):**
   - `job_mmu_bhawanipatna_itep_2026` — MMU Bhawanipatna Walk-in: 31 ITEP Teaching Posts
   - `job_cbse_ctet_dec_2026_22nd_edition` — CBSE CTET December 2026 (22nd Edition) Exam Dates & Admit Card
   - `job_bse_odisha_osstet_result_2026` — BSE Odisha OSSTET Result 2026 Out (79.15% Pass)
   - `job_sb_womens_college_cuttack_itep_2027_28` — Shailabala Women's (Auto.) College, Cuttack — ITEP Guest Faculty (10 Posts)
   - `job_jnv_sundargarh_contractual_teacher_2026_27` — PM SHRI School JNV Sundargarh — Contractual Teacher (05 Posts)
2. **`informative_guides` (6 rows):**
   - `guide_oavs_recruitment_2026_advt_1` — OAVS Recruitment 2026 (Advt. No. 1/2026): 815 Posts Complete Guide
   - `guide_oavs_2026_remaining_days_strategy` — OAVS 2026 Remaining Days Preparation Strategy
   - `guide_ugc_net_dec_2026_schedule_nta` — UGC NET December 2026 Complete Exam Schedule & NTA Guidelines
   - `guide_ctet_feb_2026_bulletin_syllabus` — CTET February 2026 Information Bulletin, Syllabus & Odisha Centres
   - `guide_cbse_ctet_dec_2026_22nd_edition` — CTET December 2026 (22nd Edition) Exam Dates & Admit Card
   - `guide_bse_odisha_osstet_result_2026` — BSE Odisha OSSTET Result 2026 Out (79.15% Pass)
3. **`cso_current_affairs` (4 rows):**
   - `ca-2026-11-26-ug-net-december-2026-exam-city-intimatio`
   - `ca-2026-11-27-ugc-net-december-2026-schedule-guide`
   - `ca-2026-11-27-cbse-ctet-22nd-edition-dec-2026-notice`
   - `ca-2026-11-27-bse-odisha-osstet-result-2026`
4. **Owner Assets, Metadata & Taxonomy:**
   - `homepage_blocks`: `lu_chain_jobs_job_mmu_bhawanipatna_itep_2026`, `lu_chain_jobs_job_cbse_ctet_dec_2026_22nd_edition` (2 rows)
   - `cso_latest_updates_meta`: 4 valid guide metadata rows (`guide_oavs_*`, `guide_ctet_*`, `guide_ugc_net_*`)
   - `job_taxonomy_nodes`: 2 owner-created nodes (`jtax_l2_mwud1byk_587811` Teaching, `jtax_l3_mwud1xi2_cc36fb` OAVS)
   - `media_files` (16 owner-uploaded rows by `commonsenseodisha@gmail.com`) & `media_assets` (5 OAVS guide cover images)
   - `urc_users`: 3 real owner accounts (`cso_usr_mwdleu6k_1rfgh`, `cso_usr_mwaz465d_gspcv`, `cso_usr_mwbjr5zi_5jrvi`)
   - Repo files: `assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf`, `scripts/seed-jnv-sundargarh-contractual-teacher-2026-27.sql`, `scripts/seed-sb-womens-college-cuttack-itep-2027-28.sql`, plus `index.html` cards #7, #10, #11, #12, #13 (fix shortened href slugs on #11 & #12).

---

### BUCKET B — DELETE (Mock / Demo / Placeholder / Stub Content — Safe Cleanup Candidates)

1. **D1 Mock / Demo / Broken Rows (201 rows total across 27 tables):**
   - `community_posts`: all **5** seeded spotlight/poll/quiz/playbook rows
   - `crawl_gov_drafts`: all **31** broken scraper nav/image drafts
   - `cso_latest_updates_meta`: **1** orphaned row (`guide_mwx9ngcj_e3e9q`)
   - `media_files`: **7** dummy 0-byte `uploaded_by = "system"` rows (`mfile-av-paika-lecture`, `mfile-edu-*`, `mfile-odisha-gk-compendium`, `mfile-portal-hero-banner`)
   - `homepage_blocks`: **12** stale/duplicate rows (3 `hp_sync_*` + 9 blocks pointing to legacy `/jobs-careers#*`, `/schemes-benefits/`, `#`, or `/#cso-trending-topics`)
   - **Orphaned Legacy Taxonomy Nodes (98 rows):** **30** legacy migration-0139 rows in `scheme_taxonomy_nodes` *(coordinate with Bucket C decision on `scheme_articles`)*, **42** unpublished/orphaned rows in `study_taxonomy_nodes`, **26** unpublished/orphaned rows in `community_taxonomy_nodes`
   - **Legacy Nov 16–17 Demo Batch Tables (47 rows):** `urc_users` (8 fake/test accounts), `urc_student_questions` (2), `urc_comments` (3), `urc_topic_suggestions` (2), `urc_error_reports` (2), `urc_moderation_queue` (2), `mkt_sponsors` (2), `mkt_campaigns` (2), `mkt_promo_banners` (2), `mkt_promo_landing_pages` (2), `mkt_social_share_cards` (2), `comm_admit_card_alerts` (2), `comm_scheme_dbt_alerts` (2), `fin_products` (3), `fin_paid_resources` (4), `fin_donation_campaigns` (1), `fin_subscription_plans` (2), `edu_question_bank` (1), `edu_resource_links` (1), `edu_student_dashboard_widgets` (2)
2. **Static HTML & Client JS Mock/Demo Defaults:**
   - `index.html`: **20** generic static fallback `<article>` cards (#1–#4, #8–#9, #14–#27)
   - `assets/js/application-status-grievance-tracker.js`: `sampleLedger()` (`Total Applied: 2` demo default)
   - `assets/js/qr-flyer-generator.js`: `FALLBACK_NOTICES` (4 fake 2026 posters)
   - `assets/js/weekly-digest-composer.js`: `FALLBACK_ITEMS` (8 fake Dec 2026 items)
   - `assets/js/subscription-alert-hub.js`: `FALLBACK_ITEMS` (5 fake Dec 2026 alerts)
   - `assets/js/multi-post-eligibility-matrix.js`: `DEFAULT_NOTICES` (8 fake 2026 drives)
   - `assets/js/current-affairs-hub.js`: `CURATED_BULLETINS` (6 synthetic bulletins concatenated onto live D1)
   - `assets/js/exam-calendar-tracker.js`: `CURATED_SCHEDULE` (7 hardcoded dates merged into live D1)
   - `assets/js/mock-tests-hub.js`: `EXAM_COUNTDOWNS` (6 hardcoded countdown cards with invented 2027 dates)
3. **Stub Strings & Obsolete Legacy Seeders:**
   - `"Eligible Citizens"` / `"As per scheme norms"` fallbacks in `functions/_lib/schemes-directory-ssr.js:L327-L328`, `functions/_lib/schemes-directory-studio.js:L471`, `assets/js/schemes-portal.js:L299`, `admin/schemes-publishing-studio.js:L134,L140`
   - `functions/_lib/files-media-batch1.js` `STARTER_FILES`
   - `functions/_lib/jobs-*-cat0[1-8]-enrichment.js` (8 dead enrichment files)
   - Legacy seed scripts: `scripts/seed-about-d1.mjs`, `scripts/seed-ecosystem-d1.mjs`, `scripts/seed-schemes-tree-d1.mjs`, `scripts/seed-study-library-d1.mjs`, `scripts/seed-local-users.mjs`, `migrations/0129_seed_live_odisha_content.sql`

---

### BUCKET C — REVIEW (Reference Utilities, Built-In Evergreen Libraries & Core Platform Scaffolding)

Owner decision required before any next-step cleanup — keep as evergreen core platform utilities OR trim/replace with manual Admin Studio publishing:

1. **v461 Synced Evergreen D1 Libraries (46 rows + `scripts/seed-full-site-admin-sync-v461.sql`):**
   - `careers_articles` (**18** Career Roadmaps) — synced from `functions/_lib/built-in-roadmaps-data.js`
   - `scheme_articles` (**12** Flagship Odisha Schemes & Scholarships) — currently linked to unpublished `0139` taxonomy nodes; re-map to active `0019` taxonomy if kept
   - `study_articles` (**7** Exam Track Syllabus & Pattern Guides)
   - `informative_guides` (**9** v461 synced Odisha Atlas/GK, Cut-Off & SAMS/OJEE Admissions guides)
2. **Client-Side & Worker Reference Utilities (Zero Fake Live Notices):**
   - **30-District & 314-Block Odisha Atlas** (`odisha-admin-directory.js`, `odisha-hub.js`, `district-exam-center-planner.js`, `district-reservation-roster.js`)
   - **18 Career Roadmaps Explorer** (`careers-roadmap-library.js`, `built-in-roadmaps-data.js`, `careers-hub.js`)
   - **Eligibility, Scheme & Scholarship Finders** (`schemes-eligibility-finder.js`, `scholarship-aid-finder.js`, `scholarships-hub.js`, `teacher-eligibility-checker.js`, `pet-pst-standards-checker.js`, `job-readiness-checker.js`)
   - **Commission Helpdesk & RTI Directory** (`application-status-grievance-tracker.js` helpdesk/grievance generator, minus `sampleLedger()`)
   - **Admissions, Cut-Offs, PYQ Vault & Static Practice Banks** (`admissions-counselling-tracker.js`, `results-cutoff-estimator.js`, `pyq-vault-analyzer.js`, `gk-flashcard-deck.js`, `mock-tests-hub.js` 75-MCQ banks, `current-affairs-hub.js` 12-MCQ bank, `article-mini-quiz.js`, `exams-hub.js`, `study-hub.js`)
   - **22 Odisha Employee & Candidate Calculators** (ORSP Salary, Income Tax, Pay Arrear, Retirement/DCRG, MACP, GPF/HBA Advance, Transfer TA/DA, Leave/Pension, Negative Marking, Answer-Key Normalizer, CGPA Converter, Certificate Validity/Fees, e-District Walkthrough, Holiday Calendar, PDF Pack Validator, Photo/Signature Resizer, Typing Arena, Syllabus Mastery, Study Packet Compiler, Study Streak Planner, Quick-Jump Directory, Offline Toolkit Hub)
3. **Institutional & Platform D1 Scaffolding (313 rows):**
   - `about_articles` (2 Charter/Editorial Policy pages) & `about_official_sources` (11 `.gov.in` portals)
   - `site_pages` (23 legal & core portal route definitions)
   - Active taxonomies: `job_taxonomy_nodes` (48 migration rows — review dual `0138` vs `0018` L2 overlap), `scheme_taxonomy_nodes` (24 active `0019` rows), `study_taxonomy_nodes` (16 active `0020`/`0021` rows), `community_taxonomy_nodes` (4 active `0022` rows), `career_taxonomy_nodes` (38), `about_taxonomy_nodes` (18), `exam_taxonomy` (44)
   - Navigation, Homepage Chrome & Editor Templates: `homepage_blocks` (26 structural rows), `nav_categories` (5), `nav_menu_items` (5), `content_categories` (6), `candidate_doc_templates` (8), `candidate_hub_modules` (8), `editorial_snippets` (12), `career_bilingual_snippets` (10), `community_reward_rules` (1), `edu_tools_registry` (4)


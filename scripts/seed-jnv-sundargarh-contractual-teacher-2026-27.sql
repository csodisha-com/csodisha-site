-- Idempotent Bilingual Upsert: PM SHRI School JNV Sundargarh — Contractual Teacher Recruitment 2026–27 (05 Posts)
-- Ref: L.No/JNVSNG/2026-27/2197, Dated 16.11.2026 (School Code: 19073, CBSE Aff. No.: 1540005)
-- Execute via: npx wrangler d1 execute cso-database --remote --file=scripts/seed-jnv-sundargarh-contractual-teacher-2026-27.sql

INSERT INTO job_articles (
  id,
  slug,
  category_l1_id,
  category_l2_id,
  category_l3_id,
  sector_badge,
  title_en,
  title_or,
  summary_en,
  summary_or,
  organisation_en,
  organisation_or,
  advt_number,
  total_vacancies,
  qualification_level,
  qualification_summary,
  min_age,
  max_age,
  age_cutoff_date,
  age_limit_summary,
  odisha_domicile_required,
  salary_pay_scale,
  selection_mode,
  location_district,
  application_start_date,
  last_date,
  exam_date,
  cover_image_url,
  cover_image_caption,
  article_body_en,
  article_body_or,
  vacancy_breakdown_json,
  important_dates_json,
  fee_structure_json,
  selection_steps_json,
  cutoff_reference_json,
  lifecycle_updates_json,
  linked_study_ids_json,
  official_apply_url,
  official_website_url,
  notification_pdf_url,
  syllabus_pdf_url,
  pdf_index_bookmarks_json,
  extra_attachments_json,
  lifecycle_stage,
  corrigendum_note_en,
  corrigendum_note_or,
  scheduled_publish_at,
  is_featured,
  is_published,
  published_at,
  updated_at,
  region_scope,
  publish_at,
  expires_at,
  notification_url,
  apply_url,
  admit_card_url,
  answer_key_url,
  result_url,
  corrigendum_note,
  quiz_json
) VALUES (
  'job_jnv_sundargarh_contractual_teacher_2026_27',
  'jnv-sundargarh-contractual-teacher-walk-in-2026-27',
  'jtax_l1_government',
  'jtax_l2_mwud1byk_587811',
  '',
  'Central Govt / NVS Teaching',
  'PM SHRI School JNV Sundargarh — Contractual Teacher Recruitment 2026–27 (05 Posts)',
  'ପିଏମ୍ ଶ୍ରୀ ଜବାହର ନବୋଦୟ ବିଦ୍ୟାଳୟ (JNV), ସୁନ୍ଦରଗଡ଼ — ଚୁକ୍ତିଭିତ୍ତିକ ଶିକ୍ଷକ ନିଯୁକ୍ତି ୨୦୨୬–୨୭ (୫ଟି ପଦବୀ)',
  'PM SHRI School Jawahar Navodaya Vidyalaya (JNV), Sundargarh (Ref: L.No/JNVSNG/2026-27/2197, Dated 16.11.2026) invites eligible candidates for a Walk-In Interview on 23.11.2026 (09:00 AM reporting; 11:00 AM interview) at JNV Sundargarh Campus, Zinc Nagar for 05 Contractual Teacher posts (TGT English, Art Teacher, TGT Odia, PGT Chemistry, PGT Geography) for Session 2026–27.',
  'ପିଏମ୍ ଶ୍ରୀ ଜବାହର ନବୋଦୟ ବିଦ୍ୟାଳୟ (JNV), ସୁନ୍ଦରଗଡ଼ (ପତ୍ର ସଂଖ୍ୟା: L.No/JNVSNG/2026-27/2197, ତା. ୧୬.୧୧.୨୦୨୬) ପକ୍ଷରୁ ୨୦୨୬–୨୭ ଶିକ୍ଷାବର୍ଷ ପାଇଁ ୫ଟି ଚୁକ୍ତିଭିତ୍ତିକ ଶିକ୍ଷକ ପଦବୀ (TGT ଇଂରାଜୀ, କଳା ଶିକ୍ଷକ, TGT ଓଡ଼ିଆ, PGT ରସାୟନ ବିଜ୍ଞାନ, PGT ଭୂଗୋଳ) ନିମନ୍ତେ ୨୩.୧୧.୨୦୨୬ (ସକାଳ ୦୯:୦୦ ରିପୋର୍ଟିଂ; ୧୧:୦୦ ସାକ୍ଷାତକାର) ରେ ଜିଙ୍କ୍ ନଗର, ସୁନ୍ଦରଗଡ଼ ସ୍ଥିତ JNV କ୍ୟାମ୍ପସ୍‌ରେ ୱାକ୍-ଇନ୍ ସାକ୍ଷାତକାର ଆୟୋଜିତ ହେଉଅଛି।',
  'Navodaya Vidyalaya Samiti (NVS) / PM SHRI JNV Sundargarh',
  'ନବୋଦୟ ବିଦ୍ୟାଳୟ ସମିତି (NVS) / ପିଏମ୍ ଶ୍ରୀ JNV ସୁନ୍ଦରଗଡ଼',
  'L.No/JNVSNG/2026-27/2197 (Dated 16.11.2026)',
  5,
  'Post Graduate / B.Ed.',
  'PG (50%) + B.Ed. (PGT Chemistry/Geography) / Graduation + B.Ed. / Fine Arts (TGT English, TGT Odia, Art Teacher)',
  NULL,
  50,
  '2026-12-01',
  'Max 50 Years (as on 01.12.2026)',
  0,
  'As per Navodaya Vidyalaya Samiti (NVS) Contractual Teacher Norms',
  'Walk-In Interview & Original Document Verification (23 Nov 2026)',
  'Sundargarh',
  '2026-11-16',
  '2026-11-23',
  '2026-11-23',
  '',
  'PM SHRI School JNV Sundargarh — Contractual Teacher Recruitment 2026–27 (05 Posts)',
  '## Overview: PM SHRI School JNV Sundargarh — Contractual Teacher Recruitment 2026–27

**PM SHRI School Jawahar Navodaya Vidyalaya (JNV), Zinc Nagar, Sundargarh – 770072** (under **Navodaya Vidyalaya Samiti**, Bhopal Region, Ministry of Education, Govt. of India; **School Code: 19073**, **CBSE Affiliation No.: 1540005**) has issued **Ref: L.No/JNVSNG/2026-27/2197 (Dated 16.11.2026)** for engagement of **05 Contractual Teachers** purely on a temporary / contractual basis for the **Academic Session 2026–27** via **Walk-In Interview**.

- **Recruiting Body:** Navodaya Vidyalaya Samiti (NVS) / PM SHRI JNV Sundargarh
- **Reference No. & Date:** **L.No/JNVSNG/2026-27/2197**, Dated **16.11.2026**
- **School Code & CBSE Affiliation:** School Code **19073** · CBSE Aff. No. **1540005**
- **District & Venue:** **PM SHRI JNV Sundargarh Campus, Zinc Nagar, Sundargarh – 770072 (Odisha)**
- **Total Vacancies:** **05 Posts** (TGT English 01, Art Teacher 01, TGT Odia 01, PGT Chemistry 01, PGT Geography 01)
- **Upper Age Limit:** **Max 50 Years (as on 01.12.2026)** as specified in the official Biodata Form
- **Application Fee:** **₹0 (Walk-In Interview)**
- **Walk-In Interview Date:** **23 November 2026** (`09:00 AM` Reporting & Registration; `11:00 AM onwards` Interview)

### Direct Official Links & Notification PDF
- **Download Official Notice & Biodata Form PDF:** [JNV Sundargarh Contractual Teacher Notice + Biodata Form PDF](https://csodisha.com/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf)
- **Official JNV Sundargarh Portal:** [https://navodaya.gov.in/nvs/nvs-school/Sundargarh/en/about_us/About-JNV/](https://navodaya.gov.in/nvs/nvs-school/Sundargarh/en/about_us/About-JNV/)
- **Sundargarh District Official Portal:** [https://sundargarh.odisha.gov.in](https://sundargarh.odisha.gov.in)

## Complete 05-Post Vacancy Breakdown & Post-Wise Qualifications

| Sl. No. | Post / Subject | Vacancies | Essential Educational Qualification (NVS Norms) |
| --- | --- | --- | --- |
| **01** | **TGT (English)** | **01** | Bachelor''s Degree (50%+ marks) with English as a subject in all 3 years + **B.Ed.** + CTET / OSSTET (as per NVS norms) |
| **02** | **Art Teacher** | **01** | Five Years'' Recognized Diploma in Drawing & Painting / Sculpture / Graphic Art **OR** Four Years'' Diploma in Fine Arts & Crafts from Visva-Bharati / Equivalent **OR** B.F.A. / M.F.A. / Graduation with Fine Arts |
| **03** | **TGT (Odia)** | **01** | Bachelor''s Degree (50%+ marks) with Odia as a subject in all 3 years + **B.Ed.** + CTET / OSSTET (as per NVS norms) |
| **04** | **PGT (Chemistry)** | **01** | Master''s Degree (50%+ marks) in Chemistry / Bio-Chemistry from a recognized University + **B.Ed.** (from NCTE-recognized institution) |
| **05** | **PGT (Geography)** | **01** | Master''s Degree (50%+ marks) in Geography from a recognized University + **B.Ed.** (from NCTE-recognized institution) |

## Walk-In Interview Schedule, Reporting & Document Checklist

- **Notice Release Date:** **16 November 2026**
- **Walk-In Interview Date:** **23 November 2026**
- **Reporting & Document Verification Time:** **09:00 AM** sharp
- **Interview Commencement:** **11:00 AM onwards**
- **Venue:** **PM SHRI School Jawahar Navodaya Vidyalaya (JNV), Zinc Nagar, Sundargarh – 770072, Odisha**
- **Documents to Carry:**
  1. Duly filled **Biodata Form** (attached in the [official PDF](https://csodisha.com/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf)) with recent passport-size photograph affixed.
  2. **All Original Educational & Experience Certificates / Marksheets** (10th, +2, Graduation, Post-Graduation, B.Ed. / Fine Arts Diploma, CTET/OSSTET, Teaching Experience if any).
  3. **One complete set of Self-Attested Photocopies** of all certificates, marksheets, and valid Photo ID proof (Aadhaar / Voter ID / PAN).
- **Important Note:** Engagement is purely contractual for Academic Session 2026–27 against NVS norms. **No TA/DA** will be paid for attending the Walk-In Interview.',
  '## ସାରାଂଶ: ପିଏମ୍ ଶ୍ରୀ JNV ସୁନ୍ଦରଗଡ଼ — ଚୁକ୍ତିଭିତ୍ତିକ ଶିକ୍ଷକ ନିଯୁକ୍ତି ୨୦୨୬–୨୭

**ପିଏମ୍ ଶ୍ରୀ ଜବାହର ନବୋଦୟ ବିଦ୍ୟାଳୟ (JNV), ଜିଙ୍କ୍ ନଗର, ସୁନ୍ଦରଗଡ଼ – ୭୭୦୦୭୨** (**ନବୋଦୟ ବିଦ୍ୟାଳୟ ସମିତି**, ଭୋପାଳ ଅଞ୍ଚଳ, ଶିକ୍ଷା ମନ୍ତ୍ରଣାଳୟ, ଭାରତ ସରକାର; **ସ୍କୁଲ୍ କୋଡ୍: 19073**, **CBSE ଆଫିଲିଏସନ୍ ନଂ.: 1540005**) ପକ୍ଷରୁ **ପତ୍ର ସଂଖ୍ୟା: L.No/JNVSNG/2026-27/2197 (ତା. ୧୬.୧୧.୨୦୨୬)** ଅନୁଯାୟୀ ୨୦୨୬–୨୭ ଶିକ୍ଷାବର୍ଷ ପାଇଁ **୫ଟି ଚୁକ୍ତିଭିତ୍ତିକ ଶିକ୍ଷକ ପଦବୀ** ନିମନ୍ତେ **ୱାକ୍-ଇନ୍ ସାକ୍ଷାତକାର** ଆହ୍ୱାନ କରାଯାଇଛି।

- **ନିଯୁକ୍ତିଦାତା ସଂସ୍ଥା:** ନବୋଦୟ ବିଦ୍ୟାଳୟ ସମିତି (NVS) / ପିଏମ୍ ଶ୍ରୀ JNV ସୁନ୍ଦରଗଡ଼
- **ବିଜ୍ଞପ୍ତି ସଂଖ୍ୟା ଓ ତାରିଖ:** **L.No/JNVSNG/2026-27/2197**, ତା. **୧୬.୧୧.୨୦୨୬**
- **ସ୍କୁଲ୍ କୋଡ୍ ଓ CBSE ନଂ.:** ସ୍କୁଲ୍ କୋଡ୍ **19073** · CBSE Aff. No. **1540005**
- **ଜିଲ୍ଲା ଓ ସ୍ଥାନ:** **ପିଏମ୍ ଶ୍ରୀ JNV ସୁନ୍ଦରଗଡ଼ କ୍ୟାମ୍ପସ୍, ଜିଙ୍କ୍ ନଗର, ସୁନ୍ଦରଗଡ଼ – ୭୭୦୦୭୨**
- **ମୋଟ ପଦବୀ:** **୫ଟି** (TGT ଇଂରାଜୀ ୦୧, କଳା ଶିକ୍ଷକ ୦୧, TGT ଓଡ଼ିଆ ୦୧, PGT ରସାୟନ ବିଜ୍ଞାନ ୦୧, PGT ଭୂଗୋଳ ୦୧)
- **ସର୍ବୋଚ୍ଚ ବୟସ ସୀମା:** **ସର୍ବାଧିକ ୫୦ ବର୍ଷ (୦୧.୧୨.୨୦୨୬ ସୁଦ୍ଧା)** — ବାୟୋଡାଟା ଫର୍ମ ଅନୁଯାୟୀ
- **ଆବେଦନ ଶୁଳ୍କ:** **₹0 (ୱାକ୍-ଇନ୍ ସାକ୍ଷାତକାର)**
- **ସାକ୍ଷାତକାର ତାରିଖ:** **୨୩ ନଭେମ୍ବର ୨୦୨୬** (`ସକାଳ ୦୯:୦୦` ରିପୋର୍ଟିଂ; `ସକାଳ ୧୧:୦୦` ରୁ ସାକ୍ଷାତକାର)

### ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଲିଙ୍କ୍ ଓ ଅଫିସିଆଲ୍ PDF
- **ଅଫିସିଆଲ୍ ବିଜ୍ଞପ୍ତି ଓ ବାୟୋଡାଟା ଫର୍ମ PDF ଡାଉନଲୋଡ୍:** [JNV ସୁନ୍ଦରଗଡ଼ ବିଜ୍ଞପ୍ତି ଓ ବାୟୋଡାଟା ଫର୍ମ PDF](https://csodisha.com/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf)
- **JNV ସୁନ୍ଦରଗଡ଼ ଅଫିସିଆଲ୍ ୱେବସାଇଟ୍:** [https://navodaya.gov.in/nvs/nvs-school/Sundargarh/en/about_us/About-JNV/](https://navodaya.gov.in/nvs/nvs-school/Sundargarh/en/about_us/About-JNV/)
- **ସୁନ୍ଦରଗଡ଼ ଜିଲ୍ଲା ପୋର୍ଟାଲ୍:** [https://sundargarh.odisha.gov.in](https://sundargarh.odisha.gov.in)

## ୫ଟି ପଦବୀର ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ଓ ଶିକ୍ଷାଗତ ଯୋଗ୍ୟତା

| କ୍ରମିକ ନଂ. | ପଦବୀ / ବିଷୟ | ପଦବୀ ସଂଖ୍ୟା | ଆବଶ୍ୟକ ଶିକ୍ଷାଗତ ଯୋଗ୍ୟତା (NVS ନିୟମ ଅନୁଯାୟୀ) |
| --- | --- | --- | --- |
| **୦୧** | **TGT (ଇଂରାଜୀ / English)** | **୦୧** | ୩ ବର୍ଷିଆ ସ୍ନାତକ (୫୦%+) ରେ ଇଂରାଜୀ ବିଷୟ ସହ **B.Ed.** + CTET / OSSTET |
| **୦୨** | **କଳା ଶିକ୍ଷକ (Art Teacher)** | **୦୧** | ଚିତ୍ରକଳା / ସ୍ଥାପତ୍ୟ / ଫାଇନ୍ ଆର୍ଟସ୍‌ରେ ୫ ବର୍ଷିଆ କିମ୍ବା ୪ ବର୍ଷିଆ ଡିପ୍ଲୋମା / B.F.A. / M.F.A. |
| **୦୩** | **TGT (ଓଡ଼ିଆ / Odia)** | **୦୧** | ୩ ବର୍ଷିଆ ସ୍ନାତକ (୫୦%+) ରେ ଓଡ଼ିଆ ବିଷୟ ସହ **B.Ed.** + CTET / OSSTET |
| **୦୪** | **PGT (ରସାୟନ ବିଜ୍ଞାନ / Chemistry)** | **୦୧** | ସ୍ନାତକୋତ୍ତର (୫୦%+) ରସାୟନ ବିଜ୍ଞାନ / ବାୟୋ-କେମିଷ୍ଟ୍ରି + **B.Ed.** |
| **୦୫** | **PGT (ଭୂଗୋଳ / Geography)** | **୦୧** | ସ୍ନାତକୋତ୍ତର (୫୦%+) ଭୂଗୋଳ + **B.Ed.** |

## ୱାକ୍-ଇନ୍ ସାକ୍ଷାତକାର ସମୟସୂଚୀ ଓ କାଗଜପତ୍ର ତାଲିକା

- **ରିପୋର୍ଟିଂ ସମୟ:** **୨୩.୧୧.୨୦୨୬ (ସକାଳ ୦୯:୦୦ ଟା)**
- **ସାକ୍ଷାତକାର ଆରମ୍ଭ:** **ସକାଳ ୧୧:୦୦ ଟାରୁ**
- **ସାକ୍ଷାତକାର ସ୍ଥାନ:** **ପିଏମ୍ ଶ୍ରୀ JNV ସୁନ୍ଦରଗଡ଼ କ୍ୟାମ୍ପସ୍, ଜିଙ୍କ୍ ନଗର, ସୁନ୍ଦରଗଡ଼ – ୭୭୦୦୭୨**
- **ଆବଶ୍ୟକ କାଗଜପତ୍ର:** ପୂରଣ କରାଯାଇଥିବା **ବାୟୋଡାଟା ଫର୍ମ** (ଅଫିସିଆଲ୍ PDF ରେ ସଂଲଗ୍ନ), ପାସପୋର୍ଟ ଫଟୋ, ପରିଚୟ ପତ୍ର, ସମସ୍ତ **ମୂଳ ଶିକ୍ଷାଗତ ଓ ଅଭିଜ୍ଞତା ପ୍ରମାଣପତ୍ର / ମାର୍କସିଟ୍** ଏବଂ **ଗୋଟିଏ ସେଟ୍ ସ୍ୱ-ପ୍ରମାଣିତ ଜେରକ୍ସ କପି**।
- **ଟିପ୍ପଣୀ:** ସାକ୍ଷାତକାରରେ ଯୋଗଦେବା ପାଇଁ କୌଣସି **TA/DA** ପ୍ରଦାନ କରାଯିବ ନାହିଁ।',
  '[{"post_name":"01. TGT (English)","vacancies":"1","qualification":"Bachelor''s Degree (50%) with English in all 3 years + B.Ed. + CTET/OSSTET","pay_level":"As per NVS Contractual Norms"},{"post_name":"02. Art Teacher","vacancies":"1","qualification":"Recognized 4/5-Yr Fine Arts Diploma / B.F.A. / M.F.A. / Equivalent","pay_level":"As per NVS Contractual Norms"},{"post_name":"03. TGT (Odia)","vacancies":"1","qualification":"Bachelor''s Degree (50%) with Odia in all 3 years + B.Ed. + CTET/OSSTET","pay_level":"As per NVS Contractual Norms"},{"post_name":"04. PGT (Chemistry)","vacancies":"1","qualification":"Master''s Degree (50%) in Chemistry / Bio-Chemistry + B.Ed.","pay_level":"As per NVS Contractual Norms"},{"post_name":"05. PGT (Geography)","vacancies":"1","qualification":"Master''s Degree (50%) in Geography + B.Ed.","pay_level":"As per NVS Contractual Norms"}]',
  '[{"event":"Official Notice Issued (Ref: L.No/JNVSNG/2026-27/2197)","date":"16 Nov 2026","note":"Published by Principal, PM SHRI JNV Sundargarh (School Code 19073)"},{"event":"Walk-In Reporting & Document Verification","date":"23 Nov 2026","note":"09:00 AM at PM SHRI JNV Sundargarh Campus, Zinc Nagar, Sundargarh – 770072"},{"event":"Walk-In Interview","date":"23 Nov 2026","note":"11:00 AM onwards (Bring filled Biodata Form, original certificates & self-attested copies; No TA/DA)"},{"event":"Upper Age Limit Cutoff Date","date":"01 Dec 2026","note":"Max 50 Years as on 01.12.2026 per Biodata Form"}]',
  '[{"category":"All Categories (UR / SEBC / SC / ST / PwBD)","amount":"₹0 (Walk-In Interview)","payment_mode":"No Application Fee — Report directly with filled Biodata Form & documents"}]',
  '[{"step":"Step 1","stage_name":"Download Notice & Fill Biodata Form","marks_duration":"Before 23 Nov 2026","details":"Download the official PDF containing the notice and Biodata Form from csodisha.com and fill all academic/experience details."},{"step":"Step 2","stage_name":"Reporting & Original Document Verification","marks_duration":"23 Nov 2026 (09:00 AM)","details":"Report at PM SHRI School JNV Sundargarh, Zinc Nagar, Sundargarh – 770072 with original certificates and 1 set of self-attested copies."},{"step":"Step 3","stage_name":"Walk-In Personal Interview","marks_duration":"23 Nov 2026 (11:00 AM onwards)","details":"Selection Committee interview based on NVS norms, subject knowledge, and teaching experience. No TA/DA admissible."}]',
  '[]',
  '[{"date":"2026-11-16","stage":"notification","headline":"Official Notice Ref: L.No/JNVSNG/2026-27/2197 issued for 05 Contractual Teacher Posts at PM SHRI JNV Sundargarh (Session 2026–27)","pdf_url":"https://csodisha.com/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf","is_corrigendum":false}]',
  '[]',
  'https://navodaya.gov.in/nvs/nvs-school/Sundargarh/en/about_us/About-JNV/',
  'https://navodaya.gov.in/nvs/nvs-school/Sundargarh/en/about_us/About-JNV/',
  'https://csodisha.com/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf',
  '',
  '[]',
  '[{"title":"Sundargarh District Official Portal","url":"https://sundargarh.odisha.gov.in"}]',
  'notification',
  '',
  '',
  '',
  1,
  1,
  datetime('now'),
  datetime('now'),
  'central',
  '',
  '2026-11-23',
  'https://csodisha.com/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf',
  'https://navodaya.gov.in/nvs/nvs-school/Sundargarh/en/about_us/About-JNV/',
  '',
  '',
  '',
  '',
  ''
)
ON CONFLICT(slug) DO UPDATE SET
  category_l1_id = excluded.category_l1_id,
  category_l2_id = excluded.category_l2_id,
  category_l3_id = excluded.category_l3_id,
  sector_badge = excluded.sector_badge,
  title_en = excluded.title_en,
  title_or = excluded.title_or,
  summary_en = excluded.summary_en,
  summary_or = excluded.summary_or,
  organisation_en = excluded.organisation_en,
  organisation_or = excluded.organisation_or,
  advt_number = excluded.advt_number,
  total_vacancies = excluded.total_vacancies,
  qualification_level = excluded.qualification_level,
  qualification_summary = excluded.qualification_summary,
  min_age = excluded.min_age,
  max_age = excluded.max_age,
  age_cutoff_date = excluded.age_cutoff_date,
  age_limit_summary = excluded.age_limit_summary,
  odisha_domicile_required = excluded.odisha_domicile_required,
  salary_pay_scale = excluded.salary_pay_scale,
  selection_mode = excluded.selection_mode,
  location_district = excluded.location_district,
  application_start_date = excluded.application_start_date,
  last_date = excluded.last_date,
  exam_date = excluded.exam_date,
  cover_image_url = excluded.cover_image_url,
  cover_image_caption = excluded.cover_image_caption,
  article_body_en = excluded.article_body_en,
  article_body_or = excluded.article_body_or,
  vacancy_breakdown_json = excluded.vacancy_breakdown_json,
  important_dates_json = excluded.important_dates_json,
  fee_structure_json = excluded.fee_structure_json,
  selection_steps_json = excluded.selection_steps_json,
  cutoff_reference_json = excluded.cutoff_reference_json,
  lifecycle_updates_json = excluded.lifecycle_updates_json,
  linked_study_ids_json = excluded.linked_study_ids_json,
  official_apply_url = excluded.official_apply_url,
  official_website_url = excluded.official_website_url,
  notification_pdf_url = excluded.notification_pdf_url,
  syllabus_pdf_url = excluded.syllabus_pdf_url,
  pdf_index_bookmarks_json = excluded.pdf_index_bookmarks_json,
  extra_attachments_json = excluded.extra_attachments_json,
  lifecycle_stage = excluded.lifecycle_stage,
  corrigendum_note_en = excluded.corrigendum_note_en,
  corrigendum_note_or = excluded.corrigendum_note_or,
  scheduled_publish_at = excluded.scheduled_publish_at,
  is_featured = excluded.is_featured,
  is_published = excluded.is_published,
  published_at = CASE WHEN job_articles.published_at = '' THEN excluded.published_at ELSE job_articles.published_at END,
  updated_at = datetime('now'),
  region_scope = excluded.region_scope,
  publish_at = excluded.publish_at,
  expires_at = excluded.expires_at,
  notification_url = excluded.notification_url,
  apply_url = excluded.apply_url,
  admit_card_url = excluded.admit_card_url,
  answer_key_url = excluded.answer_key_url,
  result_url = excluded.result_url,
  corrigendum_note = excluded.corrigendum_note,
  quiz_json = excluded.quiz_json;

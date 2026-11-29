-- v476 Schemes & Benefits Hub, Interactive Finders & Admin Studio Sync (additive, non-destructive)
-- Preserves 100% of existing Bucket A scheme_articles rows without deleting or overwriting owner content.

-- 1. Additive columns on scheme_articles
ALTER TABLE scheme_articles ADD COLUMN scheme_domain TEXT NOT NULL DEFAULT 'women-welfare';
ALTER TABLE scheme_articles ADD COLUMN govt_level TEXT NOT NULL DEFAULT 'state';
ALTER TABLE scheme_articles ADD COLUMN beneficiary_group TEXT NOT NULL DEFAULT 'all-citizens';
ALTER TABLE scheme_articles ADD COLUMN benefit_summary_en TEXT NOT NULL DEFAULT '';
ALTER TABLE scheme_articles ADD COLUMN benefit_summary_or TEXT NOT NULL DEFAULT '';
ALTER TABLE scheme_articles ADD COLUMN income_ceiling_en TEXT NOT NULL DEFAULT '';
ALTER TABLE scheme_articles ADD COLUMN income_ceiling_or TEXT NOT NULL DEFAULT '';
ALTER TABLE scheme_articles ADD COLUMN application_window_en TEXT NOT NULL DEFAULT '';
ALTER TABLE scheme_articles ADD COLUMN application_window_or TEXT NOT NULL DEFAULT '';
ALTER TABLE scheme_articles ADD COLUMN docs_checklist_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE scheme_articles ADD COLUMN faqs_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE scheme_articles ADD COLUMN corrigendum_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE scheme_articles ADD COLUMN deleted_at TEXT DEFAULT NULL;

-- 2. Non-destructive backfill of additive metadata columns for existing Bucket A scheme guides
UPDATE scheme_articles
SET
  scheme_domain = CASE
    WHEN slug LIKE 'scholarship-%' THEN 'education-scholarships'
    WHEN slug LIKE '%kisan%' OR slug LIKE '%farmer%' OR slug LIKE '%krushi%' THEN 'agriculture-livelihoods'
    WHEN slug LIKE '%arogya%' OR slug LIKE '%health%' OR slug LIKE '%ayushman%' OR slug LIKE '%awas%' THEN 'health-housing-protection'
    WHEN slug LIKE '%startup%' OR slug LIKE '%msme%' OR slug LIKE '%skill%' OR slug LIKE '%vishwakarma%' THEN 'skill-startup-msme'
    WHEN slug LIKE '%edistrict%' OR slug LIKE '%citizen%' OR slug LIKE '%ration%' THEN 'citizen-services'
    WHEN slug LIKE '%nsp%' OR LOWER(COALESCE(gov_badge, '')) LIKE '%central%' THEN 'central-govt'
    ELSE 'women-welfare'
  END,
  govt_level = CASE
    WHEN slug LIKE '%nsp%' OR LOWER(COALESCE(gov_badge, '')) LIKE '%central%' THEN 'central'
    WHEN slug LIKE '%ayushman%' OR slug LIKE '%gjay%' THEN 'joint'
    ELSE 'state'
  END,
  beneficiary_group = CASE
    WHEN slug LIKE 'scholarship-%' THEN 'students'
    WHEN slug LIKE '%subhadra%' OR slug LIKE '%mamata%' OR slug LIKE '%women%' THEN 'women'
    WHEN slug LIKE '%kisan%' OR slug LIKE '%farmer%' THEN 'farmers'
    WHEN slug LIKE '%pension%' OR slug LIKE '%mbpy%' OR slug LIKE '%senior%' THEN 'senior-pwbd'
    WHEN slug LIKE '%startup%' OR slug LIKE '%msme%' THEN 'entrepreneurs'
    ELSE 'all-citizens'
  END,
  benefit_summary_en = COALESCE(NULLIF(benefit_summary_en, ''), NULLIF(benefit_amount_summary, ''), 'Verified Govt. Welfare Benefit'),
  income_ceiling_en = CASE
    WHEN NULLIF(income_ceiling_en, '') IS NOT NULL THEN income_ceiling_en
    WHEN max_annual_income IS NOT NULL AND max_annual_income > 0 THEN 'Up to ₹' || printf('%.2f', CAST(max_annual_income AS REAL) / 100000.0) || ' Lakh / year'
    ELSE 'As per official scheme eligibility norms'
  END,
  application_window_en = CASE
    WHEN NULLIF(application_window_en, '') IS NOT NULL THEN application_window_en
    WHEN NULLIF(last_date, '') IS NOT NULL THEN 'Apply by ' || last_date || ' (' || COALESCE(NULLIF(application_mode, ''), 'Online Portal') || ')'
    WHEN COALESCE(is_ongoing, 0) = 1 THEN 'Open Year-Round (' || COALESCE(NULLIF(application_mode, ''), 'Online / CSC') || ')'
    ELSE COALESCE(NULLIF(application_mode, ''), 'Online Portal / Mo Seba Kendra')
  END,
  docs_checklist_json = CASE
    WHEN docs_checklist_json IS NOT NULL AND docs_checklist_json NOT IN ('', '[]') THEN docs_checklist_json
    WHEN required_documents_json IS NOT NULL AND required_documents_json NOT IN ('', '[]') THEN required_documents_json
    ELSE '["Aadhaar Card (e-KYC enabled)","Odisha Resident / Domicile Certificate","Annual Family Income Certificate","Aadhaar-Seeded DBT Bank Passbook","Ration Card (NFSA / SFSS) or Category Certificate"]'
  END,
  faqs_json = CASE
    WHEN faqs_json IS NOT NULL AND faqs_json NOT IN ('', '[]') THEN faqs_json
    WHEN faq_items_json IS NOT NULL AND faq_items_json NOT IN ('', '[]') THEN faq_items_json
    ELSE '[]'
  END;

CREATE INDEX IF NOT EXISTS idx_scheme_articles_v476_domain ON scheme_articles (scheme_domain, govt_level, is_published, deleted_at);
CREATE INDEX IF NOT EXISTS idx_scheme_articles_v476_beneficiary ON scheme_articles (beneficiary_group, is_published, deleted_at);

-- 3. Additive Finder Rules & AY 2026-27 Scholarship Deadlines table (powers /schemes/eligibility-checker/ & /schemes/scholarship-finder/ & Admin Tab 2)
CREATE TABLE IF NOT EXISTS scheme_finder_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  finder_type TEXT NOT NULL DEFAULT 'eligibility',
  rule_code TEXT NOT NULL UNIQUE,
  scheme_slug TEXT DEFAULT '',
  domain_key TEXT NOT NULL DEFAULT 'women-welfare',
  govt_level TEXT NOT NULL DEFAULT 'state',
  beneficiary_group TEXT NOT NULL DEFAULT 'all-citizens',
  social_categories TEXT NOT NULL DEFAULT 'all',
  course_levels TEXT NOT NULL DEFAULT 'all',
  max_income_inr INTEGER DEFAULT NULL,
  min_age INTEGER DEFAULT NULL,
  max_age INTEGER DEFAULT NULL,
  title_en TEXT NOT NULL,
  title_or TEXT DEFAULT '',
  benefit_en TEXT DEFAULT '',
  benefit_or TEXT DEFAULT '',
  eligibility_en TEXT DEFAULT '',
  eligibility_or TEXT DEFAULT '',
  deadline_iso TEXT DEFAULT '',
  window_label_en TEXT DEFAULT '',
  window_label_or TEXT DEFAULT '',
  official_url TEXT DEFAULT '',
  stackable_note TEXT DEFAULT '',
  academic_year TEXT DEFAULT 'AY 2026-27',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  deleted_at TEXT DEFAULT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sfr_type_status ON scheme_finder_rules (finder_type, status, deleted_at, sort_order);

-- 4. Idempotent seed of verified Odisha Welfare & AY 2026-27 Scholarship Finder Rules
INSERT OR IGNORE INTO scheme_finder_rules (
  finder_type, rule_code, scheme_slug, domain_key, govt_level, beneficiary_group, social_categories, course_levels,
  max_income_inr, min_age, max_age, title_en, title_or, benefit_en, benefit_or, eligibility_en, eligibility_or,
  deadline_iso, window_label_en, window_label_or, official_url, stackable_note, academic_year, sort_order
) VALUES
-- Eligibility Checker rules
('eligibility', 'elig-subhadra-odisha', 'subhadra-yojana-odisha-women-dbt', 'women-welfare', 'state', 'women', 'all,general,sebc,sc,st,ews_nfsa', 'all',
 250000, 21, 60,
 'SUBHADRA Yojana (Odisha Women DBT)', 'ସୁଭଦ୍ରା ଯୋଜନା (ଓଡ଼ିଶା ମହିଳା DBT)',
 '₹10,000 / year in 2 instalments (₹50,000 over 5 years)', 'ବାର୍ଷିକ ₹୧୦,୦୦୦ (୫ ବର୍ଷରେ ₹୫୦,୦୦୦ DBT)',
 'Odisha resident women aged 21–60 years from NFSA/SFSS or families with annual income below ₹2.50 Lakh; non-income-tax-payer.',
 '୨୧–୬୦ ବର୍ଷର ଓଡ଼ିଶା ବାସିନ୍ଦା ମହିଳା, ବାର୍ଷିକ ପାରିବାରିକ ଆୟ ₹୨.୫୦ ଲକ୍ଷରୁ କମ୍ ଏବଂ ଆୟକର ଦାତା ନୁହଁନ୍ତି।',
 '', 'Open Year-Round (Subhadra Portal / Mo Seba Kendra)', 'ବର୍ଷସାରା ଖୋଲା (ସୁଭଦ୍ରା ପୋର୍ଟାଲ୍ / ମୋ ସେବା କେନ୍ଦ୍ର)',
 'https://subhadra.odisha.gov.in/', 'NPCI Aadhaar-seeded bank account mandatory', '2026-27', 1),

('eligibility', 'elig-cm-kisan-odisha', 'cm-kisan-odisha-farmer-assistance', 'agriculture-livelihoods', 'state', 'farmers', 'all,general,sebc,sc,st,ews_nfsa', 'all',
 NULL, 18, NULL,
 'CM-KISAN Odisha (Farmers & Landless Agri Households)', 'ସିଏମ୍-କିଷାନ୍ ଓଡ଼ିଶା (କୃଷକ ଓ ଭୂମିହୀନ କୃଷି ପରିବାର)',
 '₹4,000 / year (Small & Marginal Farmers) · ₹12,500 (Landless Agri Households)', '₹୪,୦୦୦/ବର୍ଷ (କ୍ଷୁଦ୍ର ଚାଷୀ) · ₹୧୨,୫୦୦ (ଭୂମିହୀନ କୃଷି ପରିବାର)',
 'Small/marginal farmers and landless agricultural households in Odisha; includes Krushi Vidya Nidhi scholarship pathway for wards.',
 'ଓଡ଼ିଶାର କ୍ଷୁଦ୍ର ଓ ନାମମାତ୍ର ଚାଷୀ ଏବଂ ଭୂମିହୀନ କୃଷି ପରିବାର; ପିଲାମାନଙ୍କ ପାଇଁ କୃଷି ବିଦ୍ୟାନିଧି ବୃତ୍ତି ସୁବିଧା।',
 '', 'Kharif & Rabi Cycles (CM-KISAN Portal)', 'ଖରିଫ୍ ଓ ରବି ଚକ୍ର (CM-KISAN ପୋର୍ଟାଲ୍)',
 'https://cmkisan.odisha.gov.in/', 'Can be paired with PM-KISAN Central assistance', '2026-27', 2),

('eligibility', 'elig-gjay-ayushman', 'gopabandhu-jana-arogya-yojana-odisha-health', 'health-housing-protection', 'joint', 'all-citizens', 'all,ews_nfsa,sc,st,sebc,general', 'all',
 NULL, NULL, NULL,
 'Gopabandhu Jana Arogya Yojana (GJAY) + Ayushman Bharat', 'ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ ଯୋଜନା (GJAY) + ଆୟୁଷ୍ମାନ ଭାରତ',
 'Up to ₹5 Lakh / family / year cashless cover (₹10 Lakh for women members)', 'ପରିବାର ପ୍ରତି ₹୫ ଲକ୍ଷ (ମହିଳାଙ୍କ ପାଇଁ ₹୧୦ ଲକ୍ଷ) କ୍ୟାସଲେସ୍ ଚିକିତ୍ସା',
 'NFSA / SFSS ration card holders and eligible Odisha families across empaneled hospitals in Odisha and India.',
 'NFSA / SFSS ରାସନ କାର୍ଡଧାରୀ ଏବଂ ଯୋଗ୍ୟ ଓଡ଼ିଶା ପରିବାର ପାଇଁ ରାଜ୍ୟ ଓ ଦେଶର ତାଲିକାଭୁକ୍ତ ହସ୍ପିଟାଲରେ ଚିକିତ୍ସା।',
 '', 'Active — Verify Card at Empaneled Hospital / CSC', 'ସକ୍ରିୟ — ତାଲିକାଭୁକ୍ତ ହସ୍ପିଟାଲ୍ / CSC ରେ କାର୍ଡ ଯାଞ୍ଚ',
 'https://health.odisha.gov.in/', 'Converged with Ayushman Bharat PM-JAY & Vaya Vandana (70+)', '2026-27', 3),

('eligibility', 'elig-mbpy-pension', 'madhu-babu-pension-yojana-ssepd-odisha', 'women-welfare', 'state', 'senior-pwbd', 'all,general,sebc,sc,st,ews_nfsa', 'all',
 24000, 60, NULL,
 'Madhu Babu Pension Yojana (MBPY — SSEPD Odisha)', 'ମଧୁବାବୁ ପେନସନ୍ ଯୋଜନା (MBPY — SSEPD ଓଡ଼ିଶା)',
 '₹1,000 – ₹3,500 / month social security pension (enhanced for 80+ & >=80% PwBD)', 'ମାସିକ ₹୧,୦୦୦ – ₹୩,୫୦୦ ସାମାଜିକ ସୁରକ୍ଷା ପେନସନ୍',
 'Senior citizens (60+), widows, destitute women, and PwBD citizens of Odisha meeting SSEPD income criteria.',
 'ଓଡ଼ିଶାର ବରିଷ୍ଠ ନାଗରିକ (୬୦+), ବିଧବା, ନିରାଶ୍ରୟ ମହିଳା ଏବଂ ଦିବ୍ୟାଙ୍ଗ ନାଗରିକ।',
 '', 'Continuous Enrolment (SSEPD Portal / Block Office)', 'ନିରନ୍ତର ନାମଲେଖା (SSEPD ପୋର୍ଟାଲ୍ / ବ୍ଲକ୍ ଅଫିସ୍)',
 'https://ssepd.odisha.gov.in/', 'Enhanced ₹3,500/month slab for 80+ & >=80% PwBD', '2026-27', 4),

('eligibility', 'elig-pm-surya-ghar', '', 'health-housing-protection', 'central', 'all-citizens', 'all,general,sebc,sc,st,ews_nfsa', 'all',
 NULL, 18, NULL,
 'PM Surya Ghar: Muft Bijli Yojana (Rooftop Solar Subsidy)', 'ପିଏମ୍ ସୂର୍ଯ୍ୟ ଘର: ମୁକ୍ତ ବିଜୁଳି ଯୋଜନା (ସୋଲାର ସବସିଡି)',
 'Up to ₹78,000 direct subsidy for 3 kW rooftop solar + 300 free units/month potential', '୩ kW ରୁଫଟପ୍ ସୋଲାର ପାଇଁ ₹୭୮,୦୦୦ ପର୍ଯ୍ୟନ୍ତ ସିଧାସଳଖ ସବସିଡି',
 'Residential electricity consumers in Odisha with own roof space and valid DISCOM (TPCODL/TPNODL/TPWODL/TPSODL) connection.',
 'ଓଡ଼ିଶାର ଘରୋଇ ବିଦ୍ୟୁତ୍ ଉପଭୋକ୍ତା (TPCODL/TPNODL/TPWODL/TPSODL) ନିଜ ଛାତ ସ୍ଥାନ ସହ।',
 '', 'Open Online (pmsuryaghar.gov.in)', 'ଅନଲାଇନ୍ ଖୋଲା (pmsuryaghar.gov.in)',
 'https://pmsuryaghar.gov.in/', 'Subsidy credited within 30 days of commissioning', '2026-27', 5),

('eligibility', 'elig-startup-odisha-msme', '', 'skill-startup-msme', 'state', 'entrepreneurs', 'all,general,sebc,sc,st', 'all',
 NULL, 18, NULL,
 'Startup Odisha + Mukhyamantri Krushi Udyog Yojana (MKUY) & PMEGP', 'ଷ୍ଟାର୍ଟଅପ୍ ଓଡ଼ିଶା + MKUY ଓ PMEGP ଉଦ୍ୟୋଗ ସହାୟତା',
 'Monthly sustenance allowance, up to ₹15 Lakh product grant (Startup Odisha) & up to 40–50% capital subsidy (MKUY)',
 'ମାସିକ ସହାୟତା, ₹୧୫ ଲକ୍ଷ ପ୍ରଡକ୍ଟ ଅନୁଦାନ (ଷ୍ଟାର୍ଟଅପ୍ ଓଡ଼ିଶା) ଓ ୪୦–୫୦% ପୁଞ୍ଜି ସବସିଡି (MKUY)',
 'Odisha-based innovative startups, women/SC/ST entrepreneurs, and agri-business/MSME founders.',
 'ଓଡ଼ିଶା ଭିତ୍ତିକ ନୂତନ ଷ୍ଟାର୍ଟଅପ୍, ମହିଳା/SC/ST ଉଦ୍ୟୋଗୀ ଏବଂ କୃଷି-ବ୍ୟବସାୟ/MSME ପ୍ରତିଷ୍ଠାତା।',
 '', 'Rolling Applications (Startup Odisha / GO-SWIFT)', 'ନିରନ୍ତର ଆବେଦନ (Startup Odisha / GO-SWIFT)',
 'https://startupodisha.gov.in/', 'Register Udyam + DPR before applying for capital subsidy', '2026-27', 6),

('eligibility', 'elig-edistrict-odisha', '', 'citizen-services', 'state', 'all-citizens', 'all,general,sebc,sc,st,ews_nfsa', 'all',
 NULL, NULL, NULL,
 'e-District Odisha & Mo Seba Kendra (Certificates & Verification)', 'ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ଓଡ଼ିଶା ଓ ମୋ ସେବା କେନ୍ଦ୍ର (ପ୍ରମାଣପତ୍ର ସେବା)',
 'Online Resident, Income, Caste, Legal Heir, SEBC & Solvency Certificates with QR verification',
 'ଅନଲାଇନ୍ ବାସିନ୍ଦା, ଆୟ, ଜାତି, ଉତ୍ତରାଧିକାରୀ ଓ SEBC ପ୍ରମାଣପତ୍ର (QR ଯାଞ୍ଚ ସହ)',
 'All Odisha residents needing mandatory certificates for jobs, scholarships, or welfare DBT schemes.',
 'ଚାକିରି, ବୃତ୍ତି କିମ୍ବା କଲ୍ୟାଣ ଯୋଜନା ପାଇଁ ପ୍ରମାଣପତ୍ର ଆବଶ୍ୟକ କରୁଥିବା ସମସ୍ତ ଓଡ଼ିଶା ବାସିନ୍ଦା।',
 '', '24x7 Online (edistrict.odisha.gov.in)', '୨୪x୭ ଅନଲାଇନ୍ (edistrict.odisha.gov.in)',
 'https://edistrict.odisha.gov.in/', 'Mandatory prerequisite for OSSP, OPSC/OSSC & Subhadra', '2026-27', 7),

-- AY 2026-27 Scholarship Finder rules
('scholarship', 'sch-ossp-post-matric-2026', 'scholarship-odisha-post-matric', 'education-scholarships', 'state', 'students', 'st,sc,obc-sebc,ebc', 'plus-2,ug,technical,pg',
 250000, NULL, NULL,
 'Odisha Post-Matric Scholarship (SC / ST / OBC / SEBC / EBC)', 'ଓଡ଼ିଶା ପୋଷ୍ଟ-ମାଟ୍ରିକ୍ ଛାତ୍ରବୃତ୍ତି (SC / ST / OBC / SEBC / EBC)',
 '₹10,000 – ₹40,000+ / year (Tuition + Maintenance + Hostel Allowance)', 'ବାର୍ଷିକ ₹୧୦,୦୦୦ – ₹୪୦,୦୦୦+ (ଟ୍ୟୁସନ୍ + ହଷ୍ଟେଲ୍ ଭତ୍ତା)',
 'Odisha domicile students in +2, UG, PG, ITI, Diploma, B.Tech, Medical; family income <= ₹2.50 Lakh (SC/ST/OBC/SEBC).',
 '+୨, UG, PG, ITI, ଡିପ୍ଲୋମା, B.Tech, ମେଡିକାଲ୍ ଛାତ୍ରଛାତ୍ରୀ; ପାରିବାରିକ ଆୟ ₹୨.୫୦ ଲକ୍ଷ ମଧ୍ୟରେ।',
 '2026-12-31', 'AY 2026–27 Window Open — Target Closure: 31 Dec 2026', 'AY 2026–27 ଖୋଲା — ସମ୍ଭାବ୍ୟ ଶେଷ ତାରିଖ: ୩୧ ଡିସେମ୍ବର ୨୦୨୬',
 'https://scholarship.odisha.gov.in/', 'OSSP Fresh & Renewal · Aadhaar-seeded NPCI bank account mandatory', 'AY 2026-27', 11),

('scholarship', 'sch-ossp-pre-matric-2026', 'scholarship-odisha-pre-matric', 'education-scholarships', 'state', 'students', 'st,sc,obc-sebc', 'class-9-10',
 250000, NULL, NULL,
 'Odisha Pre-Matric Scholarship (Class 9–10 SC / ST / OBC)', 'ଓଡ଼ିଶା ପ୍ରି-ମାଟ୍ରିକ୍ ଛାତ୍ରବୃତ୍ତି (ନବମ–ଦଶମ ଶ୍ରେଣୀ)',
 '₹3,500 – ₹7,000 / year (Day Scholar & Hosteller)', 'ବାର୍ଷିକ ₹୩,୫୦୦ – ₹୭,୦୦୦ (ଡେ-ସ୍କଲାର୍ ଓ ହଷ୍ଟେଲର୍)',
 'Class 9 & 10 students from SC, ST, OBC/SEBC categories in Govt/Aided Odisha schools; income <= ₹2.50 Lakh.',
 'ଓଡ଼ିଶାର ସରକାରୀ/ଅନୁଦାନପ୍ରାପ୍ତ ବିଦ୍ୟାଳୟର ନବମ–ଦଶମ SC/ST/OBC ଛାତ୍ରଛାତ୍ରୀ; ଆୟ ₹୨.୫୦ ଲକ୍ଷ ମଧ୍ୟରେ।',
 '2026-11-30', 'AY 2026–27 School Verification Window — Target: 30 Nov 2026', 'AY 2026–27 ବିଦ୍ୟାଳୟ ଯାଞ୍ଚ — ଶେଷ ତାରିଖ: ୩୦ ନଭେମ୍ବର ୨୦୨୬',
 'https://scholarship.odisha.gov.in/', 'Institute/Headmaster verification on OSSP required', 'AY 2026-27', 12),

('scholarship', 'sch-e-medhabruti-2026', 'scholarship-odisha-e-medhabruti', 'education-scholarships', 'state', 'students', 'all,general,obc-sebc,sc,st,ebc', 'ug,technical,pg',
 800000, NULL, NULL,
 'e-Medhabruti Merit Scholarship (UG / PG / Technical & Professional)', 'ଇ-ମେଧାବୃତ୍ତି ମେରିଟ୍ ଛାତ୍ରବୃତ୍ତି (UG / PG / ବୈଷୟିକ)',
 '₹5,000 / yr (UG) · ₹10,000 / yr (PG & Technical/Professional)', '₹୫,୦୦୦/ବର୍ଷ (UG) · ₹୧୦,୦୦୦/ବର୍ଷ (PG ଓ ବୈଷୟିକ)',
 'All categories (UR/SEBC/SC/ST) Odisha domicile students with >=60% marks in qualifying exam; family income <= ₹8.00 Lakh.',
 'ସମସ୍ତ ବର୍ଗର ଓଡ଼ିଶା ଛାତ୍ରଛାତ୍ରୀ (>=୬୦% ନମ୍ବର); ବାର୍ଷିକ ପାରିବାରିକ ଆୟ ₹୮.୦୦ ଲକ୍ଷ ମଧ୍ୟରେ।',
 '2026-12-15', 'AY 2026–27 Merit Window — Target Closure: 15 Dec 2026', 'AY 2026–27 ମେରିଟ୍ ଆବେଦନ — ଶେଷ ତାରିଖ: ୧୫ ଡିସେମ୍ବର ୨୦୨୬',
 'https://scholarship.odisha.gov.in/', 'Cannot stack simultaneously with Post-Matric Scholarship', 'AY 2026-27', 13),

('scholarship', 'sch-gssy-2026', 'scholarship-gopabandhu-sikhya-sahayata', 'education-scholarships', 'state', 'students', 'all,general,obc-sebc,sc,st,ebc', 'ug,technical,pg',
 250000, NULL, NULL,
 'Gopabandhu Sikhya Sahayata Yojana (GSSY — ₹20,000/yr)', 'ଗୋପବନ୍ଧୁ ଶିକ୍ଷା ସହାୟତା ଯୋଜନା (GSSY — ₹୨୦,୦୦୦/ବର୍ଷ)',
 '₹20,000 / year Direct Benefit Transfer (DBT)', 'ବାର୍ଷିକ ₹୨୦,୦୦୦ ସିଧାସଳଖ ବ୍ୟାଙ୍କ ଟ୍ରାନ୍ସଫର୍ (DBT)',
 'UG/PG students from vulnerable households (single mother, orphan, HIV-affected, manual scavenger, PVTG); income <= ₹2.50 Lakh.',
 'ଏକକ ମାତା, ଅନାଥ, PVTG ଓ ଅସୁରକ୍ଷିତ ପରିବାରର UG/PG ଛାତ୍ରଛାତ୍ରୀ; ଆୟ ₹୨.୫୦ ଲକ୍ଷ ମଧ୍ୟରେ।',
 '2026-12-20', 'AY 2026–27 Window — Target Closure: 20 Dec 2026', 'AY 2026–27 ଆବେଦନ — ଶେଷ ତାରିଖ: ୨୦ ଡିସେମ୍ବର ୨୦୨୬',
 'https://scholarship.odisha.gov.in/', 'Priority aid for single-mother & vulnerable families', 'AY 2026-27', 14),

('scholarship', 'sch-kalia-krushi-vidya-2026', 'scholarship-kalia-chhatra-brutti', 'education-scholarships', 'state', 'students', 'all,general,obc-sebc,sc,st,ebc', 'technical,ug,pg',
 NULL, NULL, NULL,
 'Krushi Vidya Nidhi / KALIA Chhatra Brutti (Farmers’ Children)', 'କୃଷି ବିଦ୍ୟାନିଧି / କାଳିଆ ଛାତ୍ରବୃତ୍ତି (ଚାଷୀ ପରିବାରର ପିଲା)',
 '100% Tuition Fee + Hostel & Mess Allowance in Govt Professional Courses', 'ସରକାରୀ ବୈଷୟିକ/ବୃତ୍ତିଗତ ପାଠ୍ୟକ୍ରମରେ ୧୦୦% ଟ୍ୟୁସନ୍ ଫି ଓ ହଷ୍ଟେଲ୍ ଭତ୍ତା',
 'Children of CM-KISAN / KALIA beneficiary farmers pursuing ITI, Diploma, B.Tech, MBBS, Nursing, B.Sc Agri in Govt institutions.',
 'CM-KISAN / KALIA ହିତାଧିକାରୀ ଚାଷୀଙ୍କ ପିଲା ସରକାରୀ ITI, ଡିପ୍ଲୋମା, B.Tech, MBBS, ନର୍ସିଂ ପାଠ୍ୟକ୍ରମରେ।',
 '2026-12-31', 'AY 2026–27 Farmer-Ward Window — Target: 31 Dec 2026', 'AY 2026–27 ଚାଷୀ ପରିବାର ଆବେଦନ — ଶେଷ ତାରିଖ: ୩୧ ଡିସେମ୍ବର ୨୦୨୬',
 'https://scholarship.odisha.gov.in/', 'Requires parent CM-KISAN / KALIA Beneficiary ID', 'AY 2026-27', 15),

('scholarship', 'sch-nirman-shramik-2026', 'scholarship-nirman-shramik-education', 'education-scholarships', 'state', 'students', 'all,general,obc-sebc,sc,st,ebc', 'class-9-10,plus-2,ug,technical,pg',
 NULL, NULL, NULL,
 'Nirman Shramik Kalyan Yojana (OB&OCWWB Education Aid)', 'ନିର୍ମାଣ ଶ୍ରମିକ କଲ୍ୟାଣ ଯୋଜନା (ଶିକ୍ଷା ସହାୟତା)',
 '₹2,000 – ₹40,000 / year (+20% extra incentive for girl students)', 'ବାର୍ଷିକ ₹୨,୦୦୦ – ₹୪୦,୦୦୦ (ଛାତ୍ରୀଙ୍କ ପାଇଁ +୨୦% ଅତିରିକ୍ତ)',
 'Wards of registered Odisha Building & Other Construction Workers (active OB&OCWWB card for >=1 year).',
 'ଓଡ଼ିଶା ପଞ୍ଜୀକୃତ ନିର୍ମାଣ ଶ୍ରମିକଙ୍କ ପିଲା (ସର୍ବନିମ୍ନ ୧ ବର୍ଷ ସକ୍ରିୟ ଶ୍ରମିକ କାର୍ଡ)।',
 '2026-12-31', 'AY 2026–27 OB&OCWWB Window — Target: 31 Dec 2026', 'AY 2026–27 ଶ୍ରମିକ କଲ୍ୟାଣ ଆବେଦନ — ଶେଷ ତାରିଖ: ୩୧ ଡିସେମ୍ବର ୨୦୨୬',
 'https://scholarship.odisha.gov.in/', '20% additional scholarship bonus for female students', 'AY 2026-27', 16),

('scholarship', 'sch-sudakshya-girls-2026', 'scholarship-sudakshya-girls-stipend', 'education-scholarships', 'state', 'students', 'all,general,obc-sebc,sc,st,ebc', 'technical',
 NULL, NULL, NULL,
 'Sudakshya Technical Stipend for Girl Students (Govt ITI / Polytechnic)', 'ସୁଦକ୍ଷା ବୈଷୟିକ ବୃତ୍ତି (ସରକାରୀ ITI / ପଲିଟେକ୍ନିକ୍ ଛାତ୍ରୀ)',
 'Monthly stipend + Hostel Fee Waiver + Uniform & Toolkit Allowance', 'ମାସିକ ବୃତ୍ତି + ହଷ୍ଟେଲ୍ ଫି ଛାଡ଼ + ୟୁନିଫର୍ମ ଓ ଟୁଲକିଟ୍ ଭତ୍ତା',
 'Girl students enrolled in Government ITIs and Government Polytechnics across Odisha.',
 'ଓଡ଼ିଶାର ସରକାରୀ ITI ଏବଂ ସରକାରୀ ପଲିଟେକ୍ନିକରେ ଅଧ୍ୟୟନରତ ଛାତ୍ରୀ।',
 '2026-12-15', 'AY 2026–27 Technical Admissions Window — Target: 15 Dec 2026', 'AY 2026–27 ବୈଷୟିକ ନାମଲେଖା — ଶେଷ ତାରିଖ: ୧୫ ଡିସେମ୍ବର ୨୦୨୬',
 'https://scholarship.odisha.gov.in/', 'Can combine with free Govt ITI tuition under Skill Odisha', 'AY 2026-27', 17),

('scholarship', 'sch-nsp-central-nmms-2026', 'scholarship-nsp-central-sector-nmms', 'central-govt', 'central', 'students', 'all,general,obc-sebc,sc,st,ebc', 'class-9-10,plus-2,ug,technical,pg',
 450000, NULL, NULL,
 'National Scholarship Portal (NSP) — Central Sector & NMMS', 'ଜାତୀୟ ଛାତ୍ରବୃତ୍ତି ପୋର୍ଟାଲ୍ (NSP) — ସେଣ୍ଟ୍ରାଲ୍ ସେକ୍ଟର୍ ଓ NMMS',
 '₹12,000 / yr (UG / NMMS) · ₹20,000 / yr (PG & 4th/5th Yr Professional)', '₹୧୨,୦୦୦/ବର୍ଷ (UG / NMMS) · ₹୨୦,୦୦୦/ବର୍ଷ (PG)',
 'Top 20th percentile CHSE/CBSE +2 students (Central Sector, income <= ₹4.50 Lakh) & NMMS Class 8 qualifiers (income <= ₹3.50 Lakh).',
 '+୨ ଟପ୍ ୨୦% ମେଧାବୀ ଛାତ୍ରଛାତ୍ରୀ (ଆୟ <= ₹୪.୫୦ ଲକ୍ଷ) ଏବଂ NMMS ଉତ୍ତୀର୍ଣ୍ଣ (ଆୟ <= ₹୩.୫୦ ଲକ୍ଷ)।',
 '2026-11-30', 'AY 2026–27 NSP OTR Window — Target Closure: 30 Nov 2026', 'AY 2026–27 NSP OTR ଆବେଦନ — ଶେଷ ତାରିଖ: ୩୦ ନଭେମ୍ବର ୨୦୨୬',
 'https://scholarships.gov.in/', 'One-Time Registration (OTR) + Face Authentication mandatory on NSP', 'AY 2026-27', 18);

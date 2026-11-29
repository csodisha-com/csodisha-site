/**
 * Common Sense Odisha — Unified 8-Folder Admin Studio Content Explorer & Idempotent D1 Sync Engine (v461)
 * Maps every website hub, homepage stream, and built-in static library to its exact D1 table
 * and Admin Studio folder, providing:
 *   - GET   /api/admin/content-sync          -> Live 8-folder counts, items, View Live URLs, Studio deep-links & Deadlines Health
 *   - POST  /api/admin/content-sync          -> Idempotent sync/merge of built-in Career Roadmaps, Odisha Atlas/GK, Exams/Syllabi,
 *                                               Results/Admissions & Schemes/Scholarships into D1 (zero duplicates, preserves edits)
 *   - PATCH /api/admin/content-sync/item     -> Quick-toggle publish/pin or quick-edit item fields + instant Edge Cache purge
 */
import { HttpError, json, readJson, validationError } from './http.js';
import { invalidateAllPublicCaches, invalidateEdgePaths } from './edge-cache-invalidator.js';
import { collectLiveSitemapData } from './dynamic-sitemap.js';
import { handlePublicSearchIndexApi } from './public-search-index.js';
import { ensureCareersSchema } from './careers-portal.js';
import { ensureInformativeGuidesSchema } from './informative-guides.js';
import { ensureHomepageBlocksSchema } from './homepage-studio.js';
import { BUILT_IN_CAREER_ROADMAPS_D1 } from './built-in-roadmaps-data.js';
import { FLAGSHIP_EXAM_TRACKS, DAILY_QUIZ_BANK } from '../api/public/exams-hub.js';
import { FLAGSHIP_SCHOLARSHIPS } from '../api/public/scholarships-hub.js';
import { ODISHA_30_DISTRICTS_ATLAS, CORE_ODISHA_CAPSULES, ODISHA_GK_QUIZ } from '../api/public/odisha-hub.js';
import { recordAdminAuditLog } from '../api/admin/system-ops.js';

export const ADMIN_8_CONTENT_FOLDERS = [
  {
    key: 'homepage-ticker',
    num: '01',
    icon: '🏠',
    title_en: 'Homepage & Live Ticker',
    title_or: 'ମୁଖ୍ୟ ପୃଷ୍ଠା ଓ ଲାଇଭ୍ ଟିକର୍',
    public_url: '/',
    d1_tables: ['homepage_blocks', 'job_articles'],
    studio_target: { folderId: 'folder-web-studio', subTab: 'homepage', label: 'Open Homepage Studio' },
    description_en: 'Featured Hero/Breaking Ticker items, Homepage Spotlight pins, Watchlist Digest highlights & Active Deadlines Health Panel.'
  },
  {
    key: 'jobs-recruitment',
    num: '02',
    icon: '💼',
    title_en: 'Jobs & Recruitment (/jobs/)',
    title_or: 'ଚାକିରି ଓ ନିଯୁକ୍ତି (/jobs/)',
    public_url: '/jobs/',
    d1_tables: ['job_articles', 'job_taxonomy_nodes'],
    studio_target: { folderId: 'folder-jobs-careers', subTab: 'articles', label: 'Open Jobs Studio' },
    description_en: 'All D1 recruitment notifications (including Cuttack ITEP & JNV Sundargarh), district tags, PDF attachments & Quick-Publish.'
  },
  {
    key: 'exams-admit-syllabus',
    num: '03',
    icon: '🪪',
    title_en: 'Exams, Admit Cards & Syllabus (/study-library/exams-results/)',
    title_or: 'ପରୀକ୍ଷା, ଆଡମିଟ୍ କାର୍ଡ ଓ ସିଲାବସ୍ (/exams/)',
    public_url: '/study-library/exams-results/',
    d1_tables: ['study_articles', 'mock_tests', 'job_articles'],
    studio_target: { folderId: 'folder-study-library', subTab: 'articles', label: 'Open Exam & Syllabus Studio' },
    description_en: 'Exam calendar tracks, admit card releases, answer keys, CBT mock tests, PYQ vault & syllabus tracker modules.'
  },
  {
    key: 'results-cutoffs-admissions',
    num: '04',
    icon: '🏆',
    title_en: 'Results, Cut-Offs & Admissions (/study-library/exams-results/)',
    title_or: 'ଫଳାଫଳ, କଟଅଫ୍ ଓ ନାମଲେଖା (/results/)',
    public_url: '/study-library/exams-results/',
    d1_tables: ['informative_guides', 'job_articles'],
    studio_target: { folderId: 'folder-informative-guides', subTab: 'exam-strategy', label: 'Open Results & Admissions Guides' },
    description_en: 'Exam results, merit lists, category-wise cut-off benchmarks, SAMS Odisha (+2/+3/PG/B.Ed.), OJEE & NCET/ITEP counselling.'
  },
  {
    key: 'schemes-scholarships',
    num: '05',
    icon: '🏛️',
    title_en: 'Schemes & Scholarships (/schemes/)',
    title_or: 'ଯୋଜନା ଓ ଛାତ୍ରବୃତ୍ତି (/schemes/)',
    public_url: '/schemes/',
    d1_tables: ['scheme_articles', 'scheme_taxonomy_nodes'],
    studio_target: { folderId: 'folder-schemes-benefits', subTab: 'articles', label: 'Open Schemes & Scholarships Studio' },
    description_en: 'Odisha & Central govt welfare schemes, DBT eligibility rules, State Scholarship Portal & NSP programs.'
  },
  {
    key: 'ca-updates-study',
    num: '06',
    icon: '📰',
    title_en: 'Current Affairs, Updates & Study Library (/updates/, /study-library/, /guides/)',
    title_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ, ଅପଡେଟ୍ ଓ ଅଧ୍ୟୟନ ପାଠାଗାର',
    public_url: '/updates/',
    d1_tables: ['cso_current_affairs', 'study_articles', 'informative_guides'],
    studio_target: { folderId: 'folder-informative-guides', subTab: 'all', label: 'Open Editorial & Study Hub' },
    description_en: 'Daily current affairs bulletins, 5-MCQ quizzes, GK flashcards, high-yield study notes & step-by-step editorial guides.'
  },
  {
    key: 'careers-odisha-atlas',
    num: '07',
    icon: '🧭',
    title_en: 'Career Roadmaps & Odisha Special Atlas (/careers/, /odisha-special/)',
    title_or: 'କ୍ୟାରିୟର୍ ରୋଡମ୍ୟାପ୍ ଓ ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର ଆଟଲାସ୍',
    public_url: '/careers/',
    d1_tables: ['careers_articles', 'career_taxonomy_nodes', 'informative_guides'],
    studio_target: { folderId: 'folder-careers-studio', subTab: 'list', label: 'Open Careers & Odisha Atlas Studio' },
    description_en: '18 bilingual ORSP/7th-CPC career roadmaps synced from careers-roadmap-library.js plus Odisha Heritage, GI Tags & 30-District GK.'
  },
  {
    key: 'community-feedback',
    num: '08',
    icon: '👥',
    title_en: 'Community, Feedback & Submissions (/community/)',
    title_or: 'ସମୁଦାୟ, ମତାମତ ଓ ଅଭିଯୋଗ (/community/)',
    public_url: '/community/',
    d1_tables: ['community_posts', 'support_tickets', 'about_public_inquiries'],
    studio_target: { folderId: 'folder-community', subTab: 'feed', label: 'Open Community & Inbox Studio' },
    description_en: 'Peer Q&A discussions, user-submitted tips, correction reports, support tickets & institutional inquiries.'
  }
];

const FLAGSHIP_ODISHA_WELFARE_SCHEMES = [
  {
    id: 'sch-odisha-subhadra-yojana',
    slug: 'subhadra-yojana-odisha-women-dbt',
    category_l1_id: 'stax_l1_women_child_social',
    category_l2_id: 'stax_l2_women_empowerment_shgs',
    gov_badge: 'Govt. of Odisha Flagship',
    title_en: 'SUBHADRA Yojana — ₹50,000 Direct Benefit Transfer for Odisha Women',
    title_or: 'ସୁଭଦ୍ରା ଯୋଜନା — ଓଡ଼ିଶା ମହିଳାଙ୍କ ପାଇଁ ₹୫୦,୦୦୦ ସହାୟତା',
    summary_en: '₹10,000/year (₹5,000 × 2 installments on Rakhi Purnima & International Women’s Day) over 5 years (₹50,000 total) via Aadhaar-enabled DBT + SUBHADRA Debit Card for eligible women aged 21–60 years.',
    summary_or: '୨୧ ରୁ ୬୦ ବର୍ଷର ଯୋଗ୍ୟ ମହିଳାମାନଙ୍କୁ ୫ ବର୍ଷରେ ମୋଟ ₹୫୦,୦୦୦ (ବାର୍ଷିକ ₹୧୦,୦୦୦ — ଦୁଇଟି କିସ୍ତିରେ ₹୫,୦୦୦ ଲେଖାଏଁ) ଆଧାର DBT ମାଧ୍ୟମରେ ସିଧାସଳଖ ବ୍ୟାଙ୍କ ଖାତାକୁ ପ୍ରଦାନ।',
    department_en: 'Dept. of Women & Child Development, Govt. of Odisha',
    department_or: 'ମହିଳା ଓ ଶିଶୁ ବିକାଶ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର',
    benefit_amount_summary: '₹10,000 / year (₹50,000 over 5 years)',
    benefit_frequency: 'Bi-Annual (2 Installments / Year)',
    dbt_mode: 'Aadhaar-Seeded NPCI Bank Account DBT',
    npci_seeding_required: 1,
    target_beneficiaries: 'Women aged 21–60 years (NFSA / SFSS / Income < ₹2.50 Lakh)',
    min_age: 21,
    max_age: 60,
    gender_eligibility: 'Female',
    max_annual_income: 250000,
    odisha_domicile_required: 1,
    is_ongoing: 1,
    official_apply_url: 'https://subhadra.odisha.gov.in/',
    official_portal_url: 'https://subhadra.odisha.gov.in/',
    helpline_number: '14678'
  },
  {
    id: 'sch-odisha-cm-kisan',
    slug: 'cm-kisan-odisha-farmer-assistance',
    category_l1_id: 'stax_l1_agriculture_farmers',
    category_l2_id: 'stax_l2_income_support_crop_insurance',
    gov_badge: 'Govt. of Odisha Agriculture',
    title_en: 'CM-KISAN Odisha — Kharif & Rabi Cultivation Assistance + Krushi Vidya Nidhi',
    title_or: 'ସିଏମ୍-କିଷାନ୍ ଯୋଜନା — ଚାଷୀ ଓ ଭୂମିହୀନ କୃଷି ପରିବାର ସହାୟତା',
    summary_en: '₹4,000/year in two installments (Nuakhai & Akshaya Tritiya) for small/marginal farmers and ₹12,500 (3 phases) livelihood support for landless agricultural households, plus Krushi Vidya Nidhi scholarships.',
    summary_or: 'କ୍ଷୁଦ୍ର ଓ ନାମମାତ୍ର ଚାଷୀଙ୍କୁ ବାର୍ଷିକ ₹୪,୦୦୦ (ନୂଆଖାଇ ଓ ଅକ୍ଷୟ ତୃତୀୟା) ଏବଂ ଭୂମିହୀନ କୃଷି ପରିବାରଙ୍କୁ ₹୧୨,୫୦୦ ଜୀବିକା ସହାୟତା ଓ କୃଷି ବିଦ୍ୟା ନିଧି ବୃତ୍ତି।',
    department_en: 'Dept. of Agriculture & Farmers’ Empowerment, Odisha',
    department_or: 'କୃଷି ଓ କୃଷକ ସଶକ୍ତିକରଣ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର',
    benefit_amount_summary: '₹4,000 / year (Farmers) · ₹12,500 (Landless Agri Households)',
    benefit_frequency: 'Bi-Annual (Kharif & Rabi)',
    dbt_mode: 'Direct Bank Transfer (CM-KISAN Portal)',
    npci_seeding_required: 1,
    target_beneficiaries: 'Small & Marginal Farmers + Landless Agricultural Households',
    gender_eligibility: 'All',
    odisha_domicile_required: 1,
    is_ongoing: 1,
    official_apply_url: 'https://cmkisan.odisha.gov.in/',
    official_portal_url: 'https://cmkisan.odisha.gov.in/',
    helpline_number: '155333'
  },
  {
    id: 'sch-odisha-gjay-ayushman',
    slug: 'gopabandhu-jana-arogya-yojana-odisha-health',
    category_l1_id: 'stax_l1_health_msme_livelihoods',
    category_l2_id: 'stax_l2_cashless_health_insurance',
    gov_badge: 'Universal Health Assurance',
    title_en: 'Gopabandhu Jana Arogya Yojana (GJAY) & Ayushman Bharat Cashless Health Cover',
    title_or: 'ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ ଯୋଜନା — କ୍ୟାସଲେସ୍ ଚିକିତ୍ସା ବୀମା',
    summary_en: 'Cashless secondary and tertiary medical treatment up to ₹5 Lakh per family per year (additional ₹5 Lakh for women members — up to ₹10 Lakh total) across empanelled hospitals in Odisha and nationwide.',
    summary_or: 'ଓଡ଼ିଶା ଓ ଦେଶର ତାଲିକାଭୁକ୍ତ ଡାକ୍ତରଖାନାରେ ପରିବାର ପିଛା ବାର୍ଷିକ ₹୫ ଲକ୍ଷ (ମହିଳା ସଦସ୍ୟଙ୍କ ପାଇଁ ଅତିରିକ୍ତ ₹୫ ଲକ୍ଷ — ମୋଟ ₹୧୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ) ମାଗଣା ଚିକିତ୍ସା ସୁବିଧା।',
    department_en: 'Health & Family Welfare Dept., Govt. of Odisha',
    department_or: 'ସ୍ୱାସ୍ଥ୍ୟ ଓ ପରିବାର କଲ୍ୟାଣ ବିଭାଗ, ଓଡ଼ିଶା ସରକାର',
    benefit_amount_summary: 'Up to ₹5 Lakh / family (₹10 Lakh for women members)',
    benefit_frequency: 'Annual Cashless Cover',
    dbt_mode: 'Cashless Hospital Empanelment Card',
    npci_seeding_required: 0,
    target_beneficiaries: 'NFSA / SFSS & Eligible Odisha Families',
    gender_eligibility: 'All',
    odisha_domicile_required: 1,
    is_ongoing: 1,
    official_apply_url: 'https://health.odisha.gov.in/',
    official_portal_url: 'https://health.odisha.gov.in/',
    helpline_number: '104'
  },
  {
    id: 'sch-odisha-mbpy-pension',
    slug: 'madhu-babu-pension-yojana-ssepd-odisha',
    category_l1_id: 'stax_l1_odisha_welfare',
    category_l2_id: 'stax_l2_financial_assistance_pensions',
    gov_badge: 'Social Security Pension',
    title_en: 'Madhu Babu Pension Yojana (MBPY) — Enhanced Monthly Social Security Pension',
    title_or: 'ମଧୁବାବୁ ପେନସନ୍ ଯୋଜନା (MBPY) — ମାସିକ ସାମାଜିକ ସୁରକ୍ଷା ଭତ୍ତା',
    summary_en: 'Monthly social security pension under SSEPD Dept. for senior citizens (60+ / 80+ enhanced ₹3,500 slab), widows, PwBD (60%+ disability enhanced ₹3,500), and vulnerable citizens across all 314 blocks & ULBs.',
    summary_or: 'ବରିଷ୍ଠ ନାଗରିକ, ବିଧବା ଓ ଭିନ୍ନକ୍ଷମ ନାଗରିକଙ୍କ ପାଇଁ SSEPD ବିଭାଗ ଅଧୀନରେ ମାସିକ ସାମାଜିକ ସୁରକ୍ଷା ପେନସନ୍ (୮୦+ ବର୍ଷ ଓ ୬୦%+ ଭିନ୍ନକ୍ଷମଙ୍କ ପାଇଁ ₹୩,୫୦୦ ବର୍ଦ୍ଧିତ ଭତ୍ତା)।',
    department_en: 'SSEPD Dept., Govt. of Odisha',
    department_or: 'ସାମାଜିକ ସୁରକ୍ଷା ଓ ଭିନ୍ନକ୍ଷମ ସଶକ୍ତିକରଣ ବିଭାଗ (SSEPD)',
    benefit_amount_summary: '₹1,000 – ₹3,500 / month',
    benefit_frequency: 'Monthly',
    dbt_mode: 'DBT / Gram Panchayat Dispersion',
    npci_seeding_required: 1,
    target_beneficiaries: 'Senior Citizens, Widows & PwBD Citizens of Odisha',
    gender_eligibility: 'All',
    odisha_domicile_required: 1,
    is_ongoing: 1,
    official_apply_url: 'https://ssepd.odisha.gov.in/',
    official_portal_url: 'https://ssepd.odisha.gov.in/',
    helpline_number: '18003457150'
  }
];

const RESULTS_AND_ADMISSIONS_GUIDES = [
  {
    id: 'ig-results-opsc-oas-cutoff',
    slug: 'opsc-oas-prelims-cutoff-merit-benchmark-guide',
    category: 'exam-strategy',
    scope: 'Odisha',
    is_exam: 1,
    is_pinned: 1,
    title_en: 'OPSC OAS / OCS Prelims Category-Wise Cut-Off & Safe Score Benchmark Guide',
    title_or: 'OPSC OAS / OCS ପ୍ରିଲିମ୍ସ ବର୍ଗ-ଅନୁଯାୟୀ କଟଅଫ୍ ଓ ସୁରକ୍ଷିତ ସ୍କୋର୍ ଗାଇଡ୍',
    summary_en: 'Official OPSC OCS GS Paper-I category-wise cut-off benchmarks (UR 76.09 / Female 69.70, SEBC 73.32, SC 56.92, ST 44.94) with negative marking margin analysis and Mains qualification strategy.',
    summary_or: 'OPSC OCS ପ୍ରିଲିମ୍ସ GS ପେପର୍-୧ ବର୍ଗ-ଅନୁଯାୟୀ କଟଅଫ୍ (UR 76.09, SEBC 73.32, SC 56.92, ST 44.94) ଏବଂ ନେଗେଟିଭ୍ ମାର୍କିଂ ବିଶ୍ଳେଷଣ।',
    tags: 'results, cutoff, opsc, oas, merit list, prelims',
    body_en: '## OPSC OAS / OCS Prelims Official Cut-Off Benchmarks (GS Paper-I, 200 Marks)\n\n- **UR (General):** 76.09 (Male) · 69.70 (Women)\n- **SEBC:** 73.32 (Male) · 65.41 (Women)\n- **SC:** 56.92 (Male) · 50.49 (Women)\n- **ST:** 44.94 (Male) · 43.45 (Women)\n- **PwBD:** 45.00 – 50.00 (Category-dependent)\n\n### How to Estimate Your Rank on /results/\nUse the interactive **Odisha Result, Cut-Off & Merit Rank Estimator** on `/results/` to calculate net marks after 1/3rd negative marking and verify CSAT Paper-II (66/200 qualifying) readiness.',
    body_or: '## OPSC OAS / OCS ପ୍ରିଲିମ୍ସ କଟଅଫ୍ ମାନଦଣ୍ଡ (GS ପେପର୍-୧, ୨୦୦ ମାର୍କ)\n\n- **UR:** 76.09 (ପୁରୁଷ) · 69.70 (ମହିଳା)\n- **SEBC:** 73.32 (ପୁରୁଷ) · 65.41 (ମହିଳା)\n- **SC:** 56.92 · **ST:** 44.94\n\n`/results/` ପୃଷ୍ଠାରେ ଥିବା ଇଣ୍ଟରାକ୍ଟିଭ୍ କଟଅଫ୍ କାଲକୁଲେଟର ବ୍ୟବହାର କରି ନିଜର ନେଟ୍ ସ୍କୋର୍ ଯାଞ୍ଚ କରନ୍ତୁ।',
    links: [{ label: 'OPSC Results Portal', url: 'https://www.opsc.gov.in' }, { label: 'Interactive Cut-Off Estimator', url: '/study-library/exams-results/' }]
  },
  {
    id: 'ig-results-ossc-osssc-cutoff',
    slug: 'ossc-cglre-osssc-combined-oprb-cutoff-archive',
    category: 'exam-strategy',
    scope: 'Odisha',
    is_exam: 1,
    is_pinned: 0,
    title_en: 'OSSC CGLRE, OSSSC Combined (RI/ARI/Amin/PEO) & OPRB Police SI Cut-Off Archive',
    title_or: 'OSSC CGLRE, OSSSC (RI/ARI/ଅମିନ୍/PEO) ଓ OPRB ପୋଲିସ୍ SI କଟଅଫ୍ ସଙ୍କଳନ',
    summary_en: 'Consolidated normalized CBT cut-off trends for OSSC CGLRE (150M), OSSSC Combined District Cadre (100M/180M), and OPRB Police SI (300M) across UR, SEBC, SC, ST, Women, and Ex-Servicemen.',
    summary_or: 'OSSC CGLRE, OSSSC ଜିଲ୍ଲା କ୍ୟାଡର୍ (RI/ARI/ଅମିନ୍/PEO) ଏବଂ OPRB ପୋଲିସ୍ SI ପରୀକ୍ଷାର ପୂର୍ବ ବର୍ଷ କଟଅଫ୍ ଓ ମେଧା ତାଲିକା ବିଶ୍ଳେଷଣ।',
    tags: 'results, cutoff, ossc cgl, osssc ri ari amin peo, oprb si, merit list',
    body_en: '## Key Odisha CBT Recruitment Cut-Off Reference\n\n- **OSSC CGLRE Prelims (150 Marks):** UR 106.50 (W: 97.50) · SEBC 104.25 (W: 94.25) · SC 84.75 · ST 66.25\n- **OSSSC Combined RI/ARI/Amin Prelims:** Safe target 68%–74% (UR/SEBC) after 0.25/0.33 negative marking\n- **OPRB Odisha Police SI:** Written + Physical Efficiency Test qualification checklist\n\nCheck live scorecards and merit PDFs directly on `/results/`.',
    body_or: '## ଓଡ଼ିଶା CBT ପରୀକ୍ଷା କଟଅଫ୍ ରେଫରେନ୍ସ\n\n- **OSSC CGLRE ପ୍ରିଲିମ୍ସ (୧୫୦ ମାର୍କ):** UR 106.50 · SEBC 104.25 · SC 84.75 · ST 66.25\n- **OSSSC RI/ARI/Amin:** ୬୮%–୭୪% ସୁରକ୍ଷିତ ଲକ୍ଷ୍ୟ ସ୍କୋର୍।',
    links: [{ label: 'OSSC Official Results', url: 'https://www.ossc.gov.in' }, { label: 'OSSSC Official Portal', url: 'https://www.osssc.gov.in' }]
  },
  {
    id: 'ig-admissions-sams-odisha',
    slug: 'sams-odisha-plus2-plus3-pg-bed-admissions-counselling',
    category: 'how-to',
    scope: 'Odisha',
    is_exam: 1,
    is_pinned: 1,
    title_en: 'SAMS Odisha Admission & Counselling Guide (+2, +3 UG, CPET PG & State B.Ed./M.Ed.)',
    title_or: 'SAMS ଓଡ଼ିଶା ନାମଲେଖା ଓ କାଉନସେଲିଂ ଗାଇଡ୍ (+୨, +୩ ସ୍ନାତକ, CPET PG ଓ B.Ed.)',
    summary_en: 'Complete CAF registration, choice locking, Freeze/Float/Slide allotment rules, Intimation Letter download, and SPOT admission checklist on samsodisha.gov.in across all 30 Odisha districts.',
    summary_or: 'samsodisha.gov.in ପୋର୍ଟାଲ୍ ମାଧ୍ୟମରେ +୨, +୩ UG, CPET PG ଓ ରାଜ୍ୟ B.Ed./D.El.Ed. ନାମଲେଖା ପାଇଁ CAF ପଞ୍ଜୀକରଣ, ଫ୍ରିଜ୍/ଫ୍ଲୋଟ୍/ସ୍ଲାଇଡ୍ ଓ SPOT ରାଉଣ୍ଡ ସମ୍ପୂର୍ଣ୍ଣ ନିୟମାବଳୀ।',
    tags: 'admissions, counselling, sams odisha, plus2, plus3, cpet pg, bed, results',
    body_en: '## SAMS Odisha Unified e-Admission Workflow\n\n1. **Common Application Form (CAF):** Register mobile & email on `https://samsodisha.gov.in`, enter HSC/+2/UG marks, and select preferred institutions.\n2. **Slide / Float / Freeze Options:** After Round-1 allotment, choose **Freeze** to lock your seat, or **Slide/Float** for higher-preference upgradation after paying the admission fee online.\n3. **Mandatory Reporting Documents:** Intimation Letter, original SLC/CLC, Conduct Certificate, Marksheets, Aadhaar, Resident & Caste Certificate (e-District), and passport photos.',
    body_or: '## SAMS ଓଡ଼ିଶା ଇ-ନାମଲେଖା ପ୍ରକ୍ରିୟା\n\n1. **CAF ପଞ୍ଜୀକରଣ:** `https://samsodisha.gov.in` ରେ ଅନଲାଇନ୍ ଫର୍ମ ପୂରଣ ଓ କଲେଜ୍ ବିକଳ୍ପ ଚୟନ।\n2. **Freeze / Slide / Float:** ସିଟ୍ ଆଲଟମେଣ୍ଟ ପରେ ଅନଲାଇନ୍ ଫି ଦାଖଲ ଓ ଅପଗ୍ରେଡେସନ୍ ଚୟନ।\n3. **ଆବଶ୍ୟକ ପ୍ରମାଣପତ୍ର:** ଇଣ୍ଟିମେସନ୍ ଲେଟର୍, ମୂଳ SLC/CLC, ମାର୍କସିଟ୍, ଆଧାର ଓ ଜାତି/ବାସିନ୍ଦା ପ୍ରମାଣପତ୍ର।',
    links: [{ label: 'SAMS Odisha Portal', url: 'https://samsodisha.gov.in/' }, { label: 'Live Admissions Tracker', url: '/admissions/' }]
  },
  {
    id: 'ig-admissions-ojee-dtet-itep',
    slug: 'ojee-dtet-diploma-iti-ncet-itep-counselling-guide',
    category: 'how-to',
    scope: 'Odisha',
    is_exam: 1,
    is_pinned: 0,
    title_en: 'OJEE (B.Tech/MBA/MCA/B.Pharm), DTE&T Diploma/ITI & NCET 4-Year ITEP Counselling Guide',
    title_or: 'OJEE, DTE&T ଡିପ୍ଲୋମା/ITI ଓ ୪-ବର୍ଷୀୟ ITEP B.Ed. କାଉନସେଲିଂ ମାର୍ଗଦର୍ଶିକା',
    summary_en: 'Step-by-step JEE Main / OJEE rank counselling, mock seat allotment, document verification nodal centres, DTE&T Polytechnic/ITI admission, and NTA NCET 4-Year Integrated B.Ed. (ITEP) Odisha college seats.',
    summary_or: 'OJEE କାଉନସେଲିଂ (B.Tech/MBA/MCA/B.Pharm), DTE&T ଡିପ୍ଲୋମା/ITI ନାମଲେଖା ଏବଂ ଓଡ଼ିଶାର ସରକାରୀ ମହାବିଦ୍ୟାଳୟରେ ୪-ବର୍ଷୀୟ ITEP B.Ed. କାଉନସେଲିଂ ଗାଇଡ୍।',
    tags: 'admissions, counselling, ojee, btech, mba, mca, diploma, iti, ncet, itep, cutoffs',
    body_en: '## Technical & Teacher-Ed Counselling Portals in Odisha\n\n- **OJEE Counselling (`ojee.nic.in`):** Covers JEE Main B.Tech, Lateral Entry B.Tech, MBA, MCA, M.Tech & B.Pharm across VSSUT Burla, OUTR Bhubaneswar, IGIT Sarang, and government/private colleges.\n- **DTE&T Odisha (`skill.samsodisha.gov.in`):** Class 10th/+2 merit-based admission into Govt Polytechnics (3-Yr Engineering Diploma) and Govt ITIs.\n- **NCET 4-Year ITEP:** Integrated B.A. B.Ed. / B.Sc. B.Ed. admissions in NCTE-approved Odisha autonomous colleges & central institutions.',
    body_or: '## ବୈଷୟିକ ଓ ଶିକ୍ଷକ ଶିକ୍ଷା କାଉନସେଲିଂ\n\n- **OJEE (`ojee.nic.in`):** VSSUT ବୁର୍ଲା, OUTR ଭୁବନେଶ୍ୱର, IGIT ସାରଙ୍ଗ ସମେତ B.Tech, MBA, MCA, B.Pharm ନାମଲେଖା।\n- **DTE&T ଓଡ଼ିଶା:** ସରକାରୀ ପଲିଟେକ୍ନିକ୍ ଡିପ୍ଲୋମା ଓ ITI ନାମଲେଖା।\n- **NCET ITEP:** ୪-ବର୍ଷୀୟ ଇଣ୍ଟିଗ୍ରେଟେଡ୍ B.Ed. ନାମଲେଖା।',
    links: [{ label: 'OJEE Official Portal', url: 'https://ojee.nic.in/' }, { label: 'Admissions & Counselling Hub', url: '/admissions/' }]
  }
];

async function safeCount(db, sql, binds = []) {
  try {
    const row = await db.prepare(sql).bind(...binds).first();
    return Number((row && (row.cnt ?? row.n)) || 0);
  } catch {
    return 0;
  }
}

async function safeAll(db, sql, binds = []) {
  try {
    const res = await db.prepare(sql).bind(...binds).all();
    return Array.isArray(res && res.results) ? res.results : [];
  } catch {
    return [];
  }
}

export async function ensureAllContentSyncSchemas(db) {
  if (!db) return;
  await ensureCareersSchema(db).catch(() => {});
  await ensureInformativeGuidesSchema(db).catch(() => {});
  await ensureHomepageBlocksSchema(db).catch(() => {});

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS career_taxonomy_nodes (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      level INTEGER DEFAULT 1,
      parent_id TEXT DEFAULT '',
      slug TEXT NOT NULL,
      label_en TEXT NOT NULL,
      label_or TEXT NOT NULL DEFAULT '',
      icon TEXT DEFAULT '',
      description_en TEXT DEFAULT '',
      description_or TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      UNIQUE(kind, slug)
    )
  `).run().catch(() => {});

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS careers_articles (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title_en TEXT NOT NULL,
      title_or TEXT NOT NULL DEFAULT '',
      track_slug TEXT NOT NULL DEFAULT 'civil-services',
      subtrack_slug TEXT DEFAULT '',
      role_stream_slug TEXT DEFAULT '',
      region_scope TEXT NOT NULL DEFAULT 'odisha',
      career_stage TEXT NOT NULL DEFAULT 'graduate',
      summary_en TEXT NOT NULL DEFAULT '',
      summary_or TEXT NOT NULL DEFAULT '',
      roadmap_body_en TEXT NOT NULL DEFAULT '',
      roadmap_body_or TEXT NOT NULL DEFAULT '',
      eligibility_summary TEXT NOT NULL DEFAULT '',
      salary_band TEXT NOT NULL DEFAULT '',
      key_exams TEXT NOT NULL DEFAULT '',
      official_links_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'draft',
      featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      published_at TEXT
    )
  `).run().catch(() => {});

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS informative_guides (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'how-to',
      title_en TEXT NOT NULL,
      title_or TEXT NOT NULL DEFAULT '',
      summary_en TEXT NOT NULL DEFAULT '',
      summary_or TEXT NOT NULL DEFAULT '',
      takeaways_json TEXT NOT NULL DEFAULT '[]',
      body_en TEXT NOT NULL DEFAULT '',
      body_or TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      cover_caption_en TEXT NOT NULL DEFAULT '',
      cover_caption_or TEXT NOT NULL DEFAULT '',
      photos_json TEXT NOT NULL DEFAULT '[]',
      pdfs_json TEXT NOT NULL DEFAULT '[]',
      links_json TEXT NOT NULL DEFAULT '[]',
      related_cta_json TEXT NOT NULL DEFAULT '{}',
      quiz_json TEXT NOT NULL DEFAULT '',
      read_minutes INTEGER NOT NULL DEFAULT 5,
      tags TEXT NOT NULL DEFAULT '',
      scope TEXT NOT NULL DEFAULT 'Odisha',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      is_exam INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft',
      author_email TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run().catch(() => {});

  // Ensure scheme_taxonomy_nodes + scheme_articles exist (Migration 0139 compatible)
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS scheme_taxonomy_nodes (
      id TEXT PRIMARY KEY,
      level INTEGER NOT NULL DEFAULT 1,
      parent_id TEXT,
      slug TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_or TEXT NOT NULL DEFAULT '',
      subtitle_en TEXT NOT NULL DEFAULT '',
      subtitle_or TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT '',
      accent_variant TEXT NOT NULL DEFAULT 'emerald',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run().catch(() => {});

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS scheme_articles (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category_l1_id TEXT DEFAULT '',
      category_l2_id TEXT DEFAULT '',
      category_l3_id TEXT DEFAULT '',
      gov_badge TEXT NOT NULL DEFAULT '',
      title_en TEXT NOT NULL,
      title_or TEXT NOT NULL DEFAULT '',
      summary_en TEXT NOT NULL DEFAULT '',
      summary_or TEXT NOT NULL DEFAULT '',
      department_en TEXT NOT NULL DEFAULT '',
      department_or TEXT NOT NULL DEFAULT '',
      scheme_code TEXT NOT NULL DEFAULT '',
      benefit_amount_summary TEXT NOT NULL DEFAULT '',
      benefit_frequency TEXT NOT NULL DEFAULT '',
      dbt_mode TEXT NOT NULL DEFAULT '',
      npci_seeding_required INTEGER NOT NULL DEFAULT 0,
      prerequisite_otr_label TEXT NOT NULL DEFAULT '',
      prerequisite_otr_url TEXT NOT NULL DEFAULT '',
      target_beneficiaries TEXT NOT NULL DEFAULT '',
      min_age INTEGER,
      max_age INTEGER,
      gender_eligibility TEXT NOT NULL DEFAULT 'All',
      allowed_categories_json TEXT NOT NULL DEFAULT '[]',
      max_annual_income INTEGER,
      min_qualifying_marks REAL,
      occupation_tag TEXT NOT NULL DEFAULT '',
      odisha_domicile_required INTEGER NOT NULL DEFAULT 1,
      renewal_type TEXT NOT NULL DEFAULT 'Fresh & Renewal',
      stackable_policy TEXT NOT NULL DEFAULT '',
      application_mode TEXT NOT NULL DEFAULT 'Online Portal',
      application_start_date TEXT NOT NULL DEFAULT '',
      last_date TEXT NOT NULL DEFAULT '',
      institute_verification_date TEXT NOT NULL DEFAULT '',
      dwo_sanction_date TEXT NOT NULL DEFAULT '',
      is_ongoing INTEGER NOT NULL DEFAULT 0,
      helpline_number TEXT NOT NULL DEFAULT '',
      grievance_url TEXT NOT NULL DEFAULT '',
      track_status_url TEXT NOT NULL DEFAULT '',
      cover_image_url TEXT NOT NULL DEFAULT '',
      cover_image_caption TEXT NOT NULL DEFAULT '',
      article_body_en TEXT NOT NULL DEFAULT '',
      article_body_or TEXT NOT NULL DEFAULT '',
      benefits_breakdown_json TEXT NOT NULL DEFAULT '[]',
      eligibility_rules_json TEXT NOT NULL DEFAULT '[]',
      required_documents_json TEXT NOT NULL DEFAULT '[]',
      application_steps_json TEXT NOT NULL DEFAULT '[]',
      important_dates_json TEXT NOT NULL DEFAULT '[]',
      faq_items_json TEXT NOT NULL DEFAULT '[]',
      official_apply_url TEXT NOT NULL DEFAULT '',
      official_portal_url TEXT NOT NULL DEFAULT '',
      guidelines_pdf_url TEXT NOT NULL DEFAULT '',
      application_form_pdf_url TEXT NOT NULL DEFAULT '',
      pdf_index_bookmarks_json TEXT NOT NULL DEFAULT '[]',
      extra_attachments_json TEXT NOT NULL DEFAULT '[]',
      scheme_status TEXT NOT NULL DEFAULT 'active',
      amendment_note_en TEXT NOT NULL DEFAULT '',
      amendment_note_or TEXT NOT NULL DEFAULT '',
      scheduled_publish_at TEXT NOT NULL DEFAULT '',
      preview_token TEXT NOT NULL DEFAULT '',
      preview_expires_at TEXT NOT NULL DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      apply_clicks_count INTEGER NOT NULL DEFAULT 0,
      pdf_downloads_count INTEGER NOT NULL DEFAULT 0,
      bookmarks_count INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run().catch(() => {});

  // Ensure study_taxonomy_nodes + study_articles exist (Migration 0140 compatible)
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS study_taxonomy_nodes (
      id TEXT PRIMARY KEY,
      level INTEGER NOT NULL DEFAULT 1,
      parent_id TEXT,
      slug TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_or TEXT NOT NULL DEFAULT '',
      subtitle_en TEXT NOT NULL DEFAULT '',
      subtitle_or TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT '',
      accent_variant TEXT NOT NULL DEFAULT 'indigo',
      sort_order INTEGER NOT NULL DEFAULT 100,
      is_published INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run().catch(() => {});

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS study_articles (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category_l1_id TEXT NOT NULL DEFAULT '',
      category_l2_id TEXT NOT NULL DEFAULT '',
      category_l3_id TEXT NOT NULL DEFAULT '',
      resource_type_badge TEXT NOT NULL DEFAULT 'Study Notes',
      difficulty_level TEXT NOT NULL DEFAULT 'Moderate',
      high_yield_priority TEXT NOT NULL DEFAULT 'High',
      estimated_read_mins INTEGER NOT NULL DEFAULT 10,
      negative_marking_rule TEXT NOT NULL DEFAULT 'None',
      title_en TEXT NOT NULL,
      title_or TEXT NOT NULL DEFAULT '',
      subtitle_en TEXT NOT NULL DEFAULT '',
      subtitle_or TEXT NOT NULL DEFAULT '',
      summary_en TEXT NOT NULL DEFAULT '',
      summary_or TEXT NOT NULL DEFAULT '',
      exam_board_tag TEXT NOT NULL DEFAULT '',
      paper_code TEXT NOT NULL DEFAULT '',
      pyq_year TEXT NOT NULL DEFAULT '',
      language_medium TEXT NOT NULL DEFAULT 'Bilingual (EN + OR)',
      cover_image_url TEXT NOT NULL DEFAULT '',
      cover_image_caption TEXT NOT NULL DEFAULT '',
      article_body_en TEXT NOT NULL DEFAULT '',
      article_body_or TEXT NOT NULL DEFAULT '',
      syllabus_topics_json TEXT NOT NULL DEFAULT '[]',
      key_facts_table_json TEXT NOT NULL DEFAULT '[]',
      pyq_analysis_json TEXT NOT NULL DEFAULT '[]',
      practice_mcqs_json TEXT NOT NULL DEFAULT '[]',
      reference_links_json TEXT NOT NULL DEFAULT '[]',
      linked_job_ids_json TEXT NOT NULL DEFAULT '[]',
      notes_pdf_url TEXT NOT NULL DEFAULT '',
      pyq_pdf_url TEXT NOT NULL DEFAULT '',
      answer_key_pdf_url TEXT NOT NULL DEFAULT '',
      pdf_index_bookmarks_json TEXT NOT NULL DEFAULT '[]',
      extra_attachments_json TEXT NOT NULL DEFAULT '[]',
      edition_note_en TEXT NOT NULL DEFAULT '',
      edition_note_or TEXT NOT NULL DEFAULT '',
      scheduled_publish_at TEXT NOT NULL DEFAULT '',
      preview_token TEXT NOT NULL DEFAULT '',
      preview_expires_at TEXT NOT NULL DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_free_access INTEGER NOT NULL DEFAULT 1,
      is_published INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      pdf_downloads_count INTEGER NOT NULL DEFAULT 0,
      completions_count INTEGER NOT NULL DEFAULT 0,
      bookmarks_count INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run().catch(() => {});
}

function buildOdishaGuidesToSync() {
  const capsules = CORE_ODISHA_CAPSULES.map((c) => ({
    id: `ig-${c.id}`,
    slug: `odisha-special-${c.id}`,
    category: 'odisha-gk',
    scope: 'Odisha',
    is_exam: 1,
    is_pinned: 1,
    title_en: c.title_en,
    title_or: c.title_or,
    summary_en: c.summary_en,
    summary_or: c.summary_or,
    tags: `odisha-gk, odisha-special, ${c.tab_key}, heritage, gi-tags`,
    body_en: `## ${c.title_en}\n\n${c.summary_en}\n\n### Exam Relevance (OPSC OAS, OSSC CGLRE, OSSSC, OAVS & OTET)\n- High-yield Odisha General Knowledge capsule synced with the interactive **Odisha Special & 30-District Atlas** on \`/odisha-special/\`.`,
    body_or: `## ${c.title_or}\n\n${c.summary_or}\n\nOPSC, OSSC, OSSSC ଓ OAVS ପରୀକ୍ଷା ପାଇଁ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ଓଡ଼ିଶା ସାଧାରଣ ଜ୍ଞାନ ନୋଟ୍ସ।`,
    links: [{ label: 'Explore 30-District Odisha Atlas', url: '/utilities/#odisha-atlas' }],
    quiz_json: JSON.stringify(ODISHA_GK_QUIZ)
  }));

  const districtRowsMdEn = ODISHA_30_DISTRICTS_ATLAS.map(
    (d, idx) => `- **${String(idx + 1).padStart(2, '0')}. ${d.name_en} (${d.division} Division · HQ: ${d.hq_en}):** ${d.famous_for_en} — [District Portal](${d.district_portal_url})`
  ).join('\n');
  const districtRowsMdOr = ODISHA_30_DISTRICTS_ATLAS.map(
    (d, idx) => `- **${idx + 1}. ${d.name_or} (ମୁଖ୍ୟାଳୟ: ${d.hq_or}):** ${d.famous_for_or}`
  ).join('\n');

  capsules.push({
    id: 'ig-odisha-30-district-atlas-master',
    slug: 'odisha-30-districts-314-blocks-official-atlas-compendium',
    category: 'odisha-gk',
    scope: 'Odisha',
    is_exam: 1,
    is_pinned: 1,
    title_en: 'Odisha 30-District & 314-Block Official Revenue Division Atlas & GI Tags Directory',
    title_or: 'ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ରାଜସ୍ୱ ଡିଭିଜନ୍ ଆଟଲାସ୍ ଏବଂ ସରକାରୀ ପୋର୍ଟାଲ୍ ନିର୍ଦ୍ଦେଶିକା',
    summary_en: 'Complete directory of all 30 Odisha districts across Central, Northern, and Southern Revenue Divisions with headquarters, GI tags, key heritage landmarks, and verified .odisha.gov.in district portals.',
    summary_or: 'କେନ୍ଦ୍ରୀୟ, ଉତ୍ତରାଞ୍ଚଳ ଓ ଦକ୍ଷିଣାଞ୍ଚଳ ରାଜସ୍ୱ ଡିଭିଜନ୍ ଅଧୀନରେ ଥିବା ଓଡ଼ିଶାର ସମସ୍ତ ୩୦ଟି ଜିଲ୍ଲାର ମୁଖ୍ୟାଳୟ, GI ଟ୍ୟାଗ୍ ଓ ସରକାରୀ ପୋର୍ଟାଲ୍ ତାଲିକା।',
    tags: 'odisha-gk, 30-districts, 314-blocks, revenue-divisions, odisha-special, atlas',
    body_en: `## Complete 30-District Odisha Reference Directory\n\n${districtRowsMdEn}`,
    body_or: `## ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ସମ୍ପୂର୍ଣ୍ଣ ତାଲିକା\n\n${districtRowsMdOr}`,
    links: [{ label: 'Interactive 30-District & 314-Block Atlas', url: '/utilities/#odisha-atlas' }],
    quiz_json: JSON.stringify(ODISHA_GK_QUIZ)
  });

  return capsules;
}

function buildExamStudyArticlesToSync() {
  return FLAGSHIP_EXAM_TRACKS.map((t) => {
    const l1 = t.family === 'national'
      ? 'stl_l1_central_exams'
      : (t.family === 'teaching' ? 'stl_l1_teaching_educator' : 'stl_l1_odisha_state');
    const slug = `exam-track-${t.id}-syllabus-pattern-prep`;
    return {
      id: `study_track_${t.id.replace(/[^a-z0-9]+/gi, '_')}`,
      slug,
      category_l1_id: l1,
      resource_type_badge: 'Syllabus & Exam Track',
      difficulty_level: 'Exam-Standard',
      high_yield_priority: 'High',
      estimated_read_mins: 12,
      negative_marking_rule: t.pattern_summary.includes('-0.25') ? '0.25 Marks' : (t.pattern_summary.includes('No Negative') ? 'None' : 'As per Official Pattern'),
      title_en: `${t.name_en} — Official Exam Pattern, Syllabus & Countdown Guide`,
      title_or: `${t.name_or} — ପରୀକ୍ଷା ପଦ୍ଧତି, ସିଲାବସ୍ ଓ ପ୍ରସ୍ତୁତି ଗାଇଡ୍`,
      subtitle_en: `${t.conducting_body} · Stage: ${t.stage} · Target Exam Date: ${t.exam_date}`,
      subtitle_or: `${t.conducting_body} · ପର୍ଯ୍ୟାୟ: ${t.stage} · ପରୀକ୍ଷା ତାରିଖ: ${t.exam_date}`,
      summary_en: `${t.conducting_body} (${t.code}): ${t.pattern_summary}. Eligibility: ${t.eligibility_short}. Stage: ${t.stage} (Target Date: ${t.exam_date}).`,
      summary_or: `${t.conducting_body} (${t.code}) ପରୀକ୍ଷା ପଦ୍ଧତି ଓ ସିଲାବସ୍: ${t.pattern_summary}। ଯୋଗ୍ୟତା: ${t.eligibility_short}।`,
      exam_board_tag: t.conducting_body,
      paper_code: t.code,
      pyq_year: '2024–2026',
      article_body_en: `## ${t.name_en} (${t.code})\n\n- **Conducting Authority:** ${t.conducting_body}\n- **Current Stage:** ${t.stage}\n- **Scheduled / Target Date:** ${t.exam_date}\n- **Minimum Eligibility:** ${t.eligibility_short}\n- **Exam Pattern Summary:** ${t.pattern_summary}\n\n### Direct Preparation Resources\n- [Practice CBT Mock Tests](${t.mock_test_url})\n- [Browse Study Materials & PYQs](${t.syllabus_url})\n- [Exam Strategy Guides](${t.default_guide_url})`,
      article_body_or: `## ${t.name_or}\n\n- **ପରିଚାଳନା ସଂସ୍ଥା:** ${t.conducting_body}\n- **ବର୍ତ୍ତମାନ ପର୍ଯ୍ୟାୟ:** ${t.stage}\n- **ପରୀକ୍ଷା ତାରିଖ:** ${t.exam_date}\n- **ଯୋଗ୍ୟତା:** ${t.eligibility_short}\n- **ପରୀକ୍ଷା ପଦ୍ଧତି:** ${t.pattern_summary}`,
      practice_mcqs_json: JSON.stringify(DAILY_QUIZ_BANK.slice(0, 3)),
      reference_links_json: JSON.stringify([
        { title: 'Exams & Results Hub', url: '/study-library/exams-results/' },
        { title: 'CBT Mock Tests', url: t.mock_test_url },
        { title: 'Study Library', url: t.syllabus_url }
      ]),
      is_featured: 1,
      is_published: 1
    };
  });
}

function buildSchemeArticlesToSync() {
  const fromScholarships = FLAGSHIP_SCHOLARSHIPS.map((s) => ({
    id: `sch_portal_${s.id.replace(/[^a-z0-9]+/gi, '_')}`,
    slug: `scholarship-${s.id}`,
    category_l1_id: s.portal_source === 'odisha'
      ? (s.id === 'nirman-shramik-education' ? 'stax_l1_health_msme_livelihoods' : 'stax_l1_education_scholarships')
      : 'stax_l1_central_welfare',
    category_l2_id: s.portal_source === 'odisha'
      ? (s.id === 'nirman-shramik-education'
        ? 'stax_l2_labour_construction_workers'
        : (s.id === 'sudakshya-girls-stipend'
          ? 'stax_l2_skill_training_laptops'
          : (/pre-matric|post-matric/.test(s.id) ? 'stax_l2_pre_matric_post_matric' : 'stax_l2_higher_education_merit_aid')))
      : 'stax_l2_direct_benefit_transfer_dbt',
    gov_badge: s.portal_source === 'odisha' ? 'Odisha State Scholarship Portal' : 'National Scholarship Portal (NSP)',
    title_en: s.title_en,
    title_or: s.title_or || '',
    summary_en: `${s.department_en}: ${s.amount_summary} for ${s.study_level} (${s.social_category}; Income ceiling: ${s.income_ceiling}). Official portal: ${s.portal_domain}.`,
    summary_or: `${s.department_or || s.department_en}: ${s.amount_summary} (${s.study_level} · ${s.social_category})।`,
    department_en: s.department_en,
    department_or: s.department_or || '',
    benefit_amount_summary: s.amount_summary,
    benefit_frequency: 'Annual Academic Session',
    dbt_mode: 'Aadhaar-Seeded NPCI Bank Account DBT',
    npci_seeding_required: 1,
    target_beneficiaries: `${s.study_level} · ${s.social_category}`,
    gender_eligibility: (s.category_keys || []).includes('girls') && s.category_keys.length === 1 ? 'Female' : 'All',
    odisha_domicile_required: s.portal_source === 'odisha' ? 1 : 0,
    last_date: s.last_date || '',
    is_ongoing: s.last_date ? 0 : 1,
    required_documents_json: JSON.stringify((s.required_docs || []).map((d) => ({ document: d, mandatory: 'Yes' }))),
    official_apply_url: s.official_url,
    official_portal_url: s.official_url,
    article_body_en: `## ${s.title_en}\n\n- **Department:** ${s.department_en}\n- **Benefit Amount:** ${s.amount_summary}\n- **Eligible Study Levels:** ${s.study_level}\n- **Eligible Categories:** ${s.social_category}\n- **Annual Family Income Limit:** ${s.income_ceiling}\n- **Application Portal:** [${s.portal_domain}](${s.official_url})`,
    article_body_or: `## ${s.title_or || s.title_en}\n\n- **ବିଭାଗ:** ${s.department_or || s.department_en}\n- **ବୃତ୍ତି ରାଶି:** ${s.amount_summary}\n- **ଯୋଗ୍ୟତା ସ୍ତର:** ${s.study_level}\n- **ଆବେଦନ ପୋର୍ଟାଲ୍:** [${s.portal_domain}](${s.official_url})`
  }));

  const fromWelfare = FLAGSHIP_ODISHA_WELFARE_SCHEMES.map((w) => ({
    ...w,
    required_documents_json: JSON.stringify([
      { document: 'Aadhaar Card (Mobile OTP Linked)', mandatory: 'Yes' },
      { document: 'Odisha Residence / Ration Card (NFSA/SFSS)', mandatory: 'Yes' },
      { document: 'NPCI / DBT-Enabled Bank Account Passbook', mandatory: 'Yes' }
    ]),
    article_body_en: `## ${w.title_en}\n\n${w.summary_en}\n\n- **Department:** ${w.department_en}\n- **Benefit:** ${w.benefit_amount_summary} (${w.benefit_frequency})\n- **Transfer Mode:** ${w.dbt_mode}\n- **Helpline:** ${w.helpline_number || 'See Official Portal'}\n- **Official Portal:** [${w.official_portal_url}](${w.official_portal_url})`,
    article_body_or: `## ${w.title_or}\n\n${w.summary_or}\n\n- **ବିଭାଗ:** ${w.department_or}\n- **ସହାୟତା ରାଶି:** ${w.benefit_amount_summary}`
  }));

  return [...fromWelfare, ...fromScholarships];
}

/**
 * Idempotently syncs static / built-in website content into D1 without duplicating
 * or overwriting existing D1 records.
 */
export async function syncWebsiteContentToD1(db, options = {}) {
  await ensureAllContentSyncSchemas(db);
  const targetFolder = String(options.folder_key || '').trim();
  const shouldSync = (key) => !targetFolder || targetFolder === 'all' || targetFolder === key;

  const inserted = {
    careers_articles: 0,
    scheme_articles: 0,
    study_articles: 0,
    informative_guides: 0,
    homepage_blocks: 0
  };
  const skipped = {
    careers_articles: 0,
    scheme_articles: 0,
    study_articles: 0,
    informative_guides: 0,
    homepage_blocks: 0
  };

  const nowIso = new Date().toISOString();

  // 1. Ensure active 0019 scheme taxonomy nodes exist idempotently (never re-insert retired 0139 nodes)
  await db.prepare(`
    INSERT OR IGNORE INTO scheme_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, icon, sort_order, is_published)
    VALUES
      ('stax_l1_odisha_welfare', 1, NULL, 'odisha-state-welfare', 'Odisha State Welfare', 'ଓଡ଼ିଶା ରାଜ୍ୟ କଲ୍ୟାଣ', '🏛️', 10, 1),
      ('stax_l1_central_welfare', 1, NULL, 'central-welfare', 'Central Welfare Schemes', 'କେନ୍ଦ୍ରୀୟ କଲ୍ୟାଣ ଯୋଜନା', '🇮🇳', 20, 1),
      ('stax_l1_agriculture_farmers', 1, NULL, 'agriculture-farmers', 'Agriculture & Farmers', 'କୃଷି ଓ କୃଷକ', '🌾', 30, 1),
      ('stax_l1_education_scholarships', 1, NULL, 'education-scholarships', 'Education & Scholarships', 'ଶିକ୍ଷା ଓ ଛାତ୍ରବୃତ୍ତି', '🎓', 40, 1),
      ('stax_l1_women_child_social', 1, NULL, 'women-child-social', 'Women, Child & Social Security', 'ମହିଳା, ଶିଶୁ ଓ ସାମାଜିକ ସୁରକ୍ଷା', '👩', 50, 1),
      ('stax_l1_health_msme_livelihoods', 1, NULL, 'health-msme-livelihoods', 'Health, MSME & Livelihoods', 'ସ୍ୱାସ୍ଥ୍ୟ, MSME ଓ ଜୀବିକା', '🏥', 60, 1)
  `).run().catch(() => {});

  await db.prepare(`
    INSERT OR IGNORE INTO study_taxonomy_nodes (id, level, parent_id, slug, title_en, title_or, icon, sort_order, is_published)
    VALUES
      ('stl_l1_central_exams', 1, NULL, 'central-competitive-exams', 'Central Competitive Exams', 'କେନ୍ଦ୍ରୀୟ ପ୍ରତିଯୋଗିତାମୂଳକ ପରୀକ୍ଷା', '🇮🇳', 10, 1),
      ('stl_l1_odisha_state', 1, NULL, 'odisha-state-exams', 'Odisha State Exams', 'ଓଡ଼ିଶା ରାଜ୍ୟ ପରୀକ୍ଷା', '🏛️', 20, 1),
      ('stl_l1_teaching_educator', 1, NULL, 'teaching-educator-exams', 'Teaching & Educator Exams', 'ଶିକ୍ଷକ ଓ ଶିକ୍ଷା ପରୀକ୍ଷା', '🎓', 30, 1),
      ('stl_l1_school_board', 1, NULL, 'school-board-notes', 'School & Board Exams', 'ବିଦ୍ୟାଳୟ ଓ ବୋର୍ଡ ପରୀକ୍ଷା', '📘', 40, 1)
  `).run().catch(() => {});

  // Folder 7: 18 Built-in Bilingual Career Roadmaps + Odisha Special Atlas/GK
  if (shouldSync('careers-odisha-atlas')) {
    const existingCareerRows = await safeAll(db, 'SELECT slug FROM careers_articles');
    const existingCareerSlugs = new Set(existingCareerRows.map((r) => String(r.slug || '').toLowerCase()));

    for (const rm of BUILT_IN_CAREER_ROADMAPS_D1) {
      const slugKey = String(rm.slug || '').toLowerCase();
      if (existingCareerSlugs.has(slugKey)) {
        skipped.careers_articles += 1;
        continue;
      }
      const res = await db.prepare(`
        INSERT OR IGNORE INTO careers_articles (
          id, slug, title_en, title_or, track_slug, region_scope, career_stage,
          summary_en, summary_or, roadmap_body_en, roadmap_body_or,
          eligibility_summary, salary_band, key_exams, official_links_json,
          status, featured, created_at, updated_at, published_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?)
      `).bind(
        rm.id,
        rm.slug,
        rm.title_en,
        rm.title_or,
        rm.track_slug,
        rm.region_scope,
        rm.career_stage,
        rm.summary_en,
        rm.summary_or,
        rm.roadmap_body_en,
        rm.roadmap_body_or,
        rm.eligibility_summary,
        rm.salary_band,
        rm.key_exams,
        JSON.stringify(rm.official_links || []),
        rm.featured ? 1 : 0,
        nowIso,
        nowIso,
        nowIso
      ).run();
      if (res && res.meta && Number(res.meta.changes) > 0) {
        inserted.careers_articles += 1;
        existingCareerSlugs.add(slugKey);
      } else {
        skipped.careers_articles += 1;
      }
    }

    const existingGuideRows = await safeAll(db, 'SELECT slug FROM informative_guides');
    const existingGuideSlugs = new Set(existingGuideRows.map((r) => String(r.slug || '').toLowerCase()));
    for (const g of buildOdishaGuidesToSync()) {
      const slugKey = String(g.slug || '').toLowerCase();
      if (existingGuideSlugs.has(slugKey)) {
        skipped.informative_guides += 1;
        continue;
      }
      const res = await db.prepare(`
        INSERT OR IGNORE INTO informative_guides (
          id, slug, category, title_en, title_or, summary_en, summary_or,
          body_en, body_or, tags, scope, is_exam, is_pinned,
          links_json, quiz_json, read_minutes, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 8, 'published', ?, ?)
      `).bind(
        g.id,
        g.slug,
        g.category,
        g.title_en,
        g.title_or,
        g.summary_en,
        g.summary_or,
        g.body_en,
        g.body_or,
        g.tags,
        g.scope,
        g.is_exam ? 1 : 0,
        g.is_pinned ? 1 : 0,
        JSON.stringify(g.links || []),
        g.quiz_json || '',
        nowIso,
        nowIso
      ).run();
      if (res && res.meta && Number(res.meta.changes) > 0) {
        inserted.informative_guides += 1;
        existingGuideSlugs.add(slugKey);
      } else {
        skipped.informative_guides += 1;
      }
    }
  }

  // Folder 3: 7 Flagship Exam Tracks & Syllabus Modules -> study_articles
  if (shouldSync('exams-admit-syllabus') || shouldSync('ca-updates-study')) {
    const existingStudyRows = await safeAll(db, 'SELECT slug FROM study_articles');
    const existingStudySlugs = new Set(existingStudyRows.map((r) => String(r.slug || '').toLowerCase()));
    for (const st of buildExamStudyArticlesToSync()) {
      const slugKey = String(st.slug || '').toLowerCase();
      if (existingStudySlugs.has(slugKey)) {
        skipped.study_articles += 1;
        continue;
      }
      const res = await db.prepare(`
        INSERT OR IGNORE INTO study_articles (
          id, slug, category_l1_id, resource_type_badge, difficulty_level,
          high_yield_priority, estimated_read_mins, negative_marking_rule,
          title_en, title_or, subtitle_en, subtitle_or, summary_en, summary_or,
          exam_board_tag, paper_code, pyq_year, article_body_en, article_body_or,
          practice_mcqs_json, reference_links_json, is_featured, is_published,
          published_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      `).bind(
        st.id,
        st.slug,
        st.category_l1_id,
        st.resource_type_badge,
        st.difficulty_level,
        st.high_yield_priority,
        st.estimated_read_mins,
        st.negative_marking_rule,
        st.title_en,
        st.title_or,
        st.subtitle_en,
        st.subtitle_or,
        st.summary_en,
        st.summary_or,
        st.exam_board_tag,
        st.paper_code,
        st.pyq_year,
        st.article_body_en,
        st.article_body_or,
        st.practice_mcqs_json,
        st.reference_links_json,
        st.is_featured ? 1 : 0,
        nowIso,
        nowIso
      ).run();
      if (res && res.meta && Number(res.meta.changes) > 0) {
        inserted.study_articles += 1;
        existingStudySlugs.add(slugKey);
      } else {
        skipped.study_articles += 1;
      }
    }
  }

  // Folder 4: Results, Cut-Offs & SAMS/OJEE/ITEP Admissions -> informative_guides
  if (shouldSync('results-cutoffs-admissions') || shouldSync('ca-updates-study')) {
    const existingGuideRows = await safeAll(db, 'SELECT slug FROM informative_guides');
    const existingGuideSlugs = new Set(existingGuideRows.map((r) => String(r.slug || '').toLowerCase()));
    for (const g of RESULTS_AND_ADMISSIONS_GUIDES) {
      const slugKey = String(g.slug || '').toLowerCase();
      if (existingGuideSlugs.has(slugKey)) {
        skipped.informative_guides += 1;
        continue;
      }
      const res = await db.prepare(`
        INSERT OR IGNORE INTO informative_guides (
          id, slug, category, title_en, title_or, summary_en, summary_or,
          body_en, body_or, tags, scope, is_exam, is_pinned,
          links_json, read_minutes, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 7, 'published', ?, ?)
      `).bind(
        g.id,
        g.slug,
        g.category,
        g.title_en,
        g.title_or,
        g.summary_en,
        g.summary_or,
        g.body_en,
        g.body_or,
        g.tags,
        g.scope,
        g.is_exam ? 1 : 0,
        g.is_pinned ? 1 : 0,
        JSON.stringify(g.links || []),
        nowIso,
        nowIso
      ).run();
      if (res && res.meta && Number(res.meta.changes) > 0) {
        inserted.informative_guides += 1;
        existingGuideSlugs.add(slugKey);
      } else {
        skipped.informative_guides += 1;
      }
    }
  }

  // Folder 5: Flagship Odisha Welfare Schemes + 8 Scholarships -> scheme_articles
  if (shouldSync('schemes-scholarships')) {
    const existingSchemeRows = await safeAll(db, 'SELECT slug FROM scheme_articles');
    const existingSchemeSlugs = new Set(existingSchemeRows.map((r) => String(r.slug || '').toLowerCase()));
    for (const sc of buildSchemeArticlesToSync()) {
      const slugKey = String(sc.slug || '').toLowerCase();
      if (existingSchemeSlugs.has(slugKey)) {
        skipped.scheme_articles += 1;
        continue;
      }
      const res = await db.prepare(`
        INSERT OR IGNORE INTO scheme_articles (
          id, slug, category_l1_id, category_l2_id, gov_badge,
          title_en, title_or, summary_en, summary_or,
          department_en, department_or, benefit_amount_summary, benefit_frequency,
          dbt_mode, npci_seeding_required, target_beneficiaries,
          min_age, max_age, gender_eligibility, max_annual_income,
          odisha_domicile_required, last_date, is_ongoing, helpline_number,
          required_documents_json, official_apply_url, official_portal_url,
          article_body_en, article_body_or, scheme_status, is_featured, is_published,
          published_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, 1, ?, ?)
      `).bind(
        sc.id,
        sc.slug,
        sc.category_l1_id || 'stax_l1_odisha_welfare',
        sc.category_l2_id || '',
        sc.gov_badge || 'Official Scheme',
        sc.title_en,
        sc.title_or || '',
        sc.summary_en || '',
        sc.summary_or || '',
        sc.department_en || '',
        sc.department_or || '',
        sc.benefit_amount_summary || '',
        sc.benefit_frequency || '',
        sc.dbt_mode || '',
        sc.npci_seeding_required ? 1 : 0,
        sc.target_beneficiaries || '',
        sc.min_age ?? null,
        sc.max_age ?? null,
        sc.gender_eligibility || 'All',
        sc.max_annual_income ?? null,
        sc.odisha_domicile_required ? 1 : 0,
        sc.last_date || '',
        sc.is_ongoing ? 1 : 0,
        sc.helpline_number || '',
        sc.required_documents_json || '[]',
        sc.official_apply_url || '',
        sc.official_portal_url || '',
        sc.article_body_en || '',
        sc.article_body_or || '',
        nowIso,
        nowIso
      ).run();
      if (res && res.meta && Number(res.meta.changes) > 0) {
        inserted.scheme_articles += 1;
        existingSchemeSlugs.add(slugKey);
      } else {
        skipped.scheme_articles += 1;
      }
    }
  }

  // Folder 1: Homepage Spotlight & Breaking Ticker baseline blocks (only if missing by id)
  if (shouldSync('homepage-ticker')) {
    const existingBlocks = await safeAll(db, 'SELECT id FROM homepage_blocks');
    const existingIds = new Set(existingBlocks.map((r) => String(r.id || '')));
    const coreSpotlightBlocks = [
      {
        id: 'hp_sync_jobs_command',
        section_key: 'action_hub',
        title_en: 'Live Odisha & National Jobs Hub',
        title_or: 'ଲାଇଭ୍ ଓଡ଼ିଶା ଓ ଜାତୀୟ ନିଯୁକ୍ତି ହବ୍',
        subtitle_en: 'Verified OPSC, OSSC, OSSSC, OAVS, University & NVS Walk-In Notices',
        badge_en: 'LIVE D1',
        icon: '💼',
        href: '/jobs/',
        cta_label_en: 'Explore Jobs →',
        sort_order: 1
      },
      {
        id: 'hp_sync_careers_18_roadmaps',
        section_key: 'opportunity_compass',
        title_en: '18 Bilingual Career Roadmaps & ORSP Pay Explorer',
        title_or: '୧୮ କ୍ୟାରିୟର୍ ରୋଡମ୍ୟାପ୍ ଓ ORSP ବେତନ ଗାଇଡ୍',
        subtitle_en: 'Civil Services, PSU GATE, Banking, Healthcare, Agriculture & Post-10th/+2 Pathways',
        badge_en: '18 TRACKS',
        icon: '🧭',
        href: '/careers/',
        cta_label_en: 'Open Roadmaps →',
        sort_order: 2
      },
      {
        id: 'hp_sync_odisha_atlas_30',
        section_key: 'trending_topics',
        title_en: 'Odisha Special: 30-District & 314-Block Atlas + GI Tags',
        title_or: 'ଓଡ଼ିଶା ସ୍ୱତନ୍ତ୍ର: ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ଆଟଲାସ୍',
        subtitle_en: 'Revenue divisions, headquarters, Ramsar wetlands, GI crafts & exam MCQs',
        badge_en: '30 DISTRICTS',
        icon: '🗺️',
        href: '/utilities/#odisha-atlas',
        cta_label_en: 'Open Atlas →',
        sort_order: 3
      }
    ];
    for (const b of coreSpotlightBlocks) {
      if (existingIds.has(b.id)) {
        skipped.homepage_blocks += 1;
        continue;
      }
      const res = await db.prepare(`
        INSERT OR IGNORE INTO homepage_blocks (
          id, section_key, title_en, title_or, subtitle_en, badge_en, icon, href, cta_label_en, sort_order, is_published, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))
      `).bind(b.id, b.section_key, b.title_en, b.title_or, b.subtitle_en, b.badge_en, b.icon, b.href, b.cta_label_en, b.sort_order).run();
      if (res && res.meta && Number(res.meta.changes) > 0) {
        inserted.homepage_blocks += 1;
        existingIds.add(b.id);
      } else {
        skipped.homepage_blocks += 1;
      }
    }
  }

  const insertedTotal = Object.values(inserted).reduce((a, b) => a + b, 0);
  const skippedTotal = Object.values(skipped).reduce((a, b) => a + b, 0);

  return {
    ok: true,
    inserted_total: insertedTotal,
    skipped_existing_total: skippedTotal,
    inserted_by_table: inserted,
    skipped_by_table: skipped
  };
}

export async function getAdminFullSiteOverview(db) {
  await ensureAllContentSyncSchemas(db);
  const todayYmd = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const soonYmd = new Date(Date.now() + (5.5 + 7 * 24) * 3600 * 1000).toISOString().slice(0, 10);

  const [
    hpRows,
    jobRows,
    studyRows,
    mockRows,
    guideRows,
    schemeRows,
    caRows,
    careerRows,
    commRows,
    ticketRows,
    inquiryRows
  ] = await Promise.all([
    safeAll(db, `SELECT id, section_key, title_en, title_or, badge_en, href, is_published, clicks_count, updated_at FROM homepage_blocks ORDER BY sort_order ASC, updated_at DESC LIMIT 80`),
    safeAll(db, `SELECT id, slug, title_en, title_or, organisation_en, location_district, total_vacancies, last_date, exam_date, notification_pdf_url, lifecycle_stage, is_featured, is_published, updated_at FROM job_articles ORDER BY updated_at DESC LIMIT 120`),
    safeAll(db, `SELECT id, slug, title_en, title_or, resource_type_badge, exam_board_tag, paper_code, is_featured, is_published, updated_at FROM study_articles ORDER BY updated_at DESC LIMIT 120`),
    safeAll(db, `SELECT id, slug, title, exam_category, total_questions, is_published, created_at FROM mock_tests ORDER BY created_at DESC LIMIT 60`),
    safeAll(db, `SELECT id, slug, category, title_en, title_or, tags, scope, is_exam, is_pinned, status, updated_at FROM informative_guides ORDER BY updated_at DESC LIMIT 150`),
    safeAll(db, `SELECT id, slug, title_en, title_or, gov_badge, department_en, benefit_amount_summary, last_date, is_ongoing, is_featured, is_published, updated_at FROM scheme_articles ORDER BY updated_at DESC LIMIT 120`),
    safeAll(db, `SELECT id, slug, capsule_date, category, title_en, title_or, is_published, created_at FROM cso_current_affairs ORDER BY capsule_date DESC, created_at DESC LIMIT 80`),
    safeAll(db, `SELECT id, slug, title_en, title_or, track_slug, region_scope, career_stage, salary_band, status, featured, updated_at FROM careers_articles ORDER BY featured DESC, updated_at DESC LIMIT 120`),
    safeAll(db, `SELECT id, slug, title, post_type, status, is_spotlight, created_at FROM community_posts ORDER BY created_at DESC LIMIT 60`),
    safeAll(db, `SELECT id, subject, category, district, status, created_at FROM support_tickets ORDER BY created_at DESC LIMIT 60`),
    safeAll(db, `SELECT id, subject, inquiry_type, status, created_at FROM about_public_inquiries ORDER BY created_at DESC LIMIT 40`)
  ]);

  // Compute pending unsynced static counts per folder
  const careerSlugSet = new Set(careerRows.map((r) => String(r.slug || '').toLowerCase()));
  const guideSlugSet = new Set(guideRows.map((r) => String(r.slug || '').toLowerCase()));
  const studySlugSet = new Set(studyRows.map((r) => String(r.slug || '').toLowerCase()));
  const schemeSlugSet = new Set(schemeRows.map((r) => String(r.slug || '').toLowerCase()));

  const unsyncedCareers = BUILT_IN_CAREER_ROADMAPS_D1.filter((r) => !careerSlugSet.has(String(r.slug).toLowerCase())).length;
  const unsyncedOdisha = buildOdishaGuidesToSync().filter((g) => !guideSlugSet.has(String(g.slug).toLowerCase())).length;
  const unsyncedExams = buildExamStudyArticlesToSync().filter((s) => !studySlugSet.has(String(s.slug).toLowerCase())).length;
  const unsyncedResAdm = RESULTS_AND_ADMISSIONS_GUIDES.filter((g) => !guideSlugSet.has(String(g.slug).toLowerCase())).length;
  const unsyncedSchemes = buildSchemeArticlesToSync().filter((s) => !schemeSlugSet.has(String(s.slug).toLowerCase())).length;

  // Classify items cleanly into the 8 website folders
  const folderItems = {
    'homepage-ticker': [
      ...jobRows.filter((j) => Number(j.is_featured) === 1).map((j) => ({
        id: j.id,
        slug: j.slug,
        table: 'job_articles',
        title_en: j.title_en,
        title_or: j.title_or || '',
        badge: `Pinned Job · ${j.location_district || 'Odisha'}`,
        is_published: Number(j.is_published) === 1,
        is_featured: true,
        last_date: j.last_date || '',
        live_url: `/jobs/${encodeURIComponent(j.slug)}`,
        studio_folder: 'folder-jobs-careers',
        updated_at: j.updated_at || ''
      })),
      ...hpRows.map((b) => ({
        id: b.id,
        slug: b.id,
        table: 'homepage_blocks',
        title_en: b.title_en,
        title_or: b.title_or || '',
        badge: `Homepage · ${b.section_key}`,
        is_published: Number(b.is_published) === 1,
        is_featured: false,
        live_url: b.href || '/',
        studio_folder: 'folder-web-studio',
        updated_at: b.updated_at || ''
      }))
    ],
    'jobs-recruitment': jobRows.map((j) => ({
      id: j.id,
      slug: j.slug,
      table: 'job_articles',
      title_en: j.title_en,
      title_or: j.title_or || '',
      badge: [j.location_district || 'Odisha', j.total_vacancies ? `${j.total_vacancies} Posts` : '', j.notification_pdf_url ? 'PDF' : ''].filter(Boolean).join(' · '),
      is_published: Number(j.is_published) === 1,
      is_featured: Number(j.is_featured) === 1,
      last_date: j.last_date || '',
      live_url: `/jobs/${encodeURIComponent(j.slug)}`,
      studio_folder: 'folder-jobs-careers',
      updated_at: j.updated_at || ''
    })),
    'exams-admit-syllabus': [
      ...studyRows.filter((s) => /syllabus|exam|pyq/i.test(String(s.resource_type_badge || '') + ' ' + String(s.slug || ''))).map((s) => ({
        id: s.id,
        slug: s.slug,
        table: 'study_articles',
        title_en: s.title_en,
        title_or: s.title_or || '',
        badge: `${s.resource_type_badge || 'Syllabus'} · ${s.exam_board_tag || 'Exam'}`,
        is_published: Number(s.is_published) === 1,
        is_featured: Number(s.is_featured) === 1,
        live_url: `/study-library/?slug=${encodeURIComponent(s.slug)}`,
        studio_folder: 'folder-study-library',
        updated_at: s.updated_at || ''
      })),
      ...mockRows.map((m) => ({
        id: m.id,
        slug: m.slug || m.id,
        table: 'mock_tests',
        title_en: m.title || 'CBT Mock Test',
        title_or: '',
        badge: `CBT Mock · ${m.total_questions || 0} Qs`,
        is_published: Number(m.is_published ?? 1) === 1,
        is_featured: false,
        live_url: '/study-library/',
        studio_folder: 'folder-study-library',
        updated_at: m.created_at || ''
      })),
      ...jobRows.filter((j) => ['admit_card', 'exam_date', 'answer_key'].includes(String(j.lifecycle_stage || ''))).map((j) => ({
        id: j.id,
        slug: j.slug,
        table: 'job_articles',
        title_en: j.title_en,
        title_or: j.title_or || '',
        badge: `Exam Notice · ${j.lifecycle_stage}`,
        is_published: Number(j.is_published) === 1,
        is_featured: Number(j.is_featured) === 1,
        live_url: `/jobs/${encodeURIComponent(j.slug)}`,
        studio_folder: 'folder-jobs-careers',
        updated_at: j.updated_at || ''
      }))
    ],
    'results-cutoffs-admissions': [
      ...guideRows.filter((g) => /result|cutoff|cut-off|merit|admission|counselling|sams|ojee|itep/i.test([g.slug, g.title_en, g.tags].join(' '))).map((g) => ({
        id: g.id,
        slug: g.slug,
        table: 'informative_guides',
        title_en: g.title_en,
        title_or: g.title_or || '',
        badge: /admission|sams|ojee|itep/i.test(g.slug + ' ' + g.tags) ? 'Admissions & Counselling' : 'Results & Cut-Offs',
        is_published: String(g.status || '').toLowerCase() === 'published',
        is_featured: Number(g.is_pinned) === 1,
        live_url: `/guides/${encodeURIComponent(g.slug)}`,
        studio_folder: 'folder-informative-guides',
        updated_at: g.updated_at || ''
      })),
      ...jobRows.filter((j) => String(j.lifecycle_stage || '') === 'result').map((j) => ({
        id: j.id,
        slug: j.slug,
        table: 'job_articles',
        title_en: j.title_en,
        title_or: j.title_or || '',
        badge: 'Official Result Notice',
        is_published: Number(j.is_published) === 1,
        is_featured: Number(j.is_featured) === 1,
        live_url: `/jobs/${encodeURIComponent(j.slug)}`,
        studio_folder: 'folder-jobs-careers',
        updated_at: j.updated_at || ''
      }))
    ],
    'schemes-scholarships': schemeRows.map((s) => ({
      id: s.id,
      slug: s.slug,
      table: 'scheme_articles',
      title_en: s.title_en,
      title_or: s.title_or || '',
      badge: [s.gov_badge || 'Scheme', s.benefit_amount_summary || ''].filter(Boolean).join(' · ').slice(0, 68),
      is_published: Number(s.is_published) === 1,
      is_featured: Number(s.is_featured) === 1,
      last_date: s.last_date || '',
      live_url: `/schemes/?slug=${encodeURIComponent(s.slug)}`,
      studio_folder: 'folder-schemes-benefits',
      updated_at: s.updated_at || ''
    })),
    'ca-updates-study': [
      ...caRows.map((c) => ({
        id: c.id,
        slug: c.slug || String(c.id),
        table: 'cso_current_affairs',
        title_en: c.title_en,
        title_or: c.title_or || '',
        badge: `Current Affairs · ${c.capsule_date || c.category || 'Daily'}`,
        is_published: Number(c.is_published ?? 1) === 1,
        is_featured: false,
        live_url: '/current-affairs/',
        studio_folder: 'folder-informative-guides',
        updated_at: c.capsule_date || c.created_at || ''
      })),
      ...studyRows.map((s) => ({
        id: s.id,
        slug: s.slug,
        table: 'study_articles',
        title_en: s.title_en,
        title_or: s.title_or || '',
        badge: `Study Library · ${s.resource_type_badge || 'Notes'}`,
        is_published: Number(s.is_published) === 1,
        is_featured: Number(s.is_featured) === 1,
        live_url: `/study-library/?slug=${encodeURIComponent(s.slug)}`,
        studio_folder: 'folder-study-library',
        updated_at: s.updated_at || ''
      })),
      ...guideRows.filter((g) => String(g.category || '').toLowerCase() !== 'odisha-gk').map((g) => ({
        id: g.id,
        slug: g.slug,
        table: 'informative_guides',
        title_en: g.title_en,
        title_or: g.title_or || '',
        badge: `Guide · ${g.category || 'Editorial'}`,
        is_published: String(g.status || '').toLowerCase() === 'published',
        is_featured: Number(g.is_pinned) === 1,
        live_url: `/guides/${encodeURIComponent(g.slug)}`,
        studio_folder: 'folder-informative-guides',
        updated_at: g.updated_at || ''
      }))
    ],
    'careers-odisha-atlas': [
      ...careerRows.map((c) => ({
        id: c.id,
        slug: c.slug,
        table: 'careers_articles',
        title_en: c.title_en,
        title_or: c.title_or || '',
        badge: `Career Roadmap · ${c.track_slug} · ${(c.salary_band || '').slice(0, 32)}`,
        is_published: String(c.status || '').toLowerCase() === 'published',
        is_featured: Number(c.featured) === 1,
        live_url: `/careers/?slug=${encodeURIComponent(c.slug)}`,
        studio_folder: 'folder-careers-studio',
        updated_at: c.updated_at || ''
      })),
      ...guideRows.filter((g) => String(g.category || '').toLowerCase() === 'odisha-gk' || /odisha-special|30-districts/i.test(String(g.tags || ''))).map((g) => ({
        id: g.id,
        slug: g.slug,
        table: 'informative_guides',
        title_en: g.title_en,
        title_or: g.title_or || '',
        badge: 'Odisha Special Atlas & GK',
        is_published: String(g.status || '').toLowerCase() === 'published',
        is_featured: Number(g.is_pinned) === 1,
        live_url: `/guides/${encodeURIComponent(g.slug)}`,
        studio_folder: 'folder-informative-guides',
        updated_at: g.updated_at || ''
      }))
    ],
    'community-feedback': [
      ...commRows.map((p) => ({
        id: p.id,
        slug: p.slug || String(p.id),
        table: 'community_posts',
        title_en: p.title || 'Community Discussion',
        title_or: '',
        badge: `Community · ${p.post_type || 'discussion'}`,
        is_published: String(p.status || 'published').toLowerCase() === 'published',
        is_featured: Number(p.is_spotlight) === 1,
        live_url: '/community/',
        studio_folder: 'folder-community',
        updated_at: p.created_at || ''
      })),
      ...ticketRows.map((t) => ({
        id: t.id,
        slug: String(t.id),
        table: 'support_tickets',
        title_en: t.subject || 'Citizen Support Ticket',
        title_or: '',
        badge: `Support (${t.status || 'open'}) · ${t.district || 'Odisha'}`,
        is_published: String(t.status || '').toLowerCase() === 'resolved',
        is_featured: false,
        live_url: '/support/',
        studio_folder: 'folder-candidate-hub',
        updated_at: t.created_at || ''
      })),
      ...inquiryRows.map((q) => ({
        id: q.id,
        slug: String(q.id),
        table: 'about_public_inquiries',
        title_en: q.subject || 'Public Inquiry',
        title_or: '',
        badge: `Inquiry · ${q.inquiry_type || 'general'}`,
        is_published: String(q.status || '').toLowerCase() === 'resolved',
        is_featured: false,
        live_url: '/about/',
        studio_folder: 'folder-web-studio',
        updated_at: q.created_at || ''
      }))
    ]
  };

  const unsyncedMap = {
    'homepage-ticker': 0,
    'jobs-recruitment': 0,
    'exams-admit-syllabus': unsyncedExams,
    'results-cutoffs-admissions': unsyncedResAdm,
    'schemes-scholarships': unsyncedSchemes,
    'ca-updates-study': 0,
    'careers-odisha-atlas': unsyncedCareers + unsyncedOdisha,
    'community-feedback': 0
  };

  const folders = ADMIN_8_CONTENT_FOLDERS.map((meta) => {
    const list = folderItems[meta.key] || [];
    const publishedCount = list.filter((it) => it.is_published).length;
    const draftCount = list.length - publishedCount;
    return {
      ...meta,
      total_count: list.length,
      published_count: publishedCount,
      draft_count: draftCount,
      unsynced_static_count: unsyncedMap[meta.key] || 0,
      items: list
    };
  });

  // Active Deadlines & Expiring Notices Health Panel
  const publishedJobs = jobRows.filter((j) => Number(j.is_published) === 1);
  const activeDeadlines = publishedJobs.filter((j) => j.last_date && j.last_date >= todayYmd);
  const closingSoon7d = activeDeadlines.filter((j) => j.last_date <= soonYmd);
  const expiredNotices = publishedJobs.filter((j) => j.last_date && j.last_date < todayYmd && String(j.lifecycle_stage || 'notification') === 'notification');

  const totalItemsAcrossFolders = folders.reduce((acc, f) => acc + f.total_count, 0);
  const totalUnsynced = Object.values(unsyncedMap).reduce((a, b) => a + b, 0);

  return {
    ok: true,
    version: 'v461',
    generated_at: new Date().toISOString(),
    summary: {
      folder_count: folders.length,
      total_items: totalItemsAcrossFolders,
      total_unsynced_static: totalUnsynced,
      tables_counts: {
        homepage_blocks: hpRows.length,
        job_articles: jobRows.length,
        study_articles: studyRows.length,
        mock_tests: mockRows.length,
        informative_guides: guideRows.length,
        scheme_articles: schemeRows.length,
        cso_current_affairs: caRows.length,
        careers_articles: careerRows.length,
        community_posts: commRows.length,
        support_tickets: ticketRows.length
      }
    },
    deadlines_health: {
      today_ist: todayYmd,
      active_deadlines_count: activeDeadlines.length,
      closing_within_7d_count: closingSoon7d.length,
      past_deadline_open_count: expiredNotices.length,
      closing_soon_items: closingSoon7d.slice(0, 8).map((j) => ({
        id: j.id,
        slug: j.slug,
        title_en: j.title_en,
        last_date: j.last_date,
        live_url: `/jobs/${encodeURIComponent(j.slug)}`
      }))
    },
    folders
  };
}

const ALL_SYNC_PURGE_PATHS = [
  '/',
  '/index.html',
  '/api/public/home-feed',
  '/api/public/search-index',
  '/api/public/homepage-blocks',
  '/feed.xml',
  '/rss.xml',
  '/feed.json',
  '/sitemap.xml',
  '/jobs/',
  '/api/public/jobs-hub',
  '/api/public/jobs/bootstrap',
  '/api/public/jobs/list',
  '/jobs/teaching/',
  '/jobs/odisha-govt/',
  '/jobs/central-govt/',
  '/jobs/district-walkin/',
  '/jobs/private/',
  '/jobs/apprenticeships/',
  '/study-library/exams-results/',
  '/study-library/syllabus/',
  '/study-library/pyq/',
  '/study-library/notes/',
  '/utilities/',
  '/api/public/exams-hub',
  '/schemes/',
  '/api/public/scholarships-hub',
  '/api/public/schemes/bootstrap',
  '/api/public/schemes/list',
  '/updates/',
  '/current-affairs/',
  '/study-library/',
  '/study-materials/',
  '/api/public/study/bootstrap',
  '/guides/',
  '/api/public/guides',
  '/careers/',
  '/career-paths/',
  '/api/public/careers/bootstrap',
  '/api/public/careers/list',
  '/utilities/',
  '/api/public/odisha-hub',
  '/community/',
  '/sitemap.xml',
  '/api/public/search-index'
];

export async function purgeFullSiteCaches(request, extraPaths = [], ctx = null) {
  const mergedPaths = [...new Set([...ALL_SYNC_PURGE_PATHS, ...extraPaths])];
  const task = Promise.all([
    invalidateAllPublicCaches(request, mergedPaths).catch(() => {}),
    invalidateEdgePaths(request, mergedPaths).catch(() => {})
  ]);
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
  await task;
}

export async function syncAndPurgeJobPublish(request, env, slug = '', ctx = null) {
  const extra = slug ? [`/jobs/${encodeURIComponent(slug)}`] : [];
  await purgeFullSiteCaches(request, extra, ctx);
  const bg = Promise.all([
    env ? collectLiveSitemapData(env).catch(() => null) : Promise.resolve(null),
    env ? handlePublicSearchIndexApi(new Request('https://csodisha.com/api/public/search-index'), env).catch(() => null) : Promise.resolve(null)
  ]);
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(bg);
  else await bg;
}

export async function handleAdminContentSyncApi(request, env, actor, subAction, ctx = null) {
  const method = request.method;

  if (method === 'POST' && subAction === 'purge-jobs') {
    let body = {};
    try { body = await readJson(request, 10000); } catch { body = {}; }
    const slug = String(body.slug || '').trim();
    await syncAndPurgeJobPublish(request, env, slug, ctx);
    recordAdminAuditLog(env, request, actor, 'content_sync.purge_jobs', slug || 'all', {}, ctx);
    return json({ ok: true, purged: true, slug }, 200, { 'X-CSO-Cache-Purged': '1' });
  }

  if ((method === 'GET' || method === 'HEAD') && (!subAction || subAction === 'overview')) {
    const overview = await getAdminFullSiteOverview(env.DB);
    return json(overview);
  }

  if (method === 'POST' && (!subAction || subAction === 'sync')) {
    let body = {};
    try { body = await readJson(request, 20000); } catch { body = {}; }
    const folderKey = String(body.folder_key || 'all').trim();
    const syncRes = await syncWebsiteContentToD1(env.DB, { folder_key: folderKey });
    await purgeFullSiteCaches(request, [], ctx);
    recordAdminAuditLog(env, request, actor, 'content_sync.merge', folderKey, {
      inserted_total: syncRes.inserted_total,
      inserted_by_table: syncRes.inserted_by_table
    }, ctx);
    const overview = await getAdminFullSiteOverview(env.DB);
    return json({ ...syncRes, overview }, 200, { 'X-CSO-Cache-Purged': '1' });
  }

  if ((method === 'PATCH' || method === 'POST') && subAction === 'item') {
    const body = await readJson(request, 30000);
    const table = String(body.table || '').trim();
    const id = String(body.id || '').trim();
    if (!table || !id) throw validationError({ item: 'table and id are required' });

    const nowIso = new Date().toISOString();
    let liveUrl = '/';

    if (table === 'job_articles') {
      const row = await env.DB.prepare('SELECT id, slug, is_published, is_featured, title_en, title_or, last_date FROM job_articles WHERE id = ? OR slug = ? LIMIT 1').bind(id, id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Job notice not found');
      const nextPub = body.is_published !== undefined ? (body.is_published ? 1 : 0) : Number(row.is_published);
      const nextFeat = body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(row.is_featured);
      const nextTitleEn = body.title_en !== undefined ? String(body.title_en).trim() : row.title_en;
      const nextTitleOr = body.title_or !== undefined ? String(body.title_or).trim() : row.title_or;
      const nextLastDate = body.last_date !== undefined ? String(body.last_date).trim() : row.last_date;
      await env.DB.prepare('UPDATE job_articles SET is_published = ?, is_featured = ?, title_en = ?, title_or = ?, last_date = ?, updated_at = ? WHERE id = ?')
        .bind(nextPub, nextFeat, nextTitleEn, nextTitleOr, nextLastDate, nowIso, row.id).run();
      liveUrl = `/jobs/${encodeURIComponent(row.slug)}`;
    } else if (table === 'careers_articles') {
      const row = await env.DB.prepare('SELECT id, slug, status, featured, title_en, title_or, salary_band FROM careers_articles WHERE id = ? OR slug = ? LIMIT 1').bind(id, id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Career roadmap not found');
      const nextStatus = body.is_published !== undefined ? (body.is_published ? 'published' : 'draft') : (body.status || row.status);
      const nextFeat = body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(row.featured || 0);
      const nextTitleEn = body.title_en !== undefined ? String(body.title_en).trim() : row.title_en;
      const nextTitleOr = body.title_or !== undefined ? String(body.title_or).trim() : row.title_or;
      await env.DB.prepare('UPDATE careers_articles SET status = ?, featured = ?, title_en = ?, title_or = ?, updated_at = ? WHERE id = ?')
        .bind(nextStatus, nextFeat, nextTitleEn, nextTitleOr, nowIso, row.id).run();
      liveUrl = `/careers/?slug=${encodeURIComponent(row.slug)}`;
    } else if (table === 'scheme_articles') {
      const row = await env.DB.prepare('SELECT id, slug, is_published, is_featured, title_en, title_or, last_date FROM scheme_articles WHERE id = ? OR slug = ? LIMIT 1').bind(id, id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Scheme article not found');
      const nextPub = body.is_published !== undefined ? (body.is_published ? 1 : 0) : Number(row.is_published);
      const nextFeat = body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(row.is_featured);
      const nextTitleEn = body.title_en !== undefined ? String(body.title_en).trim() : row.title_en;
      const nextTitleOr = body.title_or !== undefined ? String(body.title_or).trim() : row.title_or;
      await env.DB.prepare('UPDATE scheme_articles SET is_published = ?, is_featured = ?, title_en = ?, title_or = ?, updated_at = ? WHERE id = ?')
        .bind(nextPub, nextFeat, nextTitleEn, nextTitleOr, nowIso, row.id).run();
      liveUrl = `/schemes/?slug=${encodeURIComponent(row.slug)}`;
    } else if (table === 'study_articles') {
      const row = await env.DB.prepare('SELECT id, slug, is_published, is_featured, title_en, title_or FROM study_articles WHERE id = ? OR slug = ? LIMIT 1').bind(id, id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Study resource not found');
      const nextPub = body.is_published !== undefined ? (body.is_published ? 1 : 0) : Number(row.is_published);
      const nextFeat = body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(row.is_featured);
      const nextTitleEn = body.title_en !== undefined ? String(body.title_en).trim() : row.title_en;
      const nextTitleOr = body.title_or !== undefined ? String(body.title_or).trim() : row.title_or;
      await env.DB.prepare('UPDATE study_articles SET is_published = ?, is_featured = ?, title_en = ?, title_or = ?, updated_at = ? WHERE id = ?')
        .bind(nextPub, nextFeat, nextTitleEn, nextTitleOr, nowIso, row.id).run();
      liveUrl = `/study-library/?slug=${encodeURIComponent(row.slug)}`;
    } else if (table === 'informative_guides') {
      const row = await env.DB.prepare('SELECT id, slug, status, is_pinned, title_en, title_or FROM informative_guides WHERE id = ? OR slug = ? LIMIT 1').bind(id, id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Guide not found');
      const nextStatus = body.is_published !== undefined ? (body.is_published ? 'published' : 'draft') : (body.status || row.status);
      const nextPin = body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(row.is_pinned || 0);
      const nextTitleEn = body.title_en !== undefined ? String(body.title_en).trim() : row.title_en;
      const nextTitleOr = body.title_or !== undefined ? String(body.title_or).trim() : row.title_or;
      await env.DB.prepare('UPDATE informative_guides SET status = ?, is_pinned = ?, title_en = ?, title_or = ?, updated_at = ? WHERE id = ?')
        .bind(nextStatus, nextPin, nextTitleEn, nextTitleOr, nowIso, row.id).run();
      liveUrl = `/guides/${encodeURIComponent(row.slug)}`;
    } else if (table === 'homepage_blocks') {
      const row = await env.DB.prepare('SELECT id, href, is_published, title_en, title_or FROM homepage_blocks WHERE id = ? LIMIT 1').bind(id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Homepage block not found');
      const nextPub = body.is_published !== undefined ? (body.is_published ? 1 : 0) : Number(row.is_published);
      const nextTitleEn = body.title_en !== undefined ? String(body.title_en).trim() : row.title_en;
      const nextTitleOr = body.title_or !== undefined ? String(body.title_or).trim() : row.title_or;
      await env.DB.prepare('UPDATE homepage_blocks SET is_published = ?, title_en = ?, title_or = ?, updated_at = ? WHERE id = ?')
        .bind(nextPub, nextTitleEn, nextTitleOr, nowIso, row.id).run();
      liveUrl = row.href || '/';
    } else if (table === 'cso_current_affairs') {
      const row = await env.DB.prepare('SELECT id, is_published, title_en, title_or FROM cso_current_affairs WHERE id = ? LIMIT 1').bind(id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Current affairs entry not found');
      const nextPub = body.is_published !== undefined ? (body.is_published ? 1 : 0) : Number(row.is_published ?? 1);
      const nextTitleEn = body.title_en !== undefined ? String(body.title_en).trim() : row.title_en;
      const nextTitleOr = body.title_or !== undefined ? String(body.title_or).trim() : row.title_or;
      await env.DB.prepare('UPDATE cso_current_affairs SET is_published = ?, title_en = ?, title_or = ? WHERE id = ?')
        .bind(nextPub, nextTitleEn, nextTitleOr, row.id).run();
      liveUrl = '/current-affairs/';
    } else if (table === 'community_posts') {
      const row = await env.DB.prepare('SELECT id, status, is_spotlight, title FROM community_posts WHERE id = ? LIMIT 1').bind(id).first();
      if (!row) throw new HttpError(404, 'NOT_FOUND', 'Community post not found');
      const nextStatus = body.is_published !== undefined ? (body.is_published ? 'published' : 'hidden') : row.status;
      const nextSpot = body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(row.is_spotlight || 0);
      await env.DB.prepare('UPDATE community_posts SET status = ?, is_spotlight = ? WHERE id = ?').bind(nextStatus, nextSpot, row.id).run();
      liveUrl = '/community/';
    } else if (table === 'support_tickets') {
      const nextStatus = body.is_published ? 'resolved' : 'open';
      await env.DB.prepare('UPDATE support_tickets SET status = ? WHERE id = ?').bind(nextStatus, id).run();
      liveUrl = '/support/';
    } else {
      throw validationError({ table: `Unsupported content table: ${table}` });
    }

    await purgeFullSiteCaches(request, [liveUrl], ctx);
    recordAdminAuditLog(env, request, actor, `content_sync.quick_edit.${table}`, id, { liveUrl }, ctx);
    return json({ ok: true, updated: true, table, id, live_url: liveUrl }, 200, { 'X-CSO-Cache-Purged': '1' });
  }

  throw new HttpError(404, 'NOT_FOUND', 'Unknown content-sync route');
}

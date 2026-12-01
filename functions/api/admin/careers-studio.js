/**
 * Admin Studio & Public Sync — Careers Studio API (v547 Overhaul)
 * Routes:
 *   GET/POST /api/admin/careers-studio & /api/admin/careers (requireAdmin -> HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/careers-live (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive Seed-If-Absent for 6 Core Odisha Qualification Pathways, $0 AI Batch Enrichment,
 * Brochure PDF-to-Post R2 Auto-Attach, 4s HEAD->GET Link Verification, Trash Restore/Empty & Edge Purge.
 */
import { requireAdmin } from './ai-providers.js';
import { ensureCareersHubSchema, sanitizeCareerSlug } from '../../_lib/careers-hub-v475.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';

const CAREERS_PURGE_PATHS = [
  '/careers/',
  '/careers/by-qualification/',
  '/api/public/careers-live',
  '/api/public/careers/list',
  '/api/public/careers/bootstrap',
  '/api/public/careers/qualification-paths',
  '/api/public/search-index',
  '/sitemap.xml',
  '/feed.xml',
  '/'
];

async function purgeCareersCaches(request, ctx, extraPaths = []) {
  try {
    const paths = extraPaths.length ? [...CAREERS_PURGE_PATHS, ...extraPaths] : CAREERS_PURGE_PATHS;
    await invalidateAllPublicCaches(request, paths, ctx);
  } catch {}
}

const CORE_ODISHA_PATHWAY_SEEDS = [
  {
    qual_level: '10th',
    stream_key: 'vocational',
    stream_label_en: 'ITI / Vocational Trade',
    stream_label_or: 'ITI / ବୃତ୍ତିମୂଳକ ଶିକ୍ଷା',
    stream_tags: ['any', 'vocational'],
    pathway_bucket: 'direct-roles',
    related_pillar: 'skills-craft',
    title_en: 'After 10th: ITI / Polytechnic Diploma (SCTEVT)',
    title_or: 'ଦଶମ ପରେ: ITI / ପଲିଟେକ୍ନିକ୍ ଡିପ୍ଲୋମା (SCTEVT)',
    summary_en: 'Hands-on technical trades (Electrician, Fitter, Welder, COPA) and 3-year SCTEVT Polytechnic Engineering Diplomas across Government ITIs and Polytechnics in Odisha with lateral B.Tech entry.',
    summary_or: 'ଓଡ଼ିଶାର ସରକାରୀ ITI ଓ ପଲିଟେକ୍ନିକ୍ କଲେଜରେ ଇଲେକ୍ଟ୍ରିସିଆନ୍, ଫିଟର୍, ୱେଲ୍ଡର୍ ଓ ୩-ବର୍ଷିଆ ଡିପ୍ଲୋମା ଇଞ୍ଜିନିୟରିଂ ପାଠ୍ୟକ୍ରମ।',
    ncrf_level: 'Level 4',
    duration_text: '2–3 Years',
    orsp_level: 'Level 6',
    salary_range: 'ORSP Level 6 (₹23,600–₹74,800) / ₹18,000–₹45,000 Private',
    admission_portal: 'SAMS Odisha (samsodisha.gov.in)',
    official_url: 'https://samsodisha.gov.in',
    top_odisha_institutes: 'Govt. ITI Cuttack, Govt. ITI Berhampur, Bose Cuttack, Govt. Polytechnic Bhubaneswar, World Skill Center Bhubaneswar',
    skills_tags: 'ITI, SCTEVT, Polytechnic, Diploma, Technician, NAPS Apprenticeship, Odisha',
    next_steps_en: [
      'Register online on SAMS Odisha (samsodisha.gov.in) during May–June ITI / Diploma admission cycle.',
      'Prepare Class 10th marksheet, Resident, Caste & Income certificates via Odisha e-District.',
      'Select top Govt. ITI trades or 3-year SCTEVT Polytechnic branches matching district preference.',
      'Apply for NAPS Apprenticeship (apprenticeshipindia.gov.in) or Odisha PSU/Railway Technician exams upon completion.'
    ],
    next_steps_or: [
      'ମେ–ଜୁନ୍ ମାସରେ SAMS ଓଡ଼ିଶା (samsodisha.gov.in) ପୋର୍ଟାଲରେ ଅନଲାଇନ୍ ଆବେଦନ କରନ୍ତୁ।',
      'ଦଶମ ମାର୍କସିଟ୍ ସହିତ e-District ରୁ ବାସିନ୍ଦା, ଜାତି ଓ ଆୟ ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।',
      'ସରକାରୀ ITI ଟ୍ରେଡ୍ କିମ୍ବା SCTEVT ପଲିଟେକ୍ନିକ୍ ଶାଖା ଚୟନ କରନ୍ତୁ।',
      'ପାଠ୍ୟକ୍ରମ ଶେଷ ପରେ NAPS ଅପ୍ରେଣ୍ଟିସ୍ କିମ୍ବା ରେଳବାଇ/PSU ଟେକ୍ନିସିଆନ୍ ପରୀକ୍ଷା ପାଇଁ ଆବେଦନ କରନ୍ତୁ।'
    ],
    cross_links: { jobs: '/jobs/apprenticeships/', exams: '/exam-updates/', schemes: '/schemes/scholarship-finder/', utilities: '/utilities/age-calculator', study: '/study-library/' },
    sort_order: 1
  },
  {
    qual_level: '12th',
    stream_key: 'science',
    stream_label_en: '+2 Science (PCM / PCB)',
    stream_label_or: '+୨ ବିଜ୍ଞାନ (PCM / PCB)',
    stream_tags: ['science', 'pcm', 'pcb'],
    pathway_bucket: 'higher-courses',
    related_pillar: 'higher-studies',
    title_en: 'After +2 Science: OJEE B.Tech / OUAT Agriculture / Nursing',
    title_or: '+୨ ବିଜ୍ଞାନ ପରେ: OJEE B.Tech / OUAT କୃଷି / ନର୍ସିଂ',
    summary_en: 'Premier Odisha engineering, agriculture, veterinary, pharmacy and B.Sc. Nursing tracks via JEE Main, OJEE, OUAT CEE and NEET UG counselling across Odisha state institutions.',
    summary_or: 'JEE Main, OJEE, OUAT ଓ NEET ମାଧ୍ୟମରେ ଓଡ଼ିଶାରେ B.Tech, କୃଷି ବିଜ୍ଞାନ, ଫାର୍ମାସୀ ଓ B.Sc. ନର୍ସିଂ ପାଠ୍ୟକ୍ରମ।',
    ncrf_level: 'Level 6',
    duration_text: '4 Years',
    orsp_level: 'Level 10',
    salary_range: 'ORSP Level 10 (₹44,900–₹1,42,400) / ₹4.5–₹18 LPA Private',
    admission_portal: 'OJEE (ojee.nic.in)',
    official_url: 'https://ojee.nic.in',
    top_odisha_institutes: 'NIT Rourkela, OUTR Bhubaneswar (CET), VSSUT Burla, OUAT Bhubaneswar, SCB Medical & Nursing Cuttack, AIIMS Bhubaneswar',
    skills_tags: 'OJEE, JEE Main, OUAT, B.Tech, Agriculture, B.Sc Nursing, PCM, PCB',
    next_steps_en: [
      'Appear for JEE Main (B.Tech), NEET UG (MBBS/BDS/AYUSH), OUAT CEE (Agriculture/BVSc) or OJEE (B.Pharm/B.CAT).',
      'Track OJEE & DMET Odisha counselling schedules on ojee.nic.in and dmetodisha.gov.in.',
      'Apply for Odisha State Scholarship Portal (scholarship.odisha.gov.in) Post-Matric & Gopabandhu Sikhya Sahayata.',
      'Build technical internships, NATS apprenticeship or GATE / OPSC AEE prep from 3rd year onwards.'
    ],
    next_steps_or: [
      'JEE Main, NEET UG, OUAT CEE କିମ୍ବା OJEE ପ୍ରବେଶିକା ପରୀକ୍ଷାରେ ଅଂଶଗ୍ରହଣ କରନ୍ତୁ।',
      'ojee.nic.in ଓ dmetodisha.gov.in ରେ କାଉନସେଲିଂ ସମୟସୂଚୀ ଯାଞ୍ଚ କରନ୍ତୁ।',
      'ଓଡ଼ିଶା ରାଜ୍ୟ ବୃତ୍ତି ପୋର୍ଟାଲରେ ପୋଷ୍ଟ-ମାଟ୍ରିକ୍ ବୃତ୍ତି ପାଇଁ ଆବେଦନ କରନ୍ତୁ।',
      'ତୃତୀୟ ବର୍ଷରୁ ଇଣ୍ଟର୍ନସିପ୍, NATS କିମ୍ବା GATE / OPSC AEE ପ୍ରସ୍ତୁତି ଆରମ୍ଭ କରନ୍ତୁ।'
    ],
    cross_links: { jobs: '/jobs/odisha-govt/', exams: '/exam-updates/exam-dates/', schemes: '/schemes/scholarship-finder/', utilities: '/utilities/cgpa-percentage-converter', study: '/study-library/notes/' },
    sort_order: 2
  },
  {
    qual_level: '12th',
    stream_key: 'arts',
    stream_label_en: '+2 Arts & Commerce',
    stream_label_or: '+୨ କଳା ଓ ବାଣିଜ୍ୟ',
    stream_tags: ['arts', 'commerce', 'any'],
    pathway_bucket: 'higher-courses',
    related_pillar: 'higher-studies',
    title_en: 'After +2 Arts & Commerce: SAMS +3 Honours & Integrated 4-Yr ITEP B.Ed',
    title_or: '+୨ କଳା ଓ ବାଣିଜ୍ୟ ପରେ: SAMS +3 ଅନର୍ସ ଓ ୪-ବର୍ଷିଆ ITEP B.Ed',
    summary_en: 'NEP 2020 4-Year Honours Degrees across Odisha universities via SAMS +3 plus NCTE 4-Year Integrated Teacher Education Programme (ITEP B.A./B.Sc./B.Com B.Ed) for teaching careers.',
    summary_or: 'SAMS +3 ମାଧ୍ୟମରେ NEP 2020 ୪-ବର୍ଷିଆ ଅନର୍ସ ଡିଗ୍ରୀ ଓ ଶିକ୍ଷକତା ପାଇଁ ୪-ବର୍ଷିଆ ITEP B.Ed ପାଠ୍ୟକ୍ରମ।',
    ncrf_level: 'Level 6',
    duration_text: '4 Years (NEP 2020 Hons)',
    orsp_level: 'Level 9',
    salary_range: 'ORSP Level 9 (₹35,400–₹1,12,400) for TGT/PGT & Govt Roles',
    admission_portal: 'SAMS Odisha (samsodisha.gov.in)',
    official_url: 'https://samsodisha.gov.in',
    top_odisha_institutes: 'Ravenshaw University Cuttack, Utkal University Bhubaneswar, RIE Bhubaneswar (NCERT), Ramadevi Women’s University, Gangadhar Meher University',
    skills_tags: 'SAMS +3, ITEP B.Ed, NCET, CUET, Honours, Teaching, Arts, Commerce',
    next_steps_en: [
      'Submit Common Application Form (CAF) on SAMS +3 portal (samsodisha.gov.in) after CHSE/CBSE +2 results.',
      'For teaching careers, register for NTA NCET for 4-Year Integrated ITEP B.Ed at RIE Bhubaneswar & Odisha colleges.',
      'Combine Honours subjects with Odisha GK, Odia language & Computer proficiency for future OPSC/OSSC/OSSSC exams.',
      'Qualify OTET / OSSTET / CTET during final year to become eligible for Odisha Govt TGT & OAVS recruitments.'
    ],
    next_steps_or: [
      '+୨ ଫଳାଫଳ ପରେ SAMS +3 ପୋର୍ଟାଲରେ Common Application Form (CAF) ପୂରଣ କରନ୍ତୁ।',
      'ଶିକ୍ଷକତା ପାଇଁ NTA NCET ମାଧ୍ୟମରେ ୪-ବର୍ଷିଆ ITEP B.Ed ପାଇଁ ଆବେଦନ କରନ୍ତୁ।',
      'ଅନର୍ସ ସହିତ ଓଡ଼ିଶା GK, ଓଡ଼ିଆ ଓ କମ୍ପ୍ୟୁଟର ଦକ୍ଷତା ଅଭ୍ୟାସ କରନ୍ତୁ।',
      'ଶେଷ ବର୍ଷରେ OTET / OSSTET / CTET ଉତ୍ତୀର୍ଣ୍ଣ ହୋଇ ସରକାରୀ ଶିକ୍ଷକ ନିଯୁକ୍ତି ପାଇଁ ପ୍ରସ୍ତୁତ ହୁଅନ୍ତୁ।'
    ],
    cross_links: { jobs: '/jobs/teaching/', exams: '/exam-updates/', schemes: '/schemes/scholarship-finder/', utilities: '/utilities/odisha-salary-calculator', study: '/study-library/syllabus/' },
    sort_order: 3
  },
  {
    qual_level: 'graduate',
    stream_key: 'any',
    stream_label_en: 'Any Graduate',
    stream_label_or: 'ଯେକୌଣସି ସ୍ନାତକ',
    stream_tags: ['any', 'arts', 'science', 'commerce'],
    pathway_bucket: 'public-service',
    related_pillar: 'public-impact',
    title_en: 'Graduate Civil & State Services: OPSC OAS / OSSC CGL / OSSSC',
    title_or: 'ସ୍ନାତକ ସରକାରୀ ସେବା: OPSC OAS / OSSC CGL / OSSSC',
    summary_en: 'Flagship Odisha Group A, B & C administrative, finance, police and district revenue officer pathways via OPSC OCS (OAS/OPS/OFS), OSSC Combined Graduate Level (CGL) and OSSSC CRE.',
    summary_or: 'OPSC OAS/OPS/OFS, OSSC CGL ଓ OSSSC CRE ମାଧ୍ୟମରେ ଓଡ଼ିଶା ସରକାରଙ୍କ ଗ୍ରୁପ୍ A, B ଓ C ଅଧିକାରୀ ନିଯୁକ୍ତି ପଥ।',
    ncrf_level: 'Level 6',
    duration_text: '12–18 Months Prep Cycle',
    orsp_level: 'Level 12',
    salary_range: 'ORSP Level 12 (₹56,100–₹1,77,500) for OAS; Level 9–10 for OSSC CGL',
    admission_portal: 'OPSC / OSSC / OSSSC Recruitment',
    official_url: 'https://www.opsc.gov.in',
    top_odisha_institutes: 'OPSC (opsc.gov.in), OSSC (ossc.gov.in), OSSSC (osssc.gov.in), Gopabandhu Academy of Administration Bhubaneswar',
    skills_tags: 'OPSC OAS, OSSC CGL, OSSSC, Civil Services, Odisha Govt, Group A, Group B',
    next_steps_en: [
      'Complete One-Time Registration (OTR) on opsc.gov.in, ossc.gov.in and osssc.gov.in with Aadhaar & Odia 10th proof.',
      'Download official OPSC OCS / OSSC CGL syllabus and previous 5 years PYQs from CSO Study Library.',
      'Build daily notes on Odisha History, Geography, Economy, Polity & Current Affairs alongside Prelims CSAT/Quant.',
      'Practice timed Mains answer writing (EN/ଓଡ଼ିଆ) and Computer Skill Test before final DV & interview.'
    ],
    next_steps_or: [
      'opsc.gov.in, ossc.gov.in ଓ osssc.gov.in ରେ One-Time Registration (OTR) ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।',
      'CSO ଅଧ୍ୟୟନ ପାଠାଗାରରୁ ସରକାରୀ ସିଲାବସ୍ ଓ ଗତ ୫ ବର୍ଷର PYQ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।',
      'ଓଡ଼ିଶା ଇତିହାସ, ଭୂଗୋଳ, ଅର୍ଥନୀତି ଓ ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ଉପରେ ଦୈନିକ ନୋଟ୍ସ ପ୍ରସ୍ତୁତ କରନ୍ତୁ।',
      'ମେନ୍ସ ଉତ୍ତର ଲେଖା ଓ କମ୍ପ୍ୟୁଟର ଦକ୍ଷତା ପରୀକ୍ଷା ଅଭ୍ୟାସ କରନ୍ତୁ।'
    ],
    cross_links: { jobs: '/jobs/odisha-govt/', exams: '/exam-updates/', schemes: '/schemes/', utilities: '/utilities/odisha-salary-calculator', study: '/study-library/pyqs/' },
    sort_order: 4
  },
  {
    qual_level: 'graduate',
    stream_key: 'commerce',
    stream_label_en: 'Graduate (Any / Engg / Commerce)',
    stream_label_or: 'ସ୍ନାତକ (ବାଣିଜ୍ୟ / ଇଞ୍ଜିନିୟରିଂ / ଯେକୌଣସି)',
    stream_tags: ['commerce', 'engineering', 'any'],
    pathway_bucket: 'public-service',
    related_pillar: 'growth',
    title_en: 'Banking, Regulatory & PSU Track: IBPS / SBI / RBI / GATE',
    title_or: 'ବ୍ୟାଙ୍କିଂ, ନିୟାମକ ଓ PSU ପଥ: IBPS / SBI / RBI / GATE',
    summary_en: 'National public-sector banking (IBPS PO/Clerk, SBI PO, RRB), regulatory bodies (RBI Grade B, NABARD, SEBI) and Maharatna PSU engineering roles (NALCO, MCL, NTPC, IOCL via GATE).',
    summary_or: 'IBPS PO/Clerk, SBI, RBI Grade B, NABARD ଓ GATE ମାଧ୍ୟମରେ NALCO, MCL, NTPC ପରି PSU ରେ ଚାକିରି ସୁଯୋଗ।',
    ncrf_level: 'Level 6',
    duration_text: '6–12 Months Prep Cycle',
    orsp_level: 'Level 10',
    salary_range: '₹52,000–₹1,45,000/month + Allowances (IBA Bipartite / PSU IDA)',
    admission_portal: 'NTA / CUET / JEE / NEET National Portal',
    official_url: 'https://www.ibps.in',
    top_odisha_institutes: 'IBPS (ibps.in), SBI Careers (sbi.co.in), RBI (rbi.org.in), NALCO Bhubaneswar, MCL Sambalpur, NTPC Talcher',
    skills_tags: 'IBPS PO, SBI PO, RBI Grade B, NABARD, GATE PSU, NALCO, Banking',
    next_steps_en: [
      'Track annual IBPS Calendar (ibps.in) for RRB, Clerk & PO notifications and GATE registration (gate2026).',
      'Master speed Quant, Reasoning, English & Banking/Financial Awareness with sectional mock tests.',
      'For Odisha RRB & Local Bank Officer posts, ensure Class 10th Odia proficiency certificate is ready.',
      'Use CSO Negative Marking Simulator to optimize Prelims accuracy under strict sectional cut-offs.'
    ],
    next_steps_or: [
      'ibps.in ରେ ବାର୍ଷିକ IBPS କ୍ୟାଲେଣ୍ଡର ଓ GATE ବିଜ୍ଞପ୍ତି ନିୟମିତ ଯାଞ୍ଚ କରନ୍ତୁ।',
      'ଗଣିତ, ଯୁକ୍ତି, ଇଂରାଜୀ ଓ ବ୍ୟାଙ୍କିଂ ସଚେତନତା ପାଇଁ ପ୍ରତିଦିନ ମକ୍ ଟେଷ୍ଟ ଦିଅନ୍ତୁ।',
      'ଓଡ଼ିଶା RRB ପଦବୀ ପାଇଁ ଦଶମ ଶ୍ରେଣୀ ଓଡ଼ିଆ ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।',
      'CSO ନେଗେଟିଭ୍ ମାର୍କିଂ ସିମୁଲେଟର୍ ବ୍ୟବହାର କରି ପ୍ରିଲିମ୍ସ ସଠିକତା ବଢ଼ାନ୍ତୁ।'
    ],
    cross_links: { jobs: '/jobs/central-govt/', exams: '/exam-updates/exam-dates/', schemes: '/schemes/', utilities: '/utilities/negative-marking-calculator', study: '/study-library/current-affairs/' },
    sort_order: 5
  },
  {
    qual_level: 'graduate',
    stream_key: 'engineering',
    stream_label_en: 'IT, Tech & Skill Builders',
    stream_label_or: 'ଆଇଟି, ପ୍ରଯୁକ୍ତି ଓ ଦକ୍ଷତା ବିକାଶ',
    stream_tags: ['engineering', 'any', 'vocational'],
    pathway_bucket: 'skills-freelance',
    related_pillar: 'entrepreneurship',
    title_en: 'Odisha IT, GCC & Skill Mastery: OSDA / NIELIT / Startup Odisha',
    title_or: 'ଓଡ଼ିଶା IT, GCC ଓ ଦକ୍ଷତା ବିକାଶ: OSDA / NIELIT / Startup Odisha',
    summary_en: 'High-growth Bhubaneswar IT Parks, Global Capability Centres (GCCs), World Skill Center finishing courses, NIELIT O/A Level certifications, and Startup Odisha MSME entrepreneurship grants.',
    summary_or: 'ଭୁବନେଶ୍ୱର IT ପାର୍କ, ୱାର୍ଲ୍ଡ ସ୍କିଲ୍ ସେଣ୍ଟର୍, NIELIT ସାର୍ଟିଫିକେଟ୍ ଓ Startup Odisha ମାଧ୍ୟମରେ ପ୍ରଯୁକ୍ତି ଓ ଉଦ୍ୟମିତା ପଥ।',
    ncrf_level: 'Level 5.5',
    duration_text: '6–12 Months',
    orsp_level: '',
    salary_range: '₹3.6–₹16 LPA (IT/GCC) · Up to ₹20L Startup Odisha Seed Support',
    admission_portal: 'World Skill Center / OSDA (worldskillcenter.org)',
    official_url: 'https://worldskillcenter.org',
    top_odisha_institutes: 'World Skill Center Bhubaneswar, IIIT Bhubaneswar, STPI Bhubaneswar, NIELIT Bhubaneswar, O-Hub Startup Odisha',
    skills_tags: 'World Skill Center, OSDA, NIELIT, Startup Odisha, IT Jobs, Cloud, AI, Freelancing',
    next_steps_en: [
      'Explore finishing school & advanced automation/cloud courses at World Skill Center (worldskillcenter.org).',
      'Build 2–3 verified GitHub/portfolio projects targeting Bhubaneswar IT/GCC recruiters (TCS, Infosys, Deloitte, IBM, PWC).',
      'Register DPIIT & Startup Odisha (startupodisha.gov.in) if launching a tech/MSME venture for seed assistance.',
      'Generate a clean ATS-friendly resume using CSO Odisha Resume Maker and apply on direct company career portals.'
    ],
    next_steps_or: [
      'ୱାର୍ଲ୍ଡ ସ୍କିଲ୍ ସେଣ୍ଟର୍ (worldskillcenter.org) ରେ ଆଧୁନିକ ପ୍ରଯୁକ୍ତି ପାଠ୍ୟକ୍ରମ ଦେଖନ୍ତୁ।',
      'ଭୁବନେଶ୍ୱର IT/GCC କମ୍ପାନୀ ପାଇଁ ୨–୩ଟି ପ୍ରକୃତ ପ୍ରୋଜେକ୍ଟ ପୋର୍ଟଫୋଲିଓ ପ୍ରସ୍ତୁତ କରନ୍ତୁ।',
      'ନୂତନ ଉଦ୍ୟୋଗ ପାଇଁ Startup Odisha (startupodisha.gov.in) ରେ ପଞ୍ଜୀକରଣ କରନ୍ତୁ।',
      'CSO ରିଜ୍ୟୁମ୍ ମେକର୍ ବ୍ୟବହାର କରି ପ୍ରଫେସନାଲ୍ ବାୟୋଡାଟା ତିଆରି କରନ୍ତୁ।'
    ],
    cross_links: { jobs: '/jobs/private/', exams: '/exam-updates/', schemes: '/schemes/?domain=skill-startup-msme', utilities: '/utilities/resume-maker', study: '/study-library/notes/' },
    sort_order: 6
  }
];

function inferOdishaCareerDefaults(item) {
  const hay = `${item.title_en || ''} ${item.summary_en || ''} ${item.slug || ''}`.toLowerCase();
  if (/opsc|oas|ocs|civil\s*service|ossc|osssc|ri\b|ari\b|amin|police|si\b|aso|ombc|state\s*govt/.test(hay)) {
    const isOpsc = /opsc|oas|ocs|civil\s*service|aso/.test(hay);
    return {
      forceGrad: true,
      qualification_tier: 'graduate',
      pillar_slug: 'public-impact',
      ncrf_level: 'Level 6',
      duration_text: '12–18 Months Prep Cycle',
      orsp_level: isOpsc ? 'Level 12' : 'Level 9',
      salary_range: isOpsc ? 'ORSP Level 12 (₹56,100–₹1,77,500)' : 'ORSP Level 9 (₹35,400–₹1,12,400)',
      admission_portal: 'OPSC / OSSC / OSSSC Recruitment',
      official_url: isOpsc ? 'https://www.opsc.gov.in' : (/osssc/.test(hay) ? 'https://www.osssc.gov.in' : 'https://www.ossc.gov.in'),
      top_odisha_institutes: 'OPSC (opsc.gov.in), OSSC (ossc.gov.in), OSSSC (osssc.gov.in), Gopabandhu Academy of Administration Bhubaneswar',
      skills_tags: 'OPSC, OSSC, OSSSC, Odisha Govt, Civil Services, General Studies, Odia',
      next_steps_en: [
        'Complete One-Time Registration (OTR) on opsc.gov.in / ossc.gov.in / osssc.gov.in.',
        'Download official Odisha exam syllabus and last 5 years PYQ papers from CSO Study Library.',
        'Prepare Odisha GK, Current Affairs, Odia language & Quantitative Reasoning daily.',
        'Verify age cutoff & category reservation certificates (SEBC/SC/ST) via Odisha e-District.'
      ],
      next_steps_or: [
        'opsc.gov.in / ossc.gov.in / osssc.gov.in ରେ One-Time Registration (OTR) ପୂରଣ କରନ୍ତୁ।',
        'CSO ଅଧ୍ୟୟନ ପାଠାଗାରରୁ ସିଲାବସ୍ ଓ ଗତ ୫ ବର୍ଷର PYQ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।',
        'ଓଡ଼ିଶା GK, ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ, ଓଡ଼ିଆ ଓ ଗଣିତ ଦୈନିକ ଅଭ୍ୟାସ କରନ୍ତୁ।',
        'e-District ରୁ ଜାତି ଓ ବାସିନ୍ଦା ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।'
      ],
      cross_links: { jobs: '/jobs/odisha-govt/', exams: '/exam-updates/', schemes: '/schemes/', utilities: '/utilities/odisha-salary-calculator', study: '/study-library/pyqs/' }
    };
  }
  if (/bank|ibps|sbi|rbi|nabard|insurance|lic|gate|psu|ssc|rail|rrb|upsc/.test(hay)) {
    return {
      forceGrad: true,
      qualification_tier: 'graduate',
      pillar_slug: 'growth',
      ncrf_level: 'Level 6',
      duration_text: '6–12 Months Prep Cycle',
      orsp_level: 'Level 10',
      salary_range: '₹48,000–₹1,45,000/month (Central / IBA / PSU Scale)',
      admission_portal: 'NTA / CUET / JEE / NEET National Portal',
      official_url: /ibps|bank/.test(hay) ? 'https://www.ibps.in' : (/upsc/.test(hay) ? 'https://upsc.gov.in' : 'https://ssc.gov.in'),
      top_odisha_institutes: 'IBPS (ibps.in), SBI Careers, RBI, NALCO Bhubaneswar, MCL Sambalpur, NTPC Odisha',
      skills_tags: 'Banking, IBPS, SBI, SSC, GATE, PSU, Quantitative Aptitude, Reasoning',
      next_steps_en: [
        'Check official 2026 IBPS / SSC / UPSC / GATE exam calendar and eligibility criteria.',
        'Practice speed Quant, Reasoning, English & Financial/General Awareness sectional mocks.',
        'Use CSO Negative Marking Simulator to minimize penalty losses in Prelims.',
        'Keep Class 10th Odia certificate & graduation marksheet ready for Document Verification.'
      ],
      next_steps_or: [
        '୨୦୨୬ IBPS / SSC / UPSC / GATE ପରୀକ୍ଷା କ୍ୟାଲେଣ୍ଡର ଓ ଯୋଗ୍ୟତା ଯାଞ୍ଚ କରନ୍ତୁ।',
        'ଗଣିତ, ଯୁକ୍ତି, ଇଂରାଜୀ ଓ ସାଧାରଣ ଜ୍ଞାନ ପାଇଁ ନିୟମିତ ମକ୍ ଟେଷ୍ଟ ଦିଅନ୍ତୁ।',
        'CSO ନେଗେଟିଭ୍ ମାର୍କିଂ ସିମୁଲେଟର୍ ବ୍ୟବହାର କରି ସଠିକତା ବଢ଼ାନ୍ତୁ।',
        'ଡକ୍ୟୁମେଣ୍ଟ ଯାଞ୍ଚ ପାଇଁ ଦଶମ ଓଡ଼ିଆ ଓ ସ୍ନାତକ ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।'
      ],
      cross_links: { jobs: '/jobs/central-govt/', exams: '/exam-updates/exam-dates/', schemes: '/schemes/', utilities: '/utilities/negative-marking-calculator', study: '/study-library/current-affairs/' }
    };
  }
  if (/teach|b\.?ed|itep|otet|osstet|ctet|oav|ssb|lecturer|professor/.test(hay)) {
    return {
      forceGrad: true,
      qualification_tier: 'graduate',
      pillar_slug: 'higher-studies',
      ncrf_level: 'Level 6',
      duration_text: '2–4 Years (B.Ed / ITEP)',
      orsp_level: 'Level 9',
      salary_range: 'ORSP Level 9 (₹35,400–₹1,12,400) to Level 10 (₹44,900–₹1,42,400)',
      admission_portal: 'SAMS Odisha (samsodisha.gov.in)',
      official_url: 'https://samsodisha.gov.in',
      top_odisha_institutes: 'RIE Bhubaneswar (NCERT), Ravenshaw University, Utkal University, RNIASE Cuttack, SSB Odisha',
      skills_tags: 'Teaching, ITEP B.Ed, OTET, OSSTET, OAVS, SSB Odisha, Pedagogy',
      next_steps_en: [
        'Apply via SAMS Odisha B.Ed / NTA NCET (4-Year ITEP) during the admission window.',
        'Prepare Pedagogy, Odia, English & Subject Content for OTET / OSSTET / CTET.',
        'Track OAVS, SSD & Odisha Govt TGT/PGT recruitment drives on CSOdisha Jobs.',
        'Keep NCTE recognition verification & academic marksheets archived in DigiLocker.'
      ],
      next_steps_or: [
        'SAMS ଓଡ଼ିଶା B.Ed କିମ୍ବା NTA NCET (ITEP) ମାଧ୍ୟମରେ ନାମଲେଖା ଆବେଦନ କରନ୍ତୁ।',
        'OTET / OSSTET / CTET ପାଇଁ ଶିକ୍ଷାଦାନ ପଦ୍ଧତି ଓ ବିଷୟଗତ ପ୍ରସ୍ତୁତି କରନ୍ତୁ।',
        'CSOdisha ଚାକିରି ବିଭାଗରେ OAVS ଓ ସରକାରୀ ଶିକ୍ଷକ ନିଯୁକ୍ତି ଟ୍ରାକ୍ କରନ୍ତୁ।',
        'ସମସ୍ତ ଶିକ୍ଷାଗତ ପ୍ରମାଣପତ୍ର DigiLocker ରେ ସୁରକ୍ଷିତ ରଖନ୍ତୁ।'
      ],
      cross_links: { jobs: '/jobs/teaching/', exams: '/exam-updates/', schemes: '/schemes/scholarship-finder/', utilities: '/utilities/odisha-salary-calculator', study: '/study-library/syllabus/' }
    };
  }
  if (/startup|freelanc|msme|business|entrepreneur|it\b|software|coding|cloud|ai\b|gcc|skill|world\s*skill|nielit|osda/.test(hay)) {
    return {
      forceGrad: false,
      qualification_tier: 'graduate',
      pillar_slug: /startup|freelanc|msme|business|entrepreneur/.test(hay) ? 'entrepreneurship' : 'skills-craft',
      ncrf_level: 'Level 5.5',
      duration_text: '6–12 Months Skill Track',
      orsp_level: '',
      salary_range: '₹3.6–₹16 LPA (IT/GCC) · Startup Odisha Seed Support',
      admission_portal: 'World Skill Center / OSDA (worldskillcenter.org)',
      official_url: /startup|msme/.test(hay) ? 'https://startupodisha.gov.in' : 'https://worldskillcenter.org',
      top_odisha_institutes: 'World Skill Center Bhubaneswar, IIIT Bhubaneswar, STPI Bhubaneswar, NIELIT Bhubaneswar, O-Hub Startup Odisha',
      skills_tags: 'OSDA, World Skill Center, Startup Odisha, IT, Cloud, AI, Digital Skills',
      next_steps_en: [
        'Enroll in industry-certified finishing programs via World Skill Center / OSDA or NIELIT Bhubaneswar.',
        'Build a verified project portfolio and ATS-ready resume using CSO Odisha Resume Maker.',
        'Explore Startup Odisha (startupodisha.gov.in) & PMEGP MSME subsidies for new ventures.',
        'Apply directly on Bhubaneswar IT Park / GCC company portals with zero placement fee.'
      ],
      next_steps_or: [
        'World Skill Center / OSDA କିମ୍ବା NIELIT ଭୁବନେଶ୍ୱରରେ ଦକ୍ଷତା ପାଠ୍ୟକ୍ରମରେ ଯୋଗ ଦିଅନ୍ତୁ।',
        'CSO ରିଜ୍ୟୁମ୍ ମେକର୍ ବ୍ୟବହାର କରି ପ୍ରଫେସନାଲ୍ ପୋର୍ଟଫୋଲିଓ ଓ ବାୟୋଡାଟା ପ୍ରସ୍ତୁତ କରନ୍ତୁ।',
        'ନୂତନ ଉଦ୍ୟୋଗ ପାଇଁ Startup Odisha ଓ MSME ସହାୟତା ଯାଞ୍ଚ କରନ୍ତୁ।',
        'ଭୁବନେଶ୍ୱର IT ପାର୍କ / GCC କମ୍ପାନୀ ପୋର୍ଟାଲରେ ସିଧାସଳଖ ଆବେଦନ କରନ୍ତୁ।'
      ],
      cross_links: { jobs: '/jobs/private/', exams: '/exam-updates/', schemes: '/schemes/?domain=skill-startup-msme', utilities: '/utilities/resume-maker', study: '/study-library/notes/' }
    };
  }
  if (/iti|polytechnic|diploma|apprentice|naps|nats|sctevt|10th/.test(hay)) {
    return {
      forceGrad: false,
      qualification_tier: /diploma|polytechnic/.test(hay) ? 'diploma' : '10th',
      pillar_slug: 'skills-craft',
      ncrf_level: 'Level 4',
      duration_text: '2–3 Years',
      orsp_level: 'Level 6',
      salary_range: 'ORSP Level 6 (₹23,600–₹74,800) / ₹18,000–₹42,000 Industry',
      admission_portal: 'SAMS Odisha (samsodisha.gov.in)',
      official_url: 'https://samsodisha.gov.in',
      top_odisha_institutes: 'Govt. ITI Cuttack, BOSE Cuttack, Govt. Polytechnic Bhubaneswar, World Skill Center Bhubaneswar',
      skills_tags: 'ITI, SCTEVT, Polytechnic, Diploma, NAPS, NATS, Odisha Technical',
      next_steps_en: [
        'Submit online application on SAMS Odisha (samsodisha.gov.in) for Govt. ITI or Polytechnic admission.',
        'Keep Class 10th marksheet and e-District Resident/Caste/Income certificates ready.',
        'Register on apprenticeshipindia.gov.in (NAPS) or nats.education.gov.in (NATS) for paid industrial training.',
        'Target Railway Technician, OPTCL/OHPC Junior Engineer & PSU trade vacancies.'
      ],
      next_steps_or: [
        'SAMS ଓଡ଼ିଶା ପୋର୍ଟାଲରେ ସରକାରୀ ITI କିମ୍ବା ପଲିଟେକ୍ନିକ୍ ପାଇଁ ଆବେଦନ କରନ୍ତୁ।',
        'ଦଶମ ମାର୍କସିଟ୍ ଓ e-District ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।',
        'NAPS କିମ୍ବା NATS ପୋର୍ଟାଲରେ ଅପ୍ରେଣ୍ଟିସ୍ ତାଲିମ ପାଇଁ ପଞ୍ଜୀକରଣ କରନ୍ତୁ।',
        'ରେଳବାଇ, OPTCL/OHPC ଓ PSU ଟେକ୍ନିସିଆନ୍ ନିଯୁକ୍ତି ପାଇଁ ପ୍ରସ୍ତୁତି କରନ୍ତୁ।'
      ],
      cross_links: { jobs: '/jobs/apprenticeships/', exams: '/exam-updates/', schemes: '/schemes/scholarship-finder/', utilities: '/utilities/age-calculator', study: '/study-library/' }
    };
  }
  if (/ojee|jee|neet|ouat|nursing|medical|b\.?tech|engineering|agriculture|science|\+2/.test(hay)) {
    return {
      forceGrad: false,
      qualification_tier: '12th',
      pillar_slug: 'higher-studies',
      ncrf_level: 'Level 6',
      duration_text: '3–4 Years',
      orsp_level: 'Level 10',
      salary_range: 'ORSP Level 10 (₹44,900–₹1,42,400) / ₹4.5–₹16 LPA',
      admission_portal: /ouat/.test(hay) ? 'OUAT Bhubaneswar (ouat.ac.in)' : 'OJEE (ojee.nic.in)',
      official_url: /ouat/.test(hay) ? 'https://ouat.ac.in' : 'https://ojee.nic.in',
      top_odisha_institutes: 'NIT Rourkela, OUTR Bhubaneswar, VSSUT Burla, OUAT Bhubaneswar, SCB Medical College Cuttack, AIIMS Bhubaneswar',
      skills_tags: 'OJEE, OUAT, JEE Main, NEET, B.Tech, Nursing, Higher Studies Odisha',
      next_steps_en: [
        'Register for JEE Main, OJEE, OUAT CEE or NEET UG within the official 2026 schedule.',
        'Participate in OJEE / SAMS Odisha centralized web counselling with verified rank card.',
        'Apply for Odisha State Post-Matric & Medhabruti scholarships at scholarship.odisha.gov.in.',
        'Explore campus placements, NATS apprenticeships or GATE / OPSC technical exams in final year.'
      ],
      next_steps_or: [
        'JEE Main, OJEE, OUAT CEE କିମ୍ବା NEET UG ପାଇଁ ନିର୍ଦ୍ଧାରିତ ସମୟରେ ଆବେଦନ କରନ୍ତୁ।',
        'OJEE / SAMS ଓଡ଼ିଶା କାଉନସେଲିଂରେ ଅଂଶଗ୍ରହଣ କରନ୍ତୁ।',
        'scholarship.odisha.gov.in ରେ ରାଜ୍ୟ ବୃତ୍ତି ଓ ମେଧାବୃତ୍ତି ପାଇଁ ଆବେଦନ କରନ୍ତୁ।',
        'ଶେଷ ବର୍ଷରେ କ୍ୟାମ୍ପସ୍ ପ୍ଲେସମେଣ୍ଟ, NATS କିମ୍ବା GATE / OPSC ପରୀକ୍ଷା ପାଇଁ ପ୍ରସ୍ତୁତ ହୁଅନ୍ତୁ।'
      ],
      cross_links: { jobs: '/jobs/odisha-govt/', exams: '/exam-updates/exam-dates/', schemes: '/schemes/scholarship-finder/', utilities: '/utilities/cgpa-percentage-converter', study: '/study-library/notes/' }
    };
  }
  return {
    forceGrad: false,
    qualification_tier: 'graduate',
    pillar_slug: 'growth',
    ncrf_level: 'Level 5.5',
    duration_text: '6–12 Months',
    orsp_level: 'Level 7',
    salary_range: 'ORSP Level 7 (₹25,500–₹81,100) / ₹3.5–₹10 LPA',
    admission_portal: 'SAMS Odisha (samsodisha.gov.in)',
    official_url: 'https://samsodisha.gov.in',
    top_odisha_institutes: 'Utkal University, Ravenshaw University, OUAT Bhubaneswar, World Skill Center Bhubaneswar',
    skills_tags: 'Odisha Careers, NCrF, Skill Development, Government & Private Jobs',
    next_steps_en: [
      'Check official 2026 qualification, age & stream eligibility requirements on the Odisha portal.',
      'Download curated bilingual notes & previous year papers from CSO Study Library.',
      'Check Odisha State Scholarship eligibility & prepare e-District certificates early.',
      'Track matching active recruitment openings & exam dates on CSOdisha.'
    ],
    next_steps_or: [
      'ଓଡ଼ିଶା ସରକାରୀ ପୋର୍ଟାଲରେ ୨୦୨୬ ଯୋଗ୍ୟତା ଓ ବୟସ ସୀମା ଯାଞ୍ଚ କରନ୍ତୁ।',
      'CSO ଅଧ୍ୟୟନ ପାଠାଗାରରୁ ଦ୍ୱିଭାଷୀ ନୋଟ୍ସ ଓ PYQ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।',
      'ଓଡ଼ିଶା ରାଜ୍ୟ ବୃତ୍ତି ଯୋଗ୍ୟତା ଯାଞ୍ଚ କରନ୍ତୁ ଓ e-District ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।',
      'CSOdisha ରେ ସକ୍ରିୟ ନିଯୁକ୍ତି ଓ ପରୀକ୍ଷା ତାରିଖ ଟ୍ରାକ୍ କରନ୍ତୁ।'
    ],
    cross_links: { jobs: '/jobs/', exams: '/exam-updates/', schemes: '/schemes/scholarship-finder/', utilities: '/utilities/age-calculator', study: '/study-library/' }
  };
}

async function seedCoreOdishaPathwaysIfEmpty(db) {
  try {
    const cnt = await safeFirst(db, 'SELECT COUNT(*) AS n FROM career_qualification_paths');
    if (Number((cnt && cnt.n) || 0) > 0) return;
    const nowIso = new Date().toISOString();
    for (const s of CORE_ODISHA_PATHWAY_SEEDS) {
      const ins = await db.prepare(`
        INSERT INTO career_qualification_paths (
          qual_level, stream_key, stream_label_en, stream_label_or, pathway_bucket,
          title_en, title_or, summary_en, summary_or, next_steps_en, next_steps_or,
          skills_tags, related_pillar, job_qual_filter, sort_order, status, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
      `).bind(
        s.qual_level, s.stream_key, s.stream_label_en, s.stream_label_or, s.pathway_bucket,
        s.title_en, s.title_or, s.summary_en, s.summary_or, s.next_steps_en.join('\n'), s.next_steps_or.join('\n'),
        s.skills_tags, s.related_pillar, s.qual_level, s.sort_order, nowIso
      ).run();
      const pid = Number(ins?.meta?.last_row_id || 0);
      if (pid) {
        await db.prepare(`
          INSERT OR IGNORE INTO career_studio_meta (
            item_key, item_kind, qualification_tier, stream_tags_json, pillar_slug, pathway_group,
            ncrf_level, duration_text, salary_range, orsp_level, admission_portal, official_url,
            brochure_pdf_url, top_odisha_institutes, next_steps_en_json, next_steps_or_json,
            progression_ids_json, cross_links_json, is_pinned, is_enabled, verified_gov, deleted_at, updated_at
          ) VALUES (?, 'pathway', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, '[]', ?, 0, 1, 1, '', ?)
        `).bind(
          `path:${pid}`, s.qual_level, JSON.stringify(s.stream_tags), s.related_pillar, s.pathway_bucket,
          s.ncrf_level, s.duration_text, s.salary_range, s.orsp_level, s.admission_portal, s.official_url,
          s.top_odisha_institutes, JSON.stringify(s.next_steps_en), JSON.stringify(s.next_steps_or),
          JSON.stringify(s.cross_links), nowIso
        ).run().catch(() => {});
      }
    }
  } catch {}
}

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const PUBLIC_SWR_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

function json(data, status = 200, headers = NO_STORE_HEADERS) {
  return new Response(JSON.stringify(data), { status, headers });
}

const VERIFIED_GOV_RE = /^https?:\/\/([^/]+\.)?(gov\.in|nic\.in|ac\.in|org\.in|samsodisha\.gov\.in|ojee\.nic\.in|worldskillcenter\.org|apprenticeshipindia\.gov\.in|nats\.education\.gov\.in)(\/|$)/i;

const DEFAULT_PORTAL_CONFIG = {
  default_explorer_tab: 'by-qualification',
  show_qualification_chips: true,
  show_stream_chips: true,
  show_featured_rail: true,
  show_jobs_crosslinks: true,
  show_scholarships_crosslinks: true,
  show_utilities_crosslinks: true,
  explore_formats: [
    { key: 'by-qualification', label_en: 'Career by Qualification — What Can I Be?', label_or: 'ଯୋଗ୍ୟତା ଅନୁଯାୟୀ କ୍ୟାରିୟର୍', href: '/careers/by-qualification/', icon: '🧭', enabled: true, sort_order: 1 },
    { key: 'all', label_en: 'All Career Insights', label_or: 'ସମସ୍ତ କ୍ୟାରିୟର୍ ପରାମର୍ଶ', href: '/careers/', icon: '✨', enabled: true, sort_order: 2 },
    { key: 'update', label_en: 'Career Updates & Trends', label_or: 'କ୍ୟାରିୟର୍ ଅପଡେଟ୍ ଓ ଟ୍ରେଣ୍ଡ', href: '/careers/?format=update', icon: '📈', enabled: true, sort_order: 3 },
    { key: 'guide', label_en: 'Lifelong Guides & Essays', label_or: 'ଦୀର୍ଘକାଳୀନ ଗାଇଡ୍ ଓ ପ୍ରବନ୍ଧ', href: '/careers/?format=guide', icon: '📖', enabled: true, sort_order: 4 }
  ],
  pursuit_pillars: [
    { slug: 'discovery', label_en: 'Self-Discovery & Direction', label_or: 'ଆତ୍ମ-ଅନ୍ୱେଷଣ ଓ ଦିଗ', icon: '🔍', enabled: true, sort_order: 1 },
    { slug: 'skills-craft', label_en: 'Skills, Tech & Creative Craft', label_or: 'ଦକ୍ଷତା, ପ୍ରଯୁକ୍ତି ଓ ସୃଜନଶୀଳ କଳା', icon: '🛠️', enabled: true, sort_order: 2 },
    { slug: 'higher-studies', label_en: 'Higher Studies & Research', label_or: 'ଉଚ୍ଚ ଶିକ୍ଷା ଓ ଗବେଷଣା', icon: '🎓', enabled: true, sort_order: 3 },
    { slug: 'entrepreneurship', label_en: 'Entrepreneurship & Freelancing', label_or: 'ଉଦ୍ୟମିତା ଓ ଫ୍ରିଲାନ୍ସିଂ', icon: '🚀', enabled: true, sort_order: 4 },
    { slug: 'public-impact', label_en: 'Public Service & Social Impact', label_or: 'ଜନସେବା ଓ ସାମାଜିକ ପ୍ରଭାବ', icon: '🏛️', enabled: true, sort_order: 5 },
    { slug: 'growth', label_en: 'Professional Growth & Life Skills', label_or: 'ବୃତ୍ତିଗତ ବିକାଶ ଓ ଜୀବନ ଦକ୍ଷତା', icon: '🌱', enabled: true, sort_order: 6 }
  ],
  qualification_tiers: [
    { key: '10th', label_en: 'Class 10th', label_or: 'ଦଶମ ଶ୍ରେଣୀ', enabled: true },
    { key: '12th', label_en: '+2 / Higher Secondary', label_or: '+୨ / ଉଚ୍ଚ ମାଧ୍ୟମିକ', enabled: true },
    { key: 'iti', label_en: 'ITI / Vocational', label_or: 'ITI / ବୃତ୍ତିମୂଳକ', enabled: true },
    { key: 'diploma', label_en: 'Polytechnic Diploma', label_or: 'ପଲିଟେକ୍ନିକ୍ ଡିପ୍ଲୋମା', enabled: true },
    { key: 'graduate', label_en: 'Graduate', label_or: 'ସ୍ନାତକ', enabled: true },
    { key: 'postgraduate', label_en: 'Postgraduate & Research', label_or: 'ସ୍ନାତକୋତ୍ତର ଓ ଗବେଷଣା', enabled: true }
  ]
};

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

function parseJson(raw, fallback) {
  if (raw && typeof raw === 'object') return raw;
  try {
    const v = JSON.parse(raw || '');
    return v != null ? v : fallback;
  } catch {
    return fallback;
  }
}

function splitSteps(raw) {
  if (Array.isArray(raw)) return raw.map((x) => String(x || '').trim()).filter(Boolean);
  return String(raw || '').split(/\r?\n|;\s*/).map((x) => x.trim()).filter(Boolean);
}

async function ensureCareersStudioSchema(db) {
  await ensureCareersHubSchema(db);
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS career_studio_meta (
      item_key TEXT PRIMARY KEY,
      item_kind TEXT NOT NULL,
      qualification_tier TEXT DEFAULT '',
      stream_tags_json TEXT DEFAULT '[]',
      pillar_slug TEXT DEFAULT '',
      pathway_group TEXT DEFAULT '',
      ncrf_level TEXT DEFAULT '',
      duration_text TEXT DEFAULT '',
      salary_range TEXT DEFAULT '',
      orsp_level TEXT DEFAULT '',
      admission_portal TEXT DEFAULT '',
      official_url TEXT DEFAULT '',
      brochure_pdf_url TEXT DEFAULT '',
      top_odisha_institutes TEXT DEFAULT '',
      next_steps_en_json TEXT DEFAULT '[]',
      next_steps_or_json TEXT DEFAULT '[]',
      progression_ids_json TEXT DEFAULT '[]',
      cross_links_json TEXT DEFAULT '{}',
      is_pinned INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      publish_at TEXT DEFAULT '',
      expire_at TEXT DEFAULT '',
      verified_gov INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS career_revisions (
      id TEXT PRIMARY KEY,
      item_key TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS careers_portal_config (
      config_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);
  await seedCoreOdishaPathwaysIfEmpty(db);
}

async function saveCareerRevision(db, itemKey, label, snapshot) {
  const revId = `crev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO career_revisions (id, item_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(revId, String(itemKey), label, JSON.stringify(snapshot || {}), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM career_revisions
    WHERE item_key = ? AND id NOT IN (
      SELECT id FROM career_revisions WHERE item_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(itemKey), String(itemKey)).run().catch(() => {});
}

function computeSeoScore(item) {
  let pts = 0;
  if (String(item.title_en || '').trim().length >= 8) pts += 20;
  if (String(item.title_or || '').trim().length >= 3) pts += 15;
  if (String(item.summary_en || '').trim().length >= 35) pts += 15;
  if (String(item.summary_or || '').trim().length >= 10 || (item.next_steps_or_list && item.next_steps_or_list.length > 0)) pts += 15;
  if ((item.next_steps_en_list && item.next_steps_en_list.length > 0) || String(item.body_en || '').trim().length >= 80) pts += 15;
  if (String(item.pillar_slug || '').trim() && (String(item.qualification_tier || '').trim() || String(item.career_format || '').trim())) pts += 10;
  if (String(item.official_url || '').trim() || String(item.brochure_pdf_url || '').trim() || String(item.admission_portal || '').trim()) pts += 10;
  return Math.min(100, pts);
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM careers_portal_config WHERE config_key = 'portal_settings'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    explore_formats: Array.isArray(parsed.explore_formats) && parsed.explore_formats.length ? parsed.explore_formats : DEFAULT_PORTAL_CONFIG.explore_formats,
    pursuit_pillars: Array.isArray(parsed.pursuit_pillars) && parsed.pursuit_pillars.length ? parsed.pursuit_pillars : DEFAULT_PORTAL_CONFIG.pursuit_pillars,
    qualification_tiers: Array.isArray(parsed.qualification_tiers) && parsed.qualification_tiers.length ? parsed.qualification_tiers : DEFAULT_PORTAL_CONFIG.qualification_tiers
  };
}

async function loadTelemetryMap(db) {
  const map = new Map();
  const clickRows = await safeAll(db, "SELECT target_url, COUNT(*) AS n FROM homepage_click_events WHERE target_url LIKE '/careers%' GROUP BY target_url");
  for (const r of clickRows) {
    const u = String(r.target_url || '');
    const cur = map.get(u) || { views: 0, clicks: 0, saves: 0 };
    cur.clicks += Number(r.n || 0);
    map.set(u, cur);
  }
  const evRows = await safeAll(db, "SELECT path, COUNT(*) AS n FROM analytics_events WHERE path LIKE '/careers%' GROUP BY path");
  for (const r of evRows) {
    const u = String(r.path || '');
    const cur = map.get(u) || { views: 0, clicks: 0, saves: 0 };
    cur.views += Number(r.n || 0);
    map.set(u, cur);
  }
  return map;
}

async function loadHydratedCareers(db) {
  const [pathRows, guideRows, legacyArticleRows, metaRows, telemetryMap] = await Promise.all([
    safeAll(db, 'SELECT * FROM career_qualification_paths ORDER BY qual_level ASC, sort_order ASC, id ASC LIMIT 500'),
    safeAll(db, "SELECT * FROM informative_guides WHERE LOWER(category) IN ('career-guidance', 'career-update') ORDER BY is_pinned DESC, updated_at DESC LIMIT 300"),
    safeAll(db, 'SELECT * FROM careers_articles ORDER BY featured DESC, updated_at DESC LIMIT 200'),
    safeAll(db, 'SELECT * FROM career_studio_meta'),
    loadTelemetryMap(db)
  ]);

  const metaMap = new Map(metaRows.map((m) => [String(m.item_key), m]));
  const pathways = [];
  const insights = [];
  const trashedItems = [];

  for (const r of pathRows) {
    const itemKey = `path:${r.id}`;
    const m = metaMap.get(itemKey) || {};
    const isTrashed = Boolean(r.deleted_at || m.deleted_at);
    const stepsEn = parseJson(m.next_steps_en_json, []).length ? parseJson(m.next_steps_en_json, []) : splitSteps(r.next_steps_en);
    const stepsOr = parseJson(m.next_steps_or_json, []).length ? parseJson(m.next_steps_or_json, []) : splitSteps(r.next_steps_or);
    const streamTags = parseJson(m.stream_tags_json, []);
    if (!streamTags.length && r.stream_key) streamTags.push(r.stream_key);
    const officialUrl = m.official_url || '';
    const brochurePdf = m.brochure_pdf_url || '';
    const tel = telemetryMap.get('/careers/by-qualification/') || { views: 0, clicks: 0, saves: 0 };

    const item = {
      item_key: itemKey,
      id: r.id,
      item_kind: 'pathway',
      qual_level: m.qualification_tier || r.qual_level || '12th',
      qualification_tier: m.qualification_tier || r.qual_level || '12th',
      stream_key: r.stream_key || (streamTags[0] || 'any'),
      stream_label_en: r.stream_label_en || 'Any Stream',
      stream_label_or: r.stream_label_or || '',
      stream_tags: streamTags,
      pathway_bucket: m.pathway_group || r.pathway_bucket || 'direct-roles',
      pathway_group: m.pathway_group || r.pathway_bucket || 'direct-roles',
      pillar_slug: m.pillar_slug || r.related_pillar || 'discovery',
      related_pillar: m.pillar_slug || r.related_pillar || 'discovery',
      title_en: r.title_en || '',
      title_or: r.title_or || '',
      summary_en: r.summary_en || '',
      summary_or: r.summary_or || '',
      next_steps_en: stepsEn.join('\n'),
      next_steps_or: stepsOr.join('\n'),
      next_steps_en_list: stepsEn,
      next_steps_or_list: stepsOr,
      skills_tags: r.skills_tags || '',
      job_qual_filter: r.job_qual_filter || '',
      ncrf_level: m.ncrf_level || '',
      duration_text: m.duration_text || '',
      salary_range: m.salary_range || '',
      orsp_level: m.orsp_level || '',
      admission_portal: m.admission_portal || '',
      official_url: officialUrl,
      brochure_pdf_url: brochurePdf,
      top_odisha_institutes: m.top_odisha_institutes || '',
      progression_ids: parseJson(m.progression_ids_json, []),
      cross_links: parseJson(m.cross_links_json, {}),
      sort_order: Number(r.sort_order || 0),
      status: r.status || 'published',
      is_pinned: Number(m.is_pinned || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : (r.status === 'published' ? 1 : 0),
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf) ? 1 : 0)),
      views: Number(tel.views || 0),
      clicks: Number(tel.clicks || 0),
      saves: Number(tel.saves || 0),
      updated_at: m.updated_at || r.updated_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else pathways.push(item);
  }

  const seenSlugs = new Set();
  for (const g of guideRows) {
    const itemKey = `guide:${g.id}`;
    const m = metaMap.get(itemKey) || {};
    const isTrashed = Boolean(g.deleted_at || m.deleted_at);
    if (g.slug) seenSlugs.add(g.slug);
    const stepsEn = parseJson(m.next_steps_en_json, []);
    const stepsOr = parseJson(m.next_steps_or_json, []);
    const officialUrl = m.official_url || '';
    const brochurePdf = m.brochure_pdf_url || '';
    const tel = telemetryMap.get(`/careers/${g.slug}`) || { views: 0, clicks: 0, saves: 0 };

    const item = {
      item_key: itemKey,
      id: g.id,
      source_table: 'informative_guides',
      item_kind: 'insight',
      slug: g.slug || '',
      career_format: g.career_format === 'update' ? 'update' : 'guide',
      pillar_slug: m.pillar_slug || g.pursuit_pillar || 'discovery',
      pursuit_pillar: m.pillar_slug || g.pursuit_pillar || 'discovery',
      life_stage: g.life_stage || 'explorer',
      qualification_tier: m.qualification_tier || '',
      stream_tags: parseJson(m.stream_tags_json, []),
      title_en: g.title_en || '',
      title_or: g.title_or || '',
      summary_en: g.summary_en || '',
      summary_or: g.summary_or || '',
      body_en: g.body_en || '',
      body_or: g.body_or || '',
      read_time_min: Number(g.read_time_min || 5),
      next_steps_en_list: stepsEn,
      next_steps_or_list: stepsOr,
      ncrf_level: m.ncrf_level || '',
      duration_text: m.duration_text || '',
      salary_range: m.salary_range || '',
      orsp_level: m.orsp_level || '',
      admission_portal: m.admission_portal || '',
      official_url: officialUrl,
      brochure_pdf_url: brochurePdf,
      top_odisha_institutes: m.top_odisha_institutes || '',
      progression_ids: parseJson(m.progression_ids_json, []),
      cross_links: parseJson(m.cross_links_json, {}),
      status: g.status || 'published',
      is_pinned: Number(m.is_pinned || g.is_pinned || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : (g.status === 'published' ? 1 : 0),
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf) ? 1 : 0)),
      views: Number(tel.views || 0),
      clicks: Number(tel.clicks || 0),
      saves: Number(tel.saves || 0),
      updated_at: m.updated_at || g.updated_at || g.created_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else insights.push(item);
  }

  for (const c of legacyArticleRows) {
    if (c.slug && seenSlugs.has(c.slug)) continue;
    const itemKey = `article:${c.id}`;
    const m = metaMap.get(itemKey) || {};
    const isTrashed = Boolean(m.deleted_at);
    const officialUrl = m.official_url || '';
    const brochurePdf = m.brochure_pdf_url || '';
    const tel = telemetryMap.get(`/careers/${c.slug}`) || { views: 0, clicks: 0, saves: 0 };

    const item = {
      item_key: itemKey,
      id: c.id,
      source_table: 'careers_articles',
      item_kind: 'insight',
      slug: c.slug || '',
      career_format: 'guide',
      pillar_slug: m.pillar_slug || (c.track_slug === 'odisha-govt' || c.track_slug === 'central-govt' ? 'public-impact' : 'discovery'),
      pursuit_pillar: m.pillar_slug || (c.track_slug === 'odisha-govt' || c.track_slug === 'central-govt' ? 'public-impact' : 'discovery'),
      life_stage: c.career_stage || 'explorer',
      qualification_tier: m.qualification_tier || '',
      stream_tags: parseJson(m.stream_tags_json, []),
      title_en: c.title_en || '',
      title_or: c.title_or || '',
      summary_en: c.summary_en || '',
      summary_or: c.summary_or || '',
      body_en: c.roadmap_body_en || '',
      body_or: c.roadmap_body_or || '',
      read_time_min: 6,
      next_steps_en_list: parseJson(m.next_steps_en_json, []),
      next_steps_or_list: parseJson(m.next_steps_or_json, []),
      ncrf_level: m.ncrf_level || '',
      duration_text: m.duration_text || '',
      salary_range: m.salary_range || '',
      orsp_level: m.orsp_level || '',
      admission_portal: m.admission_portal || '',
      official_url: officialUrl,
      brochure_pdf_url: brochurePdf,
      top_odisha_institutes: m.top_odisha_institutes || '',
      progression_ids: parseJson(m.progression_ids_json, []),
      cross_links: parseJson(m.cross_links_json, {}),
      status: c.status || 'published',
      is_pinned: Number(m.is_pinned || c.featured || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : (c.status === 'published' ? 1 : 0),
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf) ? 1 : 0)),
      views: Number(tel.views || 0),
      clicks: Number(tel.clicks || 0),
      saves: Number(tel.saves || 0),
      updated_at: m.updated_at || c.updated_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else insights.push(item);
  }

  pathways.sort((a, b) => (b.is_pinned - a.is_pinned) || (a.sort_order - b.sort_order) || String(a.title_en).localeCompare(String(b.title_en)));
  insights.sort((a, b) => (b.is_pinned - a.is_pinned) || String(b.updated_at).localeCompare(String(a.updated_at)));
  return { pathways, insights, trashedItems };
}

function buildPublicJsonLd(pathways, insights) {
  const nowIso = new Date().toISOString();
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
      { '@type': 'ListItem', position: 2, name: 'Careers', item: 'https://csodisha.com/careers/' }
    ]
  };
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Odisha Career Pathways & Insights — Common Sense Odisha',
    numberOfItems: pathways.length + insights.length,
    itemListElement: [
      ...pathways.slice(0, 20).map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: p.title_en,
        url: `https://csodisha.com/careers/by-qualification/?qual=${encodeURIComponent(p.qual_level)}`
      })),
      ...insights.slice(0, 20).map((ins, idx) => ({
        '@type': 'ListItem',
        position: Math.min(20, pathways.length) + idx + 1,
        name: ins.title_en,
        url: `https://csodisha.com/careers/${encodeURIComponent(ins.slug)}`
      }))
    ]
  };
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Odisha Career Pathways, Qualification Explorer & Lifelong Insights',
    dateModified: nowIso,
    author: { '@type': 'Organization', name: 'CSOdisha Career Desk' },
    publisher: { '@type': 'Organization', name: 'Common Sense Odisha', url: 'https://csodisha.com/' },
    mainEntityOfPage: 'https://csodisha.com/careers/'
  };
  return [breadcrumb, itemList, article];
}

// ============================================================================
// PUBLIC LIVE SYNC ENDPOINT: GET /api/public/careers-live
// ============================================================================
export async function handlePublicCareersLiveApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);
  await ensureCareersStudioSchema(env.DB);

  const url = new URL(request.url);
  const wantDraft = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantDraft) {
    try {
      const actor = await requireAdmin(request, env);
      isAdminPreview = Boolean(actor);
    } catch {
      isAdminPreview = false;
    }
  }

  const nowIso = new Date().toISOString();
  const [portalConfig, data] = await Promise.all([
    loadPortalConfig(env.DB),
    loadHydratedCareers(env.DB)
  ]);

  const filterLive = (list) => list.filter((it) => {
    if (isAdminPreview) return true;
    if (it.status !== 'published' || Number(it.is_enabled) !== 1) return false;
    if (it.publish_at && it.publish_at > nowIso) return false;
    if (it.expire_at && it.expire_at < nowIso) return false;
    return true;
  });

  const livePathways = filterLive(data.pathways);
  const liveInsights = filterLive(data.insights);

  return json(
    {
      ok: true,
      preview: isAdminPreview,
      portalConfig,
      pathways: livePathways,
      insights: liveInsights,
      jsonLd: buildPublicJsonLd(livePathways, liveInsights),
      syncedAt: nowIso
    },
    200,
    isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS
  );
}

// ============================================================================
// ADMIN CAREERS STUDIO API: GET & POST /api/admin/careers-studio
// ============================================================================
export async function handleAdminCareersStudioApi(request, env, ctx = null) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureCareersStudioSchema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const itemKey = String(url.searchParams.get('itemKey') || '').trim();
    const [data, portalConfig, revisions] = await Promise.all([
      loadHydratedCareers(env.DB),
      loadPortalConfig(env.DB),
      itemKey
        ? safeAll(env.DB, 'SELECT id, item_key, label, created_at FROM career_revisions WHERE item_key = ? ORDER BY created_at DESC LIMIT 5', [itemKey])
        : safeAll(env.DB, 'SELECT id, item_key, label, created_at FROM career_revisions ORDER BY created_at DESC LIMIT 25')
    ]);

    const allActive = [...data.pathways, ...data.insights];
    const publishedLive = allActive.filter((x) => x.status === 'published' && Number(x.is_enabled) === 1).length;
    const draftScheduled = allActive.filter((x) => x.status !== 'published' || Number(x.is_enabled) !== 1 || (x.publish_at && x.publish_at > nowIso)).length;
    const missingOdia = allActive.filter((x) => !String(x.title_or || '').trim()).length;
    const totalEngagement = allActive.reduce((sum, x) => sum + Number(x.views || 0) + Number(x.clicks || 0) + Number(x.saves || 0), 0);

    return json({
      ok: true,
      pathways: data.pathways,
      insights: data.insights,
      trashedItems: data.trashedItems,
      portalConfig,
      revisions,
      kpis: {
        totalPathways: data.pathways.length,
        totalInsights: data.insights.length,
        publishedLive,
        draftScheduled,
        missingOdia,
        totalEngagement,
        trashCount: data.trashedItems.length
      },
      syncedAt: nowIso
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    // Multipart Upload Brochure PDF-to-Post + R2 CSO_FILES Auto-Attach (v547)
    const contentType = String(request.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('multipart/form-data')) {
      const fd = await request.formData().catch(() => null);
      const action = String((fd && fd.get('action')) || 'pdf_to_post').trim();
      const file = fd && fd.get('file');
      if (action !== 'pdf_to_post' || !file || typeof file.arrayBuffer !== 'function') {
        return json({ ok: false, error: 'PDF brochure file is required for pdf_to_post' }, 400);
      }
      const bytes = await file.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > 20 * 1024 * 1024) {
        return json({ ok: false, error: 'PDF must be between 1 byte and 20 MB' }, 400);
      }

      const origName = String(file.name || 'career-brochure.pdf').trim();
      const baseSlug = sanitizeCareerSlug(origName.replace(/\.pdf$/i, ''), `career-brochure-${Date.now()}`);
      const r2Key = `careers/${baseSlug}-${Date.now().toString(36)}.pdf`;
      const pdfUrl = `/files/${r2Key}`;
      const bucket = env.CSO_FILES || env.MEDIA;

      if (bucket && typeof bucket.put === 'function') {
        await bucket.put(r2Key, bytes, {
          httpMetadata: { contentType: 'application/pdf' },
          customMetadata: { source: 'careers_pdf_to_post', originalName: origName }
        });
      }

      try {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO media_files (id, file_key, original_name, title_en, mime_type, size_bytes, folder_slug, clean_url, created_at, updated_at)
          VALUES (?, ?, ?, ?, 'application/pdf', ?, 'careers', ?, ?, ?)
        `).bind(
          `mf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          r2Key,
          origName,
          origName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').slice(0, 120),
          bytes.byteLength,
          pdfUrl,
          nowIso,
          nowIso
        ).run();
      } catch {}

      let extractedText = '';
      if (env.AI && typeof env.AI.toMarkdown === 'function') {
        try {
          const mdRes = await env.AI.toMarkdown([{ name: origName, blob: new Blob([bytes], { type: 'application/pdf' }) }]);
          const first = Array.isArray(mdRes) ? mdRes[0] : mdRes;
          extractedText = String((first && (first.data || first.markdown || first.text)) || '').trim();
        } catch {}
      }
      if (!extractedText) {
        try {
          const ascii = new TextDecoder('latin1').decode(bytes);
          extractedText = (ascii.match(/[A-Za-z0-9][A-Za-z0-9 ,.:;/()\-₹%]{6,}/g) || []).join(' ').slice(0, 9000);
        } catch {}
      }

      const aiRes = await invokeStudioAi(env, {
        task: 'parse_and_structure',
        structuredJson: true,
        maxTokens: 2000,
        systemPrompt: [
          'You are CSOdisha Careers Brochure & Prospectus Extractor for Odisha SAMS, OJEE, OPSC, OSSC, AICTE & NCrF guides.',
          'Extract structured career fields from the provided PDF text and filename.',
          'Return STRICT JSON only: {"title_en":"","title_or":"","summary_en":"","summary_or":"","body_en":"","body_or":"","qualification_tier":"graduate","pillar_slug":"higher-studies","ncrf_level":"Level 6","duration_text":"","orsp_level":"","salary_range":"","admission_portal":"","top_odisha_institutes":"","skills_tags":"","official_url":"","next_steps_en":["","","",""],"next_steps_or":["","","",""]}.',
          'Valid qualification_tier: 10th, 12th, iti, diploma, graduate, postgraduate.',
          'Valid pillar_slug: discovery, skills-craft, higher-studies, entrepreneurship, public-impact, growth.',
          'Use Unicode NFC Odia and NEVER invent fake URLs or bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify({ filename: origName, extractedText: extractedText.slice(0, 11000) })
      });

      const p = (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const fallbackTitle = origName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 115);
      const validTiers = new Set(['10th', '12th', 'iti', 'diploma', 'graduate', 'postgraduate']);
      const validPillars = new Set(['discovery', 'skills-craft', 'higher-studies', 'entrepreneurship', 'public-impact', 'growth']);
      const extracted = {
        title_en: String(p.title_en || fallbackTitle).trim(),
        title_or: String(p.title_or || '').trim().normalize('NFC'),
        slug: sanitizeCareerSlug(p.title_en || fallbackTitle),
        summary_en: String(p.summary_en || `Complete Odisha career guide and prospectus highlights for ${p.title_en || fallbackTitle}.`).trim(),
        summary_or: String(p.summary_or || '').trim().normalize('NFC'),
        body_en: String(p.body_en || extractedText.slice(0, 2400)).trim(),
        body_or: String(p.body_or || '').trim().normalize('NFC'),
        qualification_tier: validTiers.has(String(p.qualification_tier || '').trim()) ? String(p.qualification_tier).trim() : 'graduate',
        qual_level: validTiers.has(String(p.qualification_tier || '').trim()) ? String(p.qualification_tier).trim() : 'graduate',
        pillar_slug: validPillars.has(String(p.pillar_slug || '').trim()) ? String(p.pillar_slug).trim() : 'higher-studies',
        ncrf_level: String(p.ncrf_level || 'Level 6').trim(),
        duration_text: String(p.duration_text || '').trim(),
        orsp_level: String(p.orsp_level || '').trim(),
        salary_range: String(p.salary_range || '').trim(),
        admission_portal: String(p.admission_portal || '').trim(),
        top_odisha_institutes: String(p.top_odisha_institutes || '').trim(),
        skills_tags: String(p.skills_tags || '').trim(),
        official_url: /^https?:\/\//i.test(String(p.official_url || '')) ? String(p.official_url).trim() : '',
        brochure_pdf_url: pdfUrl,
        next_steps_en_list: Array.isArray(p.next_steps_en) ? p.next_steps_en.map((x) => String(x || '').trim()).filter(Boolean) : [],
        next_steps_or_list: Array.isArray(p.next_steps_or) ? p.next_steps_or.map((x) => String(x || '').trim().normalize('NFC')).filter(Boolean) : [],
        status: 'draft'
      };

      return json({
        ok: true,
        action: 'pdf_to_post',
        pdfUrl,
        r2Key,
        extractedChars: extractedText.length,
        provider: (aiRes && aiRes.providerLabel) || 'pdf_extractor',
        extracted
      });
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    const action = String(body.action || '');

    if (action === 'save_pathway') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'English pathway title is required.' }, 400);
      const stepsEnArr = Array.isArray(body.next_steps_en_list) ? body.next_steps_en_list.map((s) => String(s || '').trim()).filter(Boolean) : splitSteps(body.next_steps_en);
      const stepsOrArr = Array.isArray(body.next_steps_or_list) ? body.next_steps_or_list.map((s) => String(s || '').trim()).filter(Boolean) : splitSteps(body.next_steps_or);
      const streamTags = Array.isArray(body.stream_tags) && body.stream_tags.length
        ? body.stream_tags.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean)
        : [String(body.stream_key || 'any').trim().toLowerCase() || 'any'];
      const primaryStream = streamTags[0] || 'any';
      const qual = String(body.qual_level || body.qualification_tier || '12th').trim().toLowerCase();
      const bucket = String(body.pathway_bucket || body.pathway_group || 'direct-roles').trim().toLowerCase();
      const pillar = String(body.pillar_slug || body.related_pillar || 'discovery').trim().toLowerCase();
      const status = body.status === 'draft' ? 'draft' : 'published';
      const isEnabled = status === 'published' && body.is_enabled !== 0 ? 1 : 0;
      const officialUrl = String(body.official_url || '').trim();
      const brochurePdf = String(body.brochure_pdf_url || '').trim();
      const verifiedGov = (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf)) ? 1 : 0;

      let pathId = body.id ? Number(body.id) : 0;
      if (pathId) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [pathId]);
        if (prev) await saveCareerRevision(env.DB, `path:${pathId}`, 'Before pathway edit', prev);
        await env.DB.prepare(`
          UPDATE career_qualification_paths
          SET qual_level=?, stream_key=?, stream_label_en=?, stream_label_or=?, pathway_bucket=?, title_en=?, title_or=?, summary_en=?, summary_or=?, next_steps_en=?, next_steps_or=?, skills_tags=?, related_pillar=?, job_qual_filter=?, sort_order=?, status=?, updated_at=?
          WHERE id=?
        `).bind(
          qual, primaryStream, String(body.stream_label_en || primaryStream).slice(0, 100), String(body.stream_label_or || '').slice(0, 100),
          bucket, titleEn.slice(0, 220), String(body.title_or || '').slice(0, 240),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          stepsEnArr.join('\n').slice(0, 1200), stepsOrArr.join('\n').slice(0, 1200),
          String(body.skills_tags || '').slice(0, 300), pillar, String(body.job_qual_filter || qual).slice(0, 50),
          Number(body.sort_order || 0), status, nowIso, pathId
        ).run();
      } else {
        const ins = await env.DB.prepare(`
          INSERT INTO career_qualification_paths (qual_level, stream_key, stream_label_en, stream_label_or, pathway_bucket, title_en, title_or, summary_en, summary_or, next_steps_en, next_steps_or, skills_tags, related_pillar, job_qual_filter, sort_order, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          qual, primaryStream, String(body.stream_label_en || primaryStream).slice(0, 100), String(body.stream_label_or || '').slice(0, 100),
          bucket, titleEn.slice(0, 220), String(body.title_or || '').slice(0, 240),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          stepsEnArr.join('\n').slice(0, 1200), stepsOrArr.join('\n').slice(0, 1200),
          String(body.skills_tags || '').slice(0, 300), pillar, String(body.job_qual_filter || qual).slice(0, 50),
          Number(body.sort_order || 0), status, nowIso
        ).run();
        pathId = Number(ins?.meta?.last_row_id || 0);
      }

      const itemKey = `path:${pathId}`;
      await env.DB.prepare(`
        INSERT INTO career_studio_meta (
          item_key, item_kind, qualification_tier, stream_tags_json, pillar_slug, pathway_group,
          ncrf_level, duration_text, salary_range, orsp_level, admission_portal, official_url,
          brochure_pdf_url, top_odisha_institutes, next_steps_en_json, next_steps_or_json,
          progression_ids_json, cross_links_json, is_pinned, is_enabled, publish_at, expire_at,
          verified_gov, deleted_at, updated_at
        ) VALUES (?, 'pathway', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_key) DO UPDATE SET
          qualification_tier=excluded.qualification_tier, stream_tags_json=excluded.stream_tags_json,
          pillar_slug=excluded.pillar_slug, pathway_group=excluded.pathway_group, ncrf_level=excluded.ncrf_level,
          duration_text=excluded.duration_text, salary_range=excluded.salary_range, orsp_level=excluded.orsp_level,
          admission_portal=excluded.admission_portal, official_url=excluded.official_url,
          brochure_pdf_url=excluded.brochure_pdf_url, top_odisha_institutes=excluded.top_odisha_institutes,
          next_steps_en_json=excluded.next_steps_en_json, next_steps_or_json=excluded.next_steps_or_json,
          progression_ids_json=excluded.progression_ids_json, cross_links_json=excluded.cross_links_json,
          is_pinned=excluded.is_pinned, is_enabled=excluded.is_enabled, publish_at=excluded.publish_at,
          expire_at=excluded.expire_at, verified_gov=excluded.verified_gov, deleted_at='', updated_at=excluded.updated_at
      `).bind(
        itemKey, qual, JSON.stringify(streamTags), pillar, bucket,
        String(body.ncrf_level || '').slice(0, 40), String(body.duration_text || '').slice(0, 80),
        String(body.salary_range || '').slice(0, 120), String(body.orsp_level || '').slice(0, 60),
        String(body.admission_portal || '').slice(0, 120), officialUrl.slice(0, 500),
        brochurePdf.slice(0, 500), String(body.top_odisha_institutes || '').slice(0, 400),
        JSON.stringify(stepsEnArr), JSON.stringify(stepsOrArr),
        JSON.stringify(Array.isArray(body.progression_ids) ? body.progression_ids : []),
        JSON.stringify(body.cross_links && typeof body.cross_links === 'object' ? body.cross_links : {}),
        body.is_pinned ? 1 : 0, isEnabled,
        String(body.publish_at || '').slice(0, 40), String(body.expire_at || '').slice(0, 40),
        verifiedGov, nowIso
      ).run();

      await purgeCareersCaches(request, ctx);
      return json({ ok: true, item_key: itemKey, id: pathId });
    }

    if (action === 'save_insight') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'English insight title is required.' }, 400);
      const format = body.career_format === 'update' ? 'update' : 'guide';
      const pillar = String(body.pillar_slug || body.pursuit_pillar || 'discovery').trim().toLowerCase();
      const lifeStage = String(body.life_stage || 'explorer').trim().toLowerCase();
      const status = body.status === 'draft' ? 'draft' : 'published';
      const isEnabled = status === 'published' && body.is_enabled !== 0 ? 1 : 0;
      const officialUrl = String(body.official_url || '').trim();
      const brochurePdf = String(body.brochure_pdf_url || '').trim();
      const verifiedGov = (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf)) ? 1 : 0;
      const stepsEnArr = Array.isArray(body.next_steps_en_list) ? body.next_steps_en_list.map((s) => String(s || '').trim()).filter(Boolean) : [];
      const stepsOrArr = Array.isArray(body.next_steps_or_list) ? body.next_steps_or_list.map((s) => String(s || '').trim()).filter(Boolean) : [];
      const slug = sanitizeCareerSlug(body.slug || titleEn, `career-${Date.now().toString(36)}`);
      const readMin = Number(body.read_time_min) || Math.max(2, Math.ceil((String(body.summary_en || '') + ' ' + String(body.body_en || '')).split(/\s+/).filter(Boolean).length / 180));

      let itemKey = String(body.item_key || '').trim();
      if (itemKey.startsWith('article:')) {
        const artId = itemKey.slice('article:'.length);
        const prev = await safeFirst(env.DB, 'SELECT * FROM careers_articles WHERE id = ?', [artId]);
        if (prev) await saveCareerRevision(env.DB, itemKey, 'Before insight edit', prev);
        await env.DB.prepare('UPDATE careers_articles SET title_en=?, title_or=?, summary_en=?, summary_or=?, roadmap_body_en=?, roadmap_body_or=?, career_stage=?, featured=?, status=?, updated_at=? WHERE id=?')
          .bind(titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260), String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200), String(body.body_en || '').slice(0, 40000), String(body.body_or || '').slice(0, 40000), lifeStage, body.is_pinned ? 1 : 0, status, nowIso, artId).run();
      } else if (itemKey.startsWith('guide:') || body.id) {
        const gid = itemKey.startsWith('guide:') ? Number(itemKey.slice('guide:'.length)) : Number(body.id);
        const prev = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [gid]);
        if (prev) await saveCareerRevision(env.DB, `guide:${gid}`, 'Before insight edit', prev);
        await env.DB.prepare(`
          UPDATE informative_guides
          SET title_en=?, title_or=?, summary_en=?, summary_or=?, body_en=?, body_or=?, career_format=?, pursuit_pillar=?, life_stage=?, read_time_min=?, is_pinned=?, status=?, updated_at=?
          WHERE id=?
        `).bind(
          titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          String(body.body_en || '').slice(0, 40000), String(body.body_or || '').slice(0, 40000),
          format, pillar, lifeStage, readMin, body.is_pinned ? 1 : 0, status, nowIso, gid
        ).run();
        itemKey = `guide:${gid}`;
      } else {
        const ins = await env.DB.prepare(`
          INSERT INTO informative_guides (slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or, career_format, pursuit_pillar, life_stage, read_time_min, is_pinned, status, updated_at)
          VALUES (?, 'career-guidance', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          slug, titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          String(body.body_en || '').slice(0, 40000), String(body.body_or || '').slice(0, 40000),
          format, pillar, lifeStage, readMin, body.is_pinned ? 1 : 0, status, nowIso
        ).run();
        itemKey = `guide:${ins?.meta?.last_row_id || 0}`;
      }

      await env.DB.prepare(`
        INSERT INTO career_studio_meta (
          item_key, item_kind, qualification_tier, stream_tags_json, pillar_slug, pathway_group,
          ncrf_level, duration_text, salary_range, orsp_level, admission_portal, official_url,
          brochure_pdf_url, top_odisha_institutes, next_steps_en_json, next_steps_or_json,
          progression_ids_json, cross_links_json, is_pinned, is_enabled, publish_at, expire_at,
          verified_gov, deleted_at, updated_at
        ) VALUES (?, 'insight', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_key) DO UPDATE SET
          qualification_tier=excluded.qualification_tier, stream_tags_json=excluded.stream_tags_json,
          pillar_slug=excluded.pillar_slug, ncrf_level=excluded.ncrf_level, duration_text=excluded.duration_text,
          salary_range=excluded.salary_range, orsp_level=excluded.orsp_level,
          admission_portal=excluded.admission_portal, official_url=excluded.official_url,
          brochure_pdf_url=excluded.brochure_pdf_url, top_odisha_institutes=excluded.top_odisha_institutes,
          next_steps_en_json=excluded.next_steps_en_json, next_steps_or_json=excluded.next_steps_or_json,
          progression_ids_json=excluded.progression_ids_json, cross_links_json=excluded.cross_links_json,
          is_pinned=excluded.is_pinned, is_enabled=excluded.is_enabled, publish_at=excluded.publish_at,
          expire_at=excluded.expire_at, verified_gov=excluded.verified_gov, deleted_at='', updated_at=excluded.updated_at
      `).bind(
        itemKey, String(body.qualification_tier || '').slice(0, 40),
        JSON.stringify(Array.isArray(body.stream_tags) ? body.stream_tags : []), pillar, format,
        String(body.ncrf_level || '').slice(0, 40), String(body.duration_text || '').slice(0, 80),
        String(body.salary_range || '').slice(0, 120), String(body.orsp_level || '').slice(0, 60),
        String(body.admission_portal || '').slice(0, 120), officialUrl.slice(0, 500),
        brochurePdf.slice(0, 500), String(body.top_odisha_institutes || '').slice(0, 400),
        JSON.stringify(stepsEnArr), JSON.stringify(stepsOrArr),
        JSON.stringify(Array.isArray(body.progression_ids) ? body.progression_ids : []),
        JSON.stringify(body.cross_links && typeof body.cross_links === 'object' ? body.cross_links : {}),
        body.is_pinned ? 1 : 0, isEnabled,
        String(body.publish_at || '').slice(0, 40), String(body.expire_at || '').slice(0, 40),
        verifiedGov, nowIso
      ).run();

      await purgeCareersCaches(request, ctx, slug ? [`/careers/${encodeURIComponent(slug)}`] : []);
      return json({ ok: true, item_key: itemKey });
    }

    if (action === 'toggle_live' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Pathway not found' }, 404);
        await saveCareerRevision(env.DB, k, 'Toggle live visibility', cur);
        const nextStatus = cur.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare('UPDATE career_qualification_paths SET status=?, updated_at=? WHERE id=?').bind(nextStatus, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, 'pathway', ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextStatus === 'published' ? 1 : 0, nowIso).run();
        return json({ ok: true, status: nextStatus });
      }
      if (kind === 'guide') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Insight not found' }, 404);
        await saveCareerRevision(env.DB, k, 'Toggle live visibility', cur);
        const nextStatus = cur.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare('UPDATE informative_guides SET status=?, updated_at=? WHERE id=?').bind(nextStatus, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, 'insight', ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextStatus === 'published' ? 1 : 0, nowIso).run();
        return json({ ok: true, status: nextStatus });
      }
      if (kind === 'article') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM careers_articles WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Article not found' }, 404);
        await saveCareerRevision(env.DB, k, 'Toggle live visibility', cur);
        const nextStatus = cur.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare('UPDATE careers_articles SET status=?, updated_at=? WHERE id=?').bind(nextStatus, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, 'insight', ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextStatus === 'published' ? 1 : 0, nowIso).run();
        return json({ ok: true, status: nextStatus });
      }
      return json({ ok: false, error: 'Invalid item_key' }, 400);
    }

    if (action === 'toggle_pin' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      const m = await safeFirst(env.DB, 'SELECT is_pinned FROM career_studio_meta WHERE item_key = ?', [k]);
      const nextPin = m && Number(m.is_pinned) === 1 ? 0 : 1;
      await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_pinned, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_pinned=excluded.is_pinned, updated_at=excluded.updated_at')
        .bind(k, kind === 'path' ? 'pathway' : 'insight', nextPin, nowIso).run();
      if (kind === 'guide') await env.DB.prepare('UPDATE informative_guides SET is_pinned=?, updated_at=? WHERE id=?').bind(nextPin, nowIso, rawId).run().catch(() => {});
      if (kind === 'article') await env.DB.prepare('UPDATE careers_articles SET featured=?, updated_at=? WHERE id=?').bind(nextPin, nowIso, rawId).run().catch(() => {});
      await purgeCareersCaches(request, ctx);
      return json({ ok: true, is_pinned: nextPin });
    }

    if (action === 'duplicate_item' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Pathway not found' }, 404);
        const ins = await env.DB.prepare(`
          INSERT INTO career_qualification_paths (qual_level, stream_key, stream_label_en, stream_label_or, pathway_bucket, title_en, title_or, summary_en, summary_or, next_steps_en, next_steps_or, skills_tags, related_pillar, job_qual_filter, sort_order, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
        `).bind(cur.qual_level, cur.stream_key, cur.stream_label_en, cur.stream_label_or || '', cur.pathway_bucket, `${cur.title_en} (Copy)`, cur.title_or || '', cur.summary_en || '', cur.summary_or || '', cur.next_steps_en || '', cur.next_steps_or || '', cur.skills_tags || '', cur.related_pillar || 'discovery', cur.job_qual_filter || '', Number(cur.sort_order || 0) + 1, nowIso).run();
        return json({ ok: true, item_key: `path:${ins?.meta?.last_row_id || 0}` });
      }
      if (kind === 'guide') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Insight not found' }, 404);
        const ins = await env.DB.prepare(`
          INSERT INTO informative_guides (slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or, career_format, pursuit_pillar, life_stage, read_time_min, is_pinned, status, updated_at)
          VALUES (?, 'career-guidance', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'draft', ?)
        `).bind(`${cur.slug}-copy-${Date.now().toString(36).slice(-4)}`, `${cur.title_en} (Copy)`, cur.title_or || '', cur.summary_en || '', cur.summary_or || '', cur.body_en || '', cur.body_or || '', cur.career_format || 'guide', cur.pursuit_pillar || 'discovery', cur.life_stage || 'explorer', Number(cur.read_time_min || 5), nowIso).run();
        return json({ ok: true, item_key: `guide:${ins?.meta?.last_row_id || 0}` });
      }
      return json({ ok: false, error: 'Cannot duplicate item' }, 400);
    }

    if (action === 'trash_item' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        await env.DB.prepare("UPDATE career_qualification_paths SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
      } else if (kind === 'guide') {
        await env.DB.prepare("UPDATE informative_guides SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
      } else if (kind === 'article') {
        await env.DB.prepare("UPDATE careers_articles SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
      }
      await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, deleted_at, updated_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at')
        .bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso, nowIso).run();
      await purgeCareersCaches(request, ctx);
      return json({ ok: true });
    }

    if (action === 'restore_item' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        await env.DB.prepare("UPDATE career_qualification_paths SET deleted_at=NULL, status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
      } else if (kind === 'guide') {
        await env.DB.prepare("UPDATE informative_guides SET deleted_at=NULL, status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
      }
      await env.DB.prepare("UPDATE career_studio_meta SET deleted_at='', is_enabled=0, updated_at=? WHERE item_key=?").bind(nowIso, k).run();
      await purgeCareersCaches(request, ctx);
      return json({ ok: true });
    }

    if (action === 'delete_permanent' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      await env.DB.prepare('DELETE FROM career_studio_meta WHERE item_key=?').bind(k).run();
      if (kind === 'path') await env.DB.prepare('DELETE FROM career_qualification_paths WHERE id=?').bind(rawId).run();
      else if (kind === 'guide') await env.DB.prepare('DELETE FROM informative_guides WHERE id=?').bind(rawId).run();
      else if (kind === 'article') await env.DB.prepare('DELETE FROM careers_articles WHERE id=?').bind(rawId).run();
      await purgeCareersCaches(request, ctx);
      return json({ ok: true });
    }

    if (action === 'empty_trash') {
      const data = await loadHydratedCareers(env.DB);
      const trashed = data.trashedItems || [];
      for (const it of trashed) {
        const k = String(it.item_key || '');
        const [kind, rawId] = k.split(':');
        await env.DB.prepare('DELETE FROM career_studio_meta WHERE item_key=?').bind(k).run().catch(() => {});
        if (kind === 'path') await env.DB.prepare('DELETE FROM career_qualification_paths WHERE id=?').bind(rawId).run().catch(() => {});
        else if (kind === 'guide') await env.DB.prepare('DELETE FROM informative_guides WHERE id=?').bind(rawId).run().catch(() => {});
        else if (kind === 'article') await env.DB.prepare('DELETE FROM careers_articles WHERE id=?').bind(rawId).run().catch(() => {});
      }
      await purgeCareersCaches(request, ctx);
      return json({ ok: true, deleted: trashed.length });
    }

    if (action === 'generate_next_steps') {
      const draft = (body.item && typeof body.item === 'object') ? body.item : {};
      const titleEn = String(draft.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Enter Title (EN) first to generate Odisha 2026 Next Steps.' }, 400);
      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 1100,
        systemPrompt: [
          'You are CSOdisha Odisha Career Mentor AI.',
          'Generate 4 to 6 sequential, actionable Odisha 2026 Next Steps (with accurate Unicode NFC Odia translation for each step) for this career pathway or insight.',
          'Return STRICT JSON only: {"steps":[{"en":"","or":""}]}. Mention real Odisha portals (samsodisha.gov.in, opsc.gov.in, ossc.gov.in, osssc.gov.in, ojee.nic.in, scholarship.odisha.gov.in) where relevant. NEVER use bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify({
          title_en: titleEn,
          summary_en: draft.summary_en || '',
          qualification_tier: draft.qualification_tier || draft.qual_level || '',
          pillar_slug: draft.pillar_slug || '',
          admission_portal: draft.admission_portal || ''
        })
      });
      const rawSteps = (aiRes && aiRes.ok && aiRes.parsed && Array.isArray(aiRes.parsed.steps)) ? aiRes.parsed.steps : [];
      const steps = rawSteps
        .map((s) => ({ en: String((s && s.en) || '').trim(), or: String((s && s.or) || '').trim().normalize('NFC') }))
        .filter((s) => s.en)
        .slice(0, 6);
      const finalSteps = steps.length ? steps : [
        { en: `Verify official 2026 eligibility, qualification & age rules for ${titleEn}.`, or: `${titleEn} ପାଇଁ ୨୦୨୬ ସରକାରୀ ଯୋଗ୍ୟତା ଓ ବୟସ ସୀମା ଯାଞ୍ଚ କରନ୍ତୁ।` },
        { en: 'Complete One-Time Registration (OTR) / SAMS CAF with Aadhaar & Odisha e-District certificates.', or: 'ଆଧାର ଓ e-District ପ୍ରମାଣପତ୍ର ସହିତ OTR / SAMS ପଞ୍ଜୀକରଣ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।' },
        { en: 'Download the latest syllabus & PYQ sets from CSO Study Library and start structured practice.', or: 'CSO ଅଧ୍ୟୟନ ପାଠାଗାରରୁ ସିଲାବସ୍ ଓ PYQ ଡାଉନଲୋଡ୍ କରି ଅଭ୍ୟାସ ଆରମ୍ଭ କରନ୍ତୁ।' },
        { en: 'Apply for applicable Odisha State Scholarships and track live dates on CSOdisha Exam Updates.', or: 'ଓଡ଼ିଶା ରାଜ୍ୟ ବୃତ୍ତି ପାଇଁ ଆବେଦନ କରନ୍ତୁ ଓ CSOdisha ରେ ପରୀକ୍ଷା ତାରିଖ ଟ୍ରାକ୍ କରନ୍ତୁ।' }
      ];
      return json({ ok: true, steps: finalSteps, provider: (aiRes && aiRes.providerLabel) || 'career_helper' });
    }

    if (action === 'enrich_career') {
      const draft = (body.item && typeof body.item === 'object') ? body.item : {};
      const titleEn = String(draft.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Enter Title (EN) before enriching.' }, 400);
      const inferDefaults = inferOdishaCareerDefaults(draft);
      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 1400,
        systemPrompt: [
          'You are CSOdisha Careers Enrichment AI for Odisha & India career pathways.',
          'Fill ONLY empty or misclassified fields for this career item. Return STRICT JSON only: {"qualification_tier":"graduate","pillar_slug":"public-impact","ncrf_level":"Level 6","duration_text":"","orsp_level":"","salary_range":"","admission_portal":"","top_odisha_institutes":"","skills_tags":"","official_url":"","next_steps_en":["","","",""],"next_steps_or":["","","",""]}.',
          'Valid qualification_tier: 10th, 12th, iti, diploma, graduate, postgraduate. Valid pillar_slug: discovery, skills-craft, higher-studies, entrepreneurship, public-impact, growth.',
          'Use real Odisha portals (opsc.gov.in, ossc.gov.in, osssc.gov.in, samsodisha.gov.in, ojee.nic.in, ouat.ac.in, ibps.in, worldskillcenter.org) and NEVER invent fake URLs or bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify(draft)
      });
      const p = (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const validTiers = new Set(['10th', '12th', 'iti', 'diploma', 'graduate', 'postgraduate']);
      const validPillars = new Set(['discovery', 'skills-craft', 'higher-studies', 'entrepreneurship', 'public-impact', 'growth']);
      const filled = {};
      const curQual = String(draft.qualification_tier || draft.qual_level || '').trim().toLowerCase();
      if (!curQual || (curQual === '12th' && inferDefaults.forceGrad)) {
        filled.qualification_tier = validTiers.has(String(p.qualification_tier || '').trim()) ? String(p.qualification_tier).trim() : inferDefaults.qualification_tier;
      }
      if (!String(draft.pillar_slug || '').trim() || draft.pillar_slug === 'discovery') {
        const candP = String(p.pillar_slug || '').trim();
        filled.pillar_slug = validPillars.has(candP) ? candP : inferDefaults.pillar_slug;
      }
      if (!String(draft.ncrf_level || '').trim()) filled.ncrf_level = String(p.ncrf_level || inferDefaults.ncrf_level).trim();
      if (!String(draft.duration_text || '').trim()) filled.duration_text = String(p.duration_text || inferDefaults.duration_text).trim();
      if (!String(draft.orsp_level || '').trim() && (p.orsp_level || inferDefaults.orsp_level)) filled.orsp_level = String(p.orsp_level || inferDefaults.orsp_level).trim();
      if (!String(draft.salary_range || '').trim()) filled.salary_range = String(p.salary_range || inferDefaults.salary_range).trim();
      if (!String(draft.admission_portal || '').trim()) filled.admission_portal = String(p.admission_portal || inferDefaults.admission_portal).trim();
      if (!String(draft.top_odisha_institutes || '').trim()) filled.top_odisha_institutes = String(p.top_odisha_institutes || inferDefaults.top_odisha_institutes).trim();
      if (!String(draft.skills_tags || '').trim()) filled.skills_tags = String(p.skills_tags || inferDefaults.skills_tags).trim();
      if (!String(draft.official_url || '').trim()) {
        const candUrl = String(p.official_url || '').trim();
        filled.official_url = /^https?:\/\//i.test(candUrl) ? candUrl : inferDefaults.official_url;
      }
      if (!Array.isArray(draft.next_steps_en_list) || !draft.next_steps_en_list.length) {
        filled.next_steps_en_list = Array.isArray(p.next_steps_en) && p.next_steps_en.length ? p.next_steps_en.map((x) => String(x || '').trim()).filter(Boolean) : inferDefaults.next_steps_en;
        filled.next_steps_or_list = Array.isArray(p.next_steps_or) && p.next_steps_or.length ? p.next_steps_or.map((x) => String(x || '').trim().normalize('NFC')).filter(Boolean) : inferDefaults.next_steps_or;
      }
      return json({ ok: true, filled, provider: (aiRes && aiRes.providerLabel) || 'career_enricher' });
    }

    if (action === 'batch_enrich_careers') {
      const data = await loadHydratedCareers(env.DB);
      const targets = [...(data.insights || []), ...(data.pathways || [])].filter((it) => {
        const infer = inferOdishaCareerDefaults(it);
        const needsGradFix = String(it.qualification_tier || it.qual_level || '') === '12th' && infer.forceGrad;
        return needsGradFix || !it.ncrf_level || !it.salary_range || !it.top_odisha_institutes || !it.official_url || !(it.next_steps_en_list && it.next_steps_en_list.length);
      }).slice(0, 24);

      let enrichedCount = 0;
      let lastProvider = 'odisha_career_enricher';
      for (const it of targets) {
        const dflt = inferOdishaCareerDefaults(it);
        let p = {};
        if (enrichedCount < 10) {
          const aiRes = await invokeStudioAi(env, {
            task: 'suggest_and_draft',
            structuredJson: true,
            maxTokens: 900,
            systemPrompt: 'Fill missing Odisha career metadata. Return STRICT JSON: {"qualification_tier":"","pillar_slug":"","ncrf_level":"","duration_text":"","orsp_level":"","salary_range":"","top_odisha_institutes":"","skills_tags":"","official_url":"","next_steps_en":["","","",""],"next_steps_or":["","","",""]}. Never invent fake URLs.',
            userPrompt: JSON.stringify({ title_en: it.title_en, summary_en: it.summary_en, current_tier: it.qualification_tier || it.qual_level, current_pillar: it.pillar_slug })
          });
          if (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') {
            p = aiRes.parsed;
            if (aiRes.providerLabel) lastProvider = aiRes.providerLabel;
          }
        }
        const validTiers = new Set(['10th', '12th', 'iti', 'diploma', 'graduate', 'postgraduate']);
        const validPillars = new Set(['discovery', 'skills-craft', 'higher-studies', 'entrepreneurship', 'public-impact', 'growth']);
        const curTier = String(it.qualification_tier || it.qual_level || '').trim().toLowerCase();
        const nextTier = (!curTier || (curTier === '12th' && dflt.forceGrad))
          ? (validTiers.has(String(p.qualification_tier || '').trim()) ? String(p.qualification_tier).trim() : dflt.qualification_tier)
          : curTier;
        const nextPillar = (!it.pillar_slug || it.pillar_slug === 'discovery')
          ? (validPillars.has(String(p.pillar_slug || '').trim()) ? String(p.pillar_slug).trim() : dflt.pillar_slug)
          : it.pillar_slug;
        const nextNcrf = it.ncrf_level || String(p.ncrf_level || dflt.ncrf_level).trim();
        const nextDur = it.duration_text || String(p.duration_text || dflt.duration_text).trim();
        const nextOrsp = it.orsp_level || String(p.orsp_level || dflt.orsp_level).trim();
        const nextSalary = it.salary_range || String(p.salary_range || dflt.salary_range).trim();
        const nextPortal = it.admission_portal || dflt.admission_portal;
        const nextInst = it.top_odisha_institutes || String(p.top_odisha_institutes || dflt.top_odisha_institutes).trim();
        const nextUrl = it.official_url || (/^https?:\/\//i.test(String(p.official_url || '')) ? String(p.official_url).trim() : dflt.official_url);
        const nextStepsEn = (it.next_steps_en_list && it.next_steps_en_list.length)
          ? it.next_steps_en_list
          : (Array.isArray(p.next_steps_en) && p.next_steps_en.length ? p.next_steps_en.map((x) => String(x || '').trim()).filter(Boolean) : dflt.next_steps_en);
        const nextStepsOr = (it.next_steps_or_list && it.next_steps_or_list.length)
          ? it.next_steps_or_list
          : (Array.isArray(p.next_steps_or) && p.next_steps_or.length ? p.next_steps_or.map((x) => String(x || '').trim().normalize('NFC')).filter(Boolean) : dflt.next_steps_or);
        const curCross = (it.cross_links && typeof it.cross_links === 'object') ? it.cross_links : {};
        const nextCross = {
          jobs: curCross.jobs || dflt.cross_links.jobs,
          exams: curCross.exams || dflt.cross_links.exams,
          schemes: curCross.schemes || dflt.cross_links.schemes,
          utilities: curCross.utilities || dflt.cross_links.utilities,
          study: curCross.study || dflt.cross_links.study
        };
        const verifiedGov = (VERIFIED_GOV_RE.test(nextUrl) || VERIFIED_GOV_RE.test(it.brochure_pdf_url || '')) ? 1 : 0;

        await env.DB.prepare(`
          INSERT INTO career_studio_meta (
            item_key, item_kind, qualification_tier, stream_tags_json, pillar_slug, pathway_group,
            ncrf_level, duration_text, salary_range, orsp_level, admission_portal, official_url,
            brochure_pdf_url, top_odisha_institutes, next_steps_en_json, next_steps_or_json,
            progression_ids_json, cross_links_json, is_pinned, is_enabled, verified_gov, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
          ON CONFLICT(item_key) DO UPDATE SET
            qualification_tier=excluded.qualification_tier, pillar_slug=excluded.pillar_slug,
            ncrf_level=excluded.ncrf_level, duration_text=excluded.duration_text,
            salary_range=excluded.salary_range, orsp_level=excluded.orsp_level,
            admission_portal=excluded.admission_portal, official_url=excluded.official_url,
            top_odisha_institutes=excluded.top_odisha_institutes,
            next_steps_en_json=excluded.next_steps_en_json, next_steps_or_json=excluded.next_steps_or_json,
            cross_links_json=excluded.cross_links_json, verified_gov=excluded.verified_gov, updated_at=excluded.updated_at
        `).bind(
          it.item_key, it.item_kind, nextTier, JSON.stringify(it.stream_tags || ['any']), nextPillar,
          it.pathway_group || it.career_format || 'guide', nextNcrf, nextDur, nextSalary, nextOrsp,
          nextPortal, nextUrl, it.brochure_pdf_url || '', nextInst,
          JSON.stringify(nextStepsEn), JSON.stringify(nextStepsOr),
          JSON.stringify(it.progression_ids || []), JSON.stringify(nextCross),
          it.is_pinned ? 1 : 0, it.is_enabled ? 1 : 0, verifiedGov, nowIso
        ).run().catch(() => {});

        if (it.item_key.startsWith('guide:')) {
          await env.DB.prepare('UPDATE informative_guides SET pursuit_pillar=?, updated_at=? WHERE id=?').bind(nextPillar, nowIso, it.id).run().catch(() => {});
        } else if (it.item_key.startsWith('path:')) {
          const nextSkills = it.skills_tags || String(p.skills_tags || dflt.skills_tags).trim();
          await env.DB.prepare('UPDATE career_qualification_paths SET qual_level=?, related_pillar=?, skills_tags=?, next_steps_en=?, next_steps_or=?, updated_at=? WHERE id=?')
            .bind(nextTier, nextPillar, nextSkills, nextStepsEn.join('\n'), nextStepsOr.join('\n'), nowIso, it.id).run().catch(() => {});
        }
        enrichedCount += 1;
      }

      await purgeCareersCaches(request, ctx);
      return json({ ok: true, enrichedCount, totalScanned: targets.length, provider: lastProvider });
    }

    if (action === 'bulk_action' && Array.isArray(body.item_keys)) {
      const op = String(body.op || '');
      for (const k of body.item_keys.slice(0, 100)) {
        const [kind, rawId] = String(k).split(':');
        if (op === 'publish') {
          if (kind === 'path') await env.DB.prepare("UPDATE career_qualification_paths SET status='published', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare("UPDATE informative_guides SET status='published', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'article') await env.DB.prepare("UPDATE careers_articles SET status='published', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=1, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso).run();
        } else if (op === 'draft') {
          if (kind === 'path') await env.DB.prepare("UPDATE career_qualification_paths SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare("UPDATE informative_guides SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'article') await env.DB.prepare("UPDATE careers_articles SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, ?, 0, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=0, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso).run();
        } else if (op === 'assign_pillar' && body.pillar_slug) {
          const p = String(body.pillar_slug).trim().toLowerCase();
          if (kind === 'path') await env.DB.prepare('UPDATE career_qualification_paths SET related_pillar=?, updated_at=? WHERE id=?').bind(p, nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare('UPDATE informative_guides SET pursuit_pillar=?, updated_at=? WHERE id=?').bind(p, nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, pillar_slug, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(item_key) DO UPDATE SET pillar_slug=excluded.pillar_slug, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', p, nowIso).run();
        } else if (op === 'trash') {
          if (kind === 'path') await env.DB.prepare("UPDATE career_qualification_paths SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare("UPDATE informative_guides SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, deleted_at, updated_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso, nowIso).run();
        }
      }
      return json({ ok: true, count: body.item_keys.length });
    }

    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM career_revisions WHERE id = ?', [body.revision_id]);
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const s = parseJson(rev.snapshot_json, {});
      const [kind, rawId] = String(rev.item_key).split(':');
      if (kind === 'path' && s.title_en) {
        await env.DB.prepare('UPDATE career_qualification_paths SET qual_level=?, stream_key=?, stream_label_en=?, stream_label_or=?, pathway_bucket=?, title_en=?, title_or=?, summary_en=?, summary_or=?, next_steps_en=?, next_steps_or=?, related_pillar=?, status=?, updated_at=? WHERE id=?')
          .bind(s.qual_level || '12th', s.stream_key || 'any', s.stream_label_en || 'Any Stream', s.stream_label_or || '', s.pathway_bucket || 'direct-roles', s.title_en, s.title_or || '', s.summary_en || '', s.summary_or || '', s.next_steps_en || '', s.next_steps_or || '', s.related_pillar || 'discovery', s.status || 'published', nowIso, rawId).run();
      } else if (kind === 'guide' && s.title_en) {
        await env.DB.prepare('UPDATE informative_guides SET title_en=?, title_or=?, summary_en=?, summary_or=?, body_en=?, body_or=?, career_format=?, pursuit_pillar=?, status=?, updated_at=? WHERE id=?')
          .bind(s.title_en, s.title_or || '', s.summary_en || '', s.summary_or || '', s.body_en || '', s.body_or || '', s.career_format || 'guide', s.pursuit_pillar || 'discovery', s.status || 'published', nowIso, rawId).run();
      }
      return json({ ok: true });
    }

    if (action === 'verify_links') {
      const origin = new URL(request.url).origin;
      const metaRows = await safeAll(env.DB, "SELECT item_key, official_url, brochure_pdf_url FROM career_studio_meta WHERE deleted_at = '' AND (official_url != '' OR brochure_pdf_url != '') LIMIT 40");
      const results = {};
      let okCount = 0;
      let brokenCount = 0;
      await Promise.all(metaRows.map(async (r) => {
        const u = String(r.official_url || r.brochure_pdf_url || '').trim();
        const checkUrl = u.startsWith('/') ? `${origin}${u}` : u;
        if (!/^https?:\/\//i.test(checkUrl)) {
          results[r.item_key] = { id: r.item_key, ok: false, status: 400, latencyMs: 1, ms: 1, url: u };
          brokenCount += 1;
          return;
        }
        const t0 = Date.now();
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
        try {
          let resp = await fetch(checkUrl, { method: 'HEAD', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined });
          if (resp.status === 405 || resp.status === 501) {
            resp = await fetch(checkUrl, { method: 'GET', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined });
          }
          const latencyMs = Math.max(1, Date.now() - t0);
          const isOk = resp.status >= 200 && resp.status < 400;
          results[r.item_key] = { id: r.item_key, ok: isOk, status: resp.status, latencyMs, ms: latencyMs, url: u };
          if (isOk) okCount += 1;
          else brokenCount += 1;
        } catch {
          const latencyMs = Math.max(1, Date.now() - t0);
          results[r.item_key] = { id: r.item_key, ok: false, status: 0, latencyMs, ms: latencyMs, url: u };
          brokenCount += 1;
        } finally {
          if (timer) clearTimeout(timer);
        }
      }));
      return json({ ok: true, results, checked: metaRows.length, okCount, brokenCount });
    }

    if (action === 'save_portal_config' || action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare("INSERT INTO careers_portal_config (config_key, config_json, updated_at) VALUES ('portal_settings', ?, ?) ON CONFLICT(config_key) DO UPDATE SET config_json=excluded.config_json, updated_at=excluded.updated_at")
        .bind(JSON.stringify(cfg), nowIso).run();
      await purgeCareersCaches(request, ctx);
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (action === 'export_config') {
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB), exportedAt: nowIso });
    }

    if (action === 'ping_indexing') {
      const data = await loadHydratedCareers(env.DB);
      const urls = [
        'https://csodisha.com/careers/',
        'https://csodisha.com/careers/by-qualification/',
        ...data.insights.filter((i) => i.status === 'published' && i.slug).slice(0, 20).map((i) => `https://csodisha.com/careers/${encodeURIComponent(i.slug)}`)
      ];
      let indexNowStatus = 'queued';
      try {
        const key = String(env.INDEXNOW_KEY || '').trim();
        if (key) {
          const r = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ host: 'csodisha.com', key, urlList: urls })
          });
          indexNowStatus = `HTTP ${r.status}`;
        }
      } catch {
        indexNowStatus = 'queued';
      }
      return json({ ok: true, indexNow: { status: indexNowStatus, count: urls.length, urls } });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

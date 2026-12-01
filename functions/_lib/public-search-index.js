/**
 * Common Sense Odisha — Lightweight Cached Public Search Index Endpoint (v396)
 * Endpoint: GET /api/public/search-index
 * Backed by Cloudflare D1 (`job_articles` + `informative_guides`) + core operational hubs.
 * Lean payload (< 60 KB gzipped), edge-cached (max-age=300, s-maxage=900, swr=3600),
 * and immediately purged on every Admin Studio save.
 */

export const SITE_ORIGIN = 'https://csodisha.com';

export const CORE_SEARCH_HUBS = [
  {
    id: 'hub:jobs',
    url: '/jobs/',
    title_en: 'Live Jobs & Recruitment Openings',
    title_or: 'ଲାଇଭ୍ ଚାକିରି ଓ ନିଯୁକ୍ତି',
    org: 'OPSC · OSSC · OSSSC · OAVS · Central',
    district: 'All 30 Odisha Districts',
    keywords: 'jobs recruitment vacancy notification opsc ossc osssc oavs police railway banking walk-in'
  },
  {
    id: 'hub:jobs-teaching',
    url: '/jobs/teaching/',
    title_en: 'Teaching Jobs in Odisha',
    title_or: 'ଶିକ୍ଷକ ଚାକିରି',
    org: 'Schools · Colleges · Universities',
    district: 'All Odisha',
    keywords: 'teaching teacher faculty lecturer guest faculty pgt tgt b.ed itep'
  },
  {
    id: 'hub:jobs-odisha-govt',
    url: '/jobs/odisha-govt/',
    title_en: 'Odisha Govt Jobs',
    title_or: 'ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି',
    org: 'OPSC · OSSC · OSSSC',
    district: 'All Odisha',
    keywords: 'odisha government jobs opsc ossc osssc state'
  },
  {
    id: 'hub:jobs-central-govt',
    url: '/jobs/central-govt/',
    title_en: 'Central Govt Jobs',
    title_or: 'କେନ୍ଦ୍ର ସରକାରୀ ଚାକିରି',
    org: 'UPSC · SSC · Railways · NVS',
    district: 'All India',
    keywords: 'central government jobs upsc ssc railway nvs kvs'
  },
  {
    id: 'hub:jobs-district-walkin',
    url: '/jobs/district-walkin/',
    title_en: 'District Walk-in Interviews',
    title_or: 'ଜିଲ୍ଲା ୱାକ୍-ଇନ୍',
    org: 'District Offices · NHM · Colleges',
    district: '30 Districts',
    keywords: 'walk-in interview district contractual'
  },
  {
    id: 'hub:jobs-private',
    url: '/jobs/private/',
    title_en: 'Private Sector Jobs',
    title_or: 'ଘରୋଇ ଚାକିରି',
    org: 'Private employers',
    district: 'Odisha',
    keywords: 'private jobs company fresher'
  },
  {
    id: 'hub:jobs-apprenticeships',
    url: '/jobs/apprenticeships/',
    title_en: 'Apprenticeships (NAPS / NATS)',
    title_or: 'ଅପ୍ରେଣ୍ଟିସ୍',
    org: 'NAPS · NATS',
    district: 'Odisha',
    keywords: 'apprenticeship naps nats stipend iti diploma'
  },
  {
    id: 'hub:careers',
    url: '/careers/',
    title_en: 'Career Guides & Roadmaps',
    title_or: 'କ୍ୟାରିୟର୍ ଗାଇଡ୍',
    org: 'Editorial Career Guides',
    district: 'All Odisha & National',
    keywords: 'careers roadmap guide blog after 10th +2 graduate'
  },
  {
    id: 'hub:careers-by-qualification',
    url: '/careers/by-qualification/',
    title_en: 'Career by Qualification — What Can I Be?',
    title_or: 'ଯୋଗ୍ୟତା ଅନୁସାରେ କ୍ୟାରିୟର୍',
    org: 'CSOdisha Career Desk',
    district: 'All Odisha & National',
    keywords: 'what can i be career by qualification 10th 12th +2 iti diploma graduate postgraduate pcm pcb commerce arts options after',
  },
  {
    id: 'hub:schemes',
    url: '/schemes/',
    title_en: 'Schemes, Scholarships & Benefits Guides',
    title_or: 'ଯୋଜନା, ବୃତ୍ତି ଓ ସୁବିଧା',
    org: 'Govt. of Odisha · Central',
    district: 'All 30 Odisha Districts',
    keywords: 'schemes subhadra kalia bsky ration dbt welfare scholarship benefits'
  },
  {
    id: 'hub:schemes-eligibility-checker',
    url: '/schemes/eligibility-checker/',
    title_en: 'Check Scheme Eligibility — Odisha & Central Welfare Checker',
    title_or: 'ଯୋଜନା ଯୋଗ୍ୟତା ଯାଞ୍ଚ କରନ୍ତୁ',
    org: 'Govt. of Odisha · Central',
    district: 'All 30 Odisha Districts',
    keywords: 'check scheme eligibility finder subhadra cm-kisan gjay mbpy ration income women farmer senior citizen'
  },
  {
    id: 'hub:schemes-scholarship-finder',
    url: '/schemes/scholarship-finder/',
    title_en: 'Odisha Scholarship Finder (AY 2026–27) — OSSP & NSP',
    title_or: 'ଓଡ଼ିଶା ଛାତ୍ରବୃତ୍ତି ଖୋଜାଳି (AY 2026–27)',
    org: 'OSSP · NSP · Higher Education · ST & SC Dept',
    district: 'All 30 Odisha Districts',
    keywords: 'scholarship finder ossp nsp post-matric pre-matric e-medhabruti gssy krushi vidya nidhi nirman shramik sudakshya 2026-27 deadline'
  },
  {
    id: 'hub:study-library',
    url: '/study-library/',
    title_en: 'Study Library — School Desk, Notes, GK, CA PDFs, Syllabus & PYQs',
    title_or: 'ଅଧ୍ୟୟନ ପାଠାଗାର — ସ୍କୁଲ୍ ଡେସ୍କ୍ ଓ ପରୀକ୍ଷା ପ୍ରସ୍ତୁତି',
    org: 'Common Sense Odisha',
    district: 'All Odisha',
    keywords: 'study library school desk nursery class 10 12 syllabus pyq pyqs notes gk current affairs vidya daan'
  },
  {
    id: 'hub:study-school',
    url: '/study-library/school/',
    title_en: 'CSO School Desk (Nursery–12) — SCERT, BSE Odisha, CHSE +2 & NCERT',
    title_or: 'CSO ସ୍କୁଲ୍ ଡେସ୍କ୍ (ନର୍ସରୀ–୧୨)',
    org: 'SCERT · BSE Odisha · CHSE · NCERT',
    district: 'All 30 Odisha Districts',
    keywords: 'school desk nursery balvatika class 1 5 8 10 12 scert bse chse ncert textbook worksheet sample paper nmms nrts'
  },
  {
    id: 'hub:study-notes',
    url: '/study-library/notes/',
    title_en: 'Subject-Wise Study Notes',
    title_or: 'ବିଷୟ-ଭିତ୍ତିକ ଅଧ୍ୟୟନ ନୋଟ୍ସ',
    org: 'Common Sense Odisha',
    district: 'All Odisha',
    keywords: 'notes subject odia grammar translation general studies arithmetic reasoning computer practical pedagogy pdf'
  },
  {
    id: 'hub:study-gk',
    url: '/study-library/gk/',
    title_en: 'General Knowledge (GK) — Odisha 30 Districts, Rivers, Heritage & India GK',
    title_or: 'ସାଧାରଣ ଜ୍ଞାନ (ଓଡ଼ିଶା ଓ ଭାରତ GK)',
    org: 'Common Sense Odisha',
    district: 'All 30 Odisha Districts',
    keywords: 'gk general knowledge odisha 30 districts rivers dams temples heritage gi tags history geography polity'
  },
  {
    id: 'hub:study-current-affairs',
    url: '/study-library/current-affairs/',
    title_en: 'Current Affairs (PDFs) — Monthly, Weekly & Odisha Budget Compilations',
    title_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ (PDF)',
    org: 'Common Sense Odisha',
    district: 'All Odisha & National',
    keywords: 'current affairs pdf monthly weekly capsule odisha budget economic survey 2026'
  },
  {
    id: 'hub:study-syllabus',
    url: '/study-library/syllabus/',
    title_en: 'Exam Syllabus & Marking Pattern',
    title_or: 'ପରୀକ୍ଷା ସିଲାବସ୍ ଓ ପ୍ୟାଟର୍ଣ୍ଣ',
    org: 'Common Sense Odisha',
    district: 'All Odisha',
    keywords: 'syllabus exam pattern marking scheme negative marking opsc ossc osssc otet osstet ctet'
  },
  {
    id: 'hub:study-pyqs',
    url: '/study-library/pyqs/',
    title_en: 'Previous Year Question Papers (PYQs)',
    title_or: 'ପୂର୍ବ ବର୍ଷ ପ୍ରଶ୍ନପତ୍ର (PYQs)',
    org: 'Common Sense Odisha',
    district: 'All Odisha',
    keywords: 'pyq pyqs previous year question papers shift wise answer key pdf'
  },
  {
    id: 'hub:study-share',
    url: '/study-library/share/',
    title_en: 'CSO Vidya Daan — Share & Request Notes, Books & PYQs',
    title_or: 'CSO ବିଦ୍ୟା ଦାନ — ନୋଟ୍ସ ସେୟାର ଓ ଅନୁରୋଧ',
    org: 'CSO Community Desk',
    district: 'All 30 Odisha Districts',
    keywords: 'vidya daan share notes upload pdf request book pyq wishlist community contributor'
  },
  {
    id: 'hub:exam-updates',
    url: '/exam-updates/',
    title_en: 'Exam Updates, Admit Cards, Answer Keys & Results',
    title_or: 'ପରୀକ୍ଷା ସୂଚନା, ଆଡମିଟ୍ କାର୍ଡ, ଉତ୍ତର କୁଞ୍ଜି ଓ ଫଳାଫଳ',
    org: 'BSE Odisha · CBSE · NTA · OPSC · OSSC · OSSSC',
    district: 'All Odisha & National',
    keywords: 'exam updates exam dates admit card city slip result scorecard answer key ctet osstet otet ugc net'
  },
  {
    id: 'hub:utilities',
    url: '/utilities/',
    title_en: 'Citizen & Exam Utilities (24 Free On-Device Tools)',
    title_or: 'ନାଗରିକ ଓ ପରୀକ୍ଷା ଉପକରଣ (୨୪ ମାଗଣା ଟୁଲ୍)',
    org: 'Common Sense Odisha',
    district: 'All 30 Odisha Districts',
    keywords: 'utilities age calculator photo resizer pdf compressor resume maker odisha atlas land converter cgpa orsp salary solar ifsc'
  },
  { id: 'hub:util-odisha-atlas', url: '/utilities/odisha-atlas', title_en: 'Odisha 30-District & 314-Block Atlas', title_or: 'ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ଆଟଲାସ୍', org: 'CSO Atlas', district: 'All 30 Districts', keywords: 'odisha atlas 30 districts 314 blocks tehsil division collectorate gi tag' },
  { id: 'hub:util-pincode-finder', url: '/utilities/pincode-finder', title_en: 'Odisha PIN Code Finder', title_or: 'ଓଡ଼ିଶା ପିନ୍ କୋଡ୍ ଖୋଜାଳି', org: 'CSO Utilities', district: 'All 30 Districts', keywords: 'pincode pin code 751 753 768 odisha post office' },
  { id: 'hub:util-land-converter', url: '/utilities/odisha-land-converter', title_en: 'Odisha Land Unit Converter (Acre / Decimal / Guntha)', title_or: 'ଓଡ଼ିଶା ଜମି ମାପ ଗଣକ', org: 'CSO Utilities', district: 'Odisha & Khordha', keywords: 'land converter acre decimal guntha khordha bhubaneswar bhulekh ror sqft' },
  { id: 'hub:util-photo-resizer', url: '/utilities/photo-resizer', title_en: 'Exam Photo & Signature Resizer (OSSSC / OPSC / OSSC / SSC)', title_or: 'ଫଟୋ ଓ ଦସ୍ତଖତ ରିସାଇଜର୍', org: 'CSO Studio', district: 'Online', keywords: 'photo resizer signature cleaner kb floor guard name date stamp opsc ossc osssc ssc upsc' },
  { id: 'hub:util-passport-sheet', url: '/utilities/passport-photo-sheet', title_en: 'Passport Photo Print Sheet (4×6 & A4)', title_or: 'ପାସପୋର୍ଟ ଫଟୋ ପ୍ରିଣ୍ଟ ସିଟ୍', org: 'CSO Studio', district: 'Online', keywords: 'passport photo sheet 4x6 a4 6 8 12 copies print' },
  { id: 'hub:util-pdf-compressor', url: '/utilities/pdf-compressor', title_en: 'PDF Compressor, Split & Merge (100/200/500 KB)', title_or: 'PDF କମ୍ପ୍ରେସର୍ ଓ ମର୍ଜର୍', org: 'CSO Studio', district: 'Online', keywords: 'pdf compressor split merge 100kb 200kb 500kb 1mb certificate' },
  { id: 'hub:util-images-to-pdf', url: '/utilities/images-to-pdf', title_en: 'Images to A4 PDF Maker', title_or: 'ଫଟୋରୁ A4 PDF ନିର୍ମାତା', org: 'CSO Studio', district: 'Online', keywords: 'images to pdf a4 certificate marksheet bundle' },
  { id: 'hub:util-media-converter', url: '/utilities/media-converter', title_en: 'Image Format & DPI Converter (JPG ↔ PNG ↔ WebP)', title_or: 'ଇମେଜ୍ ଫର୍ମାଟ୍ କନଭର୍ଟର୍', org: 'CSO Studio', district: 'Online', keywords: 'jpg png webp image converter dpi resize' },
  { id: 'hub:util-doc-scanner', url: '/utilities/document-scanner', title_en: 'Document & Certificate Scanner', title_or: 'ପ୍ରମାଣପତ୍ର ସ୍କାନର୍', org: 'CSO Studio', district: 'Online', keywords: 'document scanner certificate grayscale deskew a4 pdf' },
  { id: 'hub:util-resume-maker', url: '/utilities/resume-maker', title_en: 'Odisha Resume & Teaching Biodata Maker', title_or: 'ରେଜ୍ୟୁମେ ଓ ବାୟୋଡାଟା ନିର୍ମାତା', org: 'CSO Studio', district: 'Odisha', keywords: 'resume maker cv biodata fresher ats teaching guest faculty a4 pdf' },
  { id: 'hub:util-age-calc', url: '/utilities/age-calculator', title_en: 'Age-on-Cutoff Calculator (Odisha Relaxations)', title_or: 'କଟ୍-ଅଫ୍ ବୟସ ଗଣକ', org: 'CSO Calculators', district: 'Odisha', keywords: 'age calculator cutoff date sc st sebc women pwbd ex-servicemen relaxation' },
  { id: 'hub:util-neg-mark', url: '/utilities/negative-marking-calculator', title_en: 'Negative Marking Score Simulator', title_or: 'ନେଗେଟିଭ୍ ମାର୍କିଂ ଗଣକ', org: 'CSO Calculators', district: 'Odisha', keywords: 'negative marking 0.25 0.33 0.50 net score simulator' },
  { id: 'hub:util-cgpa', url: '/utilities/cgpa-percentage-converter', title_en: 'CGPA to Percentage Converter (BPUT / Utkal / CBCS)', title_or: 'CGPA ରୁ ଶତକଡ଼ା ଗଣକ', org: 'CSO Calculators', district: 'Odisha', keywords: 'cgpa percentage converter bput utkal sambalpur berhampur rama devi cbcs chse bse' },
  { id: 'hub:util-salary', url: '/utilities/odisha-salary-calculator', title_en: 'Odisha ORSP 2017 Salary Calculator', title_or: 'ଓଡ଼ିଶା ORSP ଦରମା ଗଣକ', org: 'CSO Calculators', district: 'Odisha', keywords: 'odisha salary calculator orsp 2017 level pay matrix da hra nps gis' },
  { id: 'hub:util-pet', url: '/utilities/pet-physical-checker', title_en: 'Police, Forest Guard & Excise PET Checker', title_or: 'ପୋଲିସ୍ / ଫରେଷ୍ଟ PET ଯାଞ୍ଚ', org: 'CSO Calculators', district: 'Odisha', keywords: 'pet pmt physical height weight chest running odisha police forest guard excise' },
  { id: 'hub:util-odia-typing', url: '/utilities/odia-typing-counter', title_en: 'Odia Phonetic Typing Pad & Word Counter', title_or: 'ଓଡ଼ିଆ ଟାଇପିଂ ଓ ଶବ୍ଦ ଗଣକ', org: 'CSO Calculators', district: 'Odisha', keywords: 'odia typing phonetic unicode word character counter reading time' },
  { id: 'hub:util-elec-solar', url: '/utilities/electricity-solar-calculator', title_en: 'Odisha Electricity Bill & PM Surya Ghar Solar Calculator', title_or: 'ବିଦ୍ୟୁତ୍ ବିଲ୍ ଓ ସୋଲାର ଗଣକ', org: 'CSO Calculators', district: 'Odisha', keywords: 'electricity bill tpcodl tpnodl tpsodl tpwodl pm surya ghar rooftop solar subsidy 78000' },
  { id: 'hub:util-govt-portals', url: '/utilities/govt-portals', title_en: 'Verified Odisha .gov.in Portals Directory', title_or: 'ଯାଞ୍ଚିତ .gov.in ପୋର୍ଟାଲ୍', org: 'Govt of Odisha', district: 'Odisha', keywords: 'gov.in nic.in bhulekh edistrict sams ossp odisha one serviceplus parivahan oswas digilocker' },
  { id: 'hub:util-edistrict', url: '/utilities/edistrict-certificate-helper', title_en: 'e-District Certificate Document & Validity Helper', title_or: 'ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ପ୍ରମାଣପତ୍ର ସହାୟକ', org: 'e-District Odisha', district: 'Odisha', keywords: 'edistrict resident income caste sebc legal heir certificate validity documents' },
  { id: 'hub:util-dbt-ifsc', url: '/utilities/dbt-ifsc-lookup', title_en: 'Odisha Bank IFSC Lookup & NPCI DBT Seeding Guide', title_or: 'DBT, NPCI ଓ IFSC ଖୋଜାଳି', org: 'CSO Citizen Desk', district: 'Odisha', keywords: 'ifsc micr sbi uco pnb ogb ugb npci aadhaar dbt seeding subhadra' },
  { id: 'hub:util-apaar', url: '/utilities/apaar-abc-id-helper', title_en: 'APAAR / ABC ID & DigiLocker Match Checker', title_or: 'APAAR / ABC ID ସହାୟକ', org: 'CSO Education Desk', district: 'Odisha', keywords: 'apaar id abc id digilocker udise pen name dob match checker' },
  { id: 'hub:util-calendar', url: '/utilities/calendar', title_en: 'Odisha Holiday & Exam Calendar (2026–27)', title_or: 'ଓଡ଼ିଶା ଛୁଟି ଓ ପରୀକ୍ଷା କ୍ୟାଲେଣ୍ଡର୍', org: 'Govt of Odisha', district: 'Odisha', keywords: 'odisha holiday calendar 2026 2027 gazetted optional bank exam window ics' },
  { id: 'hub:util-helplines', url: '/utilities/helplines', title_en: 'Odisha Emergency & Citizen Helplines (112 / 104 / 181 / 1930 / 155335)', title_or: 'ଓଡ଼ିଶା ଜରୁରୀକାଳୀନ ହେଲ୍ପଲାଇନ୍', org: 'Odisha Helplines', district: 'Odisha', keywords: 'helpline 112 104 181 1930 155335 1800-121-8242 14678 cyber crime' },
  { id: 'hub:util-otr-checklist', url: '/utilities/otr-document-checklist', title_en: 'OPSC / OSSC / OSSSC OTR Document Checklist', title_or: 'OTR କାଗଜପତ୍ର ତାଲିକା', org: 'CSO Exam Desk', district: 'Odisha', keywords: 'otr checklist opsc ossc osssc document verification' },
  {
    id: 'hub:odisha-atlas',
    url: '/utilities/#odisha-atlas',
    title_en: 'Odisha 30-District & 314-Block Atlas',
    title_or: 'ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ଆଟଲାସ୍',
    org: 'Odisha GK & Districts',
    district: 'Angul Balangir Balasore Bargarh Bhadrak Boudh Cuttack Deogarh Dhenkanal Gajapati Ganjam Jagatsinghpur Jajpur Jharsuguda Kalahandi Kandhamal Kendrapara Kendujhar Khordha Koraput Malkangiri Mayurbhanj Nabarangpur Nayagarh Nuapada Puri Rayagada Sambalpur Subarnapur Sundargarh',
    keywords: 'odisha districts 30 districts 314 blocks atlas'
  },
  {
    id: 'hub:guides',
    url: '/guides/',
    title_en: 'Informative Guides & Exam Handbooks',
    title_or: 'ସୂଚନାମୂଳକ ମାର୍ଗଦର୍ଶିକା',
    org: 'Common Sense Odisha',
    district: 'All Odisha',
    keywords: 'guides handbook how-to exam strategy'
  },
  {
    id: 'hub:updates',
    url: '/updates/',
    title_en: 'All Odisha Updates & Newsroom',
    title_or: 'ସମସ୍ତ ଓଡ଼ିଶା ଅପଡେଟ୍',
    org: 'Common Sense Odisha',
    district: 'All Odisha & National',
    keywords: 'updates newsroom archive latest jobs exams results guides'
  },
  {
    id: 'hub:current-affairs',
    url: '/current-affairs/',
    title_en: 'Daily Odisha & National Current Affairs',
    title_or: 'ଦୈନିକ ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ',
    org: 'Common Sense Odisha',
    district: 'All Odisha',
    keywords: 'current affairs daily news capsule gk odisha'
  },
  {
    id: 'hub:community',
    url: '/community/',
    title_en: 'Community Hub & Aspirant Forum',
    title_or: 'ସମୁଦାୟ ହବ୍ ଓ ଫୋରମ୍',
    org: 'Odisha Aspirant Community',
    district: 'All 30 Districts',
    keywords: 'community discussion q&a study groups success stories mentorship doubt logistics'
  },
  {
    id: 'hub:community-join',
    url: '/community/join',
    title_en: 'Join Community & Alert Channels',
    title_or: 'ସମୁଦାୟରେ ଯୋଗ ଦିଅନ୍ତୁ',
    org: 'CSOdisha Community Desk',
    district: 'All 30 Districts',
    keywords: 'join telegram whatsapp district helper dpdp consent alert invite'
  },
  {
    id: 'hub:community-ask-doubt',
    url: '/community/ask-doubt',
    title_en: 'Ask a Doubt / Exam Q&A',
    title_or: 'ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ / ପରୀକ୍ଷା Q&A',
    org: 'CSOdisha Doubt Desk',
    district: 'All 30 Districts',
    keywords: 'ask doubt question exam center travel logistics ticket cso-q'
  },
  {
    id: 'hub:community-exam-reviews',
    url: '/community/exam-reviews',
    title_en: 'Exam Reviews & Multi-Shift CBT Analysis',
    title_or: 'ପରୀକ୍ଷା ସମୀକ୍ଷା ଓ ସିଫ୍ଟ ବିଶ୍ଳେଷଣ',
    org: 'CSOdisha CBT Poll',
    district: 'All 30 Districts',
    keywords: 'exam review cbt shift analysis good attempts normalization ur sebc sc st'
  },
  {
    id: 'hub:community-success-stories',
    url: '/community/success-stories',
    title_en: 'Success Stories & Topper Notes',
    title_or: 'ସଫଳତା କାହାଣୀ ଓ ଟପର୍ ନୋଟ୍ସ',
    org: 'Odisha Exam Qualifiers',
    district: 'All 30 Districts',
    keywords: 'success story topper booklist strategy opsc ossc osssc qualifier'
  },
  {
    id: 'hub:community-report-correction',
    url: '/community/report-correction',
    title_en: 'Report a Correction / Dead Link',
    title_or: 'ସଂଶୋଧନ / ତ୍ରୁଟି ରିପୋର୍ଟ',
    org: 'CSOdisha Editorial Desk',
    district: 'All Odisha',
    keywords: 'report correction outdated date broken link dead link error cso-r'
  },
  {
    id: 'hub:community-channels',
    url: '/community/channels',
    title_en: 'Official Channels & Verified District Helpers',
    title_or: 'ଅଫିସିଆଲ୍ ଚ୍ୟାନେଲ୍ ତାଲିକା',
    org: 'CSOdisha Official',
    district: 'All 30 Districts',
    keywords: 'telegram whatsapp youtube official channels verified district helpers'
  },
  {
    id: 'hub:about',
    url: '/about/',
    title_en: 'About Common Sense Odisha & Transparency Charter',
    title_or: 'ଆମ ବିଷୟରେ',
    org: 'Common Sense Odisha',
    district: 'Odisha',
    keywords: 'about aim objectives creator mission transparency stats charter'
  },
  {
    id: 'hub:about-editorial-policy',
    url: '/about/editorial-policy',
    title_en: 'Editorial Policy & 3-Step Fact-Checking Workflow',
    title_or: 'ସମ୍ପାଦକୀୟ ଓ ଯାଞ୍ଚ ନୀତି',
    org: 'CSOdisha Editorial Desk',
    district: 'Odisha',
    keywords: 'editorial policy fact checking verification gazette gov.in corrigendum sla'
  },
  {
    id: 'hub:about-disclaimer',
    url: '/about/disclaimer',
    title_en: 'Official Sources Disclaimer & .gov.in URL Authenticity Checker',
    title_or: 'ଅଫିସିଆଲ୍ ସୂତ୍ର ଓ ଅସ୍ୱୀକାର',
    org: 'CSOdisha Trust Desk',
    district: 'Odisha',
    keywords: 'disclaimer anti scam fake link checker gov.in nic.in non-government'
  },
  {
    id: 'hub:about-privacy-policy',
    url: '/about/privacy-policy',
    title_en: 'Privacy Policy, DPDP Rules 2025 & Browser Storage Inspector',
    title_or: 'ଗୋପନୀୟତା ଓ DPDP ନୀତି',
    org: 'CSOdisha Privacy Compliance',
    district: 'Odisha',
    keywords: 'privacy policy dpdp 2023 2025 gsr 846 localstorage sessionstorage clear data'
  },
  {
    id: 'hub:about-terms',
    url: '/about/terms',
    title_en: 'Terms of Use & IT (Intermediary Guidelines) Rules 2021',
    title_or: 'ବ୍ୟବହାର ସର୍ତ୍ତାବଳୀ',
    org: 'CSOdisha Legal Desk',
    district: 'Odisha',
    keywords: 'terms of use it rules 2021 intermediary guidelines copyright fair usage'
  },
  {
    id: 'hub:about-contact',
    url: '/about/contact',
    title_en: 'Contact & Statutory Grievance Officer Desk (CSO-G*)',
    title_or: 'ଯୋଗାଯୋଗ ଓ ଅଭିଯୋଗ ଅଧିକାରୀ',
    org: 'CSOdisha Grievance Officer',
    district: 'Odisha',
    keywords: 'contact grievance officer dpdp it rules takedown cso-g ticket 24h 15 day sla'
  },
  {
    id: 'hub:about-advertise',
    url: '/about/advertise',
    title_en: 'Advertise & Institutional Partnerships (CCPA Compliant)',
    title_or: 'ବିଜ୍ଞାପନ ଓ ସହଭାଗିତା',
    org: 'CSOdisha Partnerships',
    district: 'Odisha',
    keywords: 'advertise sponsor institutional partnership ccpa dark patterns'
  }
];

function cleanStr(raw, maxLen = 180) {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_`~>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function classifyJobType(stageRaw) {
  const st = String(stageRaw || '').toLowerCase().trim();
  if (st === 'result') {
    return { type: 'result', label_en: 'Exam Result', label_or: 'ପରୀକ୍ଷା ଫଳାଫଳ' };
  }
  if (st === 'admit_card' || st === 'exam_date' || st === 'answer_key') {
    return { type: 'exam_update', label_en: 'Exam & Admit Card', label_or: 'ପରୀକ୍ଷା ଓ ଆଡମିଟ୍ କାର୍ଡ' };
  }
  if (st === 'current_affairs') {
    return { type: 'current_affairs', label_en: 'Current Affairs', label_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ' };
  }
  return { type: 'job_alert', label_en: 'Job Alert', label_or: 'ଚାକିରି ବିଜ୍ଞପ୍ତି' };
}

export function buildSearchIndexRecords({ jobRows = [], guideRows = [], careerRows = [], schemeRows = [], studyRows = [], caRows = [], examUpdateRows = [] }) {
  const items = [];
  const seen = new Set();

  for (const r of (Array.isArray(jobRows) ? jobRows : [])) {
    if (!r || !r.slug) continue;
    if (r.is_published !== undefined && Number(r.is_published) !== 1) continue;
    const slug = String(r.slug).trim();
    const url = `/jobs/${encodeURIComponent(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    const cls = classifyJobType(r.lifecycle_stage);
    const deadlineIso = cleanStr(r.last_date || r.exam_date || '', 24);
    const kw = cleanStr([
      r.advt_number,
      r.sector_badge,
      r.organisation_en,
      r.organisation_or,
      r.location_district,
      r.qualification_level,
      r.qualification_summary,
      r.summary_en
    ].filter(Boolean).join(' '), 280);

    items.push({
      id: `job:${slug}`,
      type: cls.type,
      url,
      title_en: cleanStr(r.title_en, 180),
      title_or: cleanStr(r.title_or, 220),
      org: cleanStr(r.organisation_en || r.sector_badge || 'Odisha Govt', 100),
      district: cleanStr(r.location_district || 'All Odisha', 80),
      category_label_en: cls.label_en,
      category_label_or: cls.label_or,
      deadline_iso: deadlineIso,
      deadline_label: deadlineIso ? (cls.type === 'result' ? 'OMR / Window' : (cls.type === 'exam_update' ? 'Exam Date' : 'Last Date')) : '',
      keywords: kw,
      updated_at: String(r.updated_at || r.published_at || '')
    });
  }

  for (const g of (Array.isArray(guideRows) ? guideRows : [])) {
    if (!g || !g.slug) continue;
    if (g.status !== undefined && String(g.status).toLowerCase() !== 'published') continue;
    const slug = String(g.slug).trim();
    const url = `/guides/${encodeURIComponent(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    const isExam = Number(g.is_exam || 0) === 1;
    const kw = cleanStr([g.tags, g.category, g.scope, g.summary_en].filter(Boolean).join(' '), 260);
    items.push({
      id: `guide:${slug}`,
      type: 'guide',
      url,
      title_en: cleanStr(g.title_en, 180),
      title_or: cleanStr(g.title_or, 220),
      org: cleanStr(g.scope || 'Common Sense Odisha', 80),
      district: cleanStr(g.scope === 'National' ? 'All India' : 'All Odisha', 60),
      category_label_en: isExam ? 'Exam Guide' : 'Study Guide',
      category_label_or: isExam ? 'ପରୀକ୍ଷା ଗାଇଡ୍' : 'ମାର୍ଗଦର୍ଶିକା',
      deadline_iso: '',
      deadline_label: '',
      keywords: kw,
      updated_at: String(g.updated_at || g.created_at || '')
    });
  }

  for (const c of (Array.isArray(careerRows) ? careerRows : [])) {
    if (!c || !c.slug) continue;
    if (c.status !== undefined && String(c.status).toLowerCase() !== 'published') continue;
    const slug = String(c.slug).trim();
    const url = `/careers/${encodeURIComponent(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    items.push({
      id: `career:${slug}`,
      type: 'career_roadmap',
      url,
      title_en: cleanStr(c.title_en, 180),
      title_or: cleanStr(c.title_or, 220),
      org: cleanStr(c.track_slug || 'Career Roadmap', 80),
      district: cleanStr(c.region_scope === 'central' ? 'All India' : 'All Odisha', 60),
      category_label_en: 'Career Roadmap',
      category_label_or: 'କ୍ୟାରିୟର୍ ରୋଡମ୍ୟାପ୍',
      deadline_iso: '',
      deadline_label: '',
      keywords: cleanStr([c.track_slug, c.career_stage, c.salary_band, c.key_exams, c.summary_en].filter(Boolean).join(' '), 240),
      updated_at: String(c.updated_at || '')
    });
  }

  for (const sc of (Array.isArray(schemeRows) ? schemeRows : [])) {
    if (!sc || !sc.slug) continue;
    if (sc.is_published !== undefined && Number(sc.is_published) !== 1) continue;
    const slug = String(sc.slug).trim();
    const url = `/schemes/?slug=${encodeURIComponent(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    items.push({
      id: `scheme:${slug}`,
      type: 'scheme',
      url,
      title_en: cleanStr(sc.title_en, 180),
      title_or: cleanStr(sc.title_or, 220),
      org: cleanStr(sc.department_en || sc.gov_badge || 'Govt. of Odisha', 90),
      district: 'All 30 Odisha Districts',
      category_label_en: 'Scheme & Scholarship',
      category_label_or: 'ଯୋଜନା ଓ ବୃତ୍ତି',
      deadline_iso: cleanStr(sc.last_date || '', 24),
      deadline_label: sc.last_date ? 'Last Date' : '',
      keywords: cleanStr([sc.gov_badge, sc.benefit_amount_summary, sc.target_beneficiaries, sc.summary_en].filter(Boolean).join(' '), 240),
      updated_at: String(sc.updated_at || '')
    });
  }

  for (const st of (Array.isArray(studyRows) ? studyRows : [])) {
    if (!st || !st.slug) continue;
    if (st.is_published !== undefined && Number(st.is_published) !== 1) continue;
    const slug = String(st.slug).trim();
    const url = `/study-library/?slug=${encodeURIComponent(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    items.push({
      id: `study:${slug}`,
      type: 'study_module',
      url,
      title_en: cleanStr(st.title_en, 180),
      title_or: cleanStr(st.title_or, 220),
      org: cleanStr(st.exam_board_tag || 'Study Library', 80),
      district: 'All Odisha & National',
      category_label_en: cleanStr(st.resource_type_badge || 'Study Notes', 40),
      category_label_or: 'ଅଧ୍ୟୟନ ସାମଗ୍ରୀ',
      deadline_iso: '',
      deadline_label: '',
      keywords: cleanStr([st.paper_code, st.exam_board_tag, st.resource_type_badge, st.summary_en].filter(Boolean).join(' '), 240),
      updated_at: String(st.updated_at || '')
    });
  }

  for (const ca of (Array.isArray(caRows) ? caRows : [])) {
    if (!ca || (!ca.slug && !ca.id)) continue;
    if (ca.is_published !== undefined && Number(ca.is_published) !== 1) continue;
    const slug = String(ca.slug || ca.id).trim();
    const url = `/current-affairs/#${encodeURIComponent(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    items.push({
      id: `ca:${slug}`,
      type: 'current_affairs',
      url: '/current-affairs/',
      title_en: cleanStr(ca.title_en, 180),
      title_or: cleanStr(ca.title_or, 220),
      org: cleanStr(ca.category || 'Current Affairs', 80),
      district: 'All Odisha',
      category_label_en: 'Current Affairs',
      category_label_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ',
      deadline_iso: cleanStr(ca.capsule_date || '', 24),
      deadline_label: ca.capsule_date ? 'Bulletin' : '',
      keywords: cleanStr([ca.category, ca.summary_en].filter(Boolean).join(' '), 220),
      updated_at: String(ca.capsule_date || ca.created_at || '')
    });
  }

  for (const eu of (Array.isArray(examUpdateRows) ? examUpdateRows : [])) {
    if (!eu || !eu.slug) continue;
    const slug = String(eu.slug).trim();
    const url = `/exam-updates/${encodeURIComponent(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    items.push({
      id: `exam-update:${slug}`,
      type: 'exam_update',
      url,
      title_en: cleanStr(eu.title_en, 180),
      title_or: cleanStr(eu.title_or, 180),
      org: cleanStr(eu.conducting_body || 'Exam Authority', 120),
      district: 'Odisha & National',
      category_label_en: 'Exam Update',
      category_label_or: 'ପରୀକ୍ଷା ସୂଚନା',
      deadline_iso: cleanStr(eu.exam_event_date || '', 24),
      deadline_label: eu.exam_event_date ? `Event: ${eu.exam_event_date}` : '',
      keywords: cleanStr([eu.category, eu.advt_notice_no, eu.conducting_body, eu.summary_en].filter(Boolean).join(' '), 240),
      updated_at: String(eu.updated_at || '')
    });
  }

  for (const h of CORE_SEARCH_HUBS) {
    if (seen.has(h.url)) continue;
    seen.add(h.url);
    items.push({
      id: h.id,
      type: 'hub',
      url: h.url,
      title_en: h.title_en,
      title_or: h.title_or,
      org: h.org,
      district: h.district,
      category_label_en: 'Portal Hub',
      category_label_or: 'ପୋର୍ଟାଲ୍ ହବ୍',
      deadline_iso: '',
      deadline_label: '',
      keywords: h.keywords,
      updated_at: ''
    });
  }

  return items;
}

export async function handlePublicSearchIndexApi(request, env) {
  let jobRows = [];
  let guideRows = [];
  let careerRows = [];
  let schemeRows = [];
  let studyRows = [];
  let caRows = [];
  let examUpdateRows = [];
  let aliasRows = [];

  if (env && env.DB) {
    const [jobsRes, guidesRes, careersRes, schemesRes, studyRes, caRes, examRes, aliasesRes] = await Promise.all([
      env.DB.prepare(
        `SELECT slug, title_en, title_or, summary_en, organisation_en, organisation_or,
                advt_number, sector_badge, location_district, qualification_level,
                qualification_summary, last_date, exam_date, lifecycle_stage,
                is_published, published_at, updated_at
         FROM job_articles
         WHERE is_published = 1
         ORDER BY updated_at DESC
         LIMIT 200`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, category, title_en, title_or, summary_en, tags, scope, is_exam, status, created_at, updated_at
         FROM informative_guides
         WHERE status = 'published'
         ORDER BY updated_at DESC
         LIMIT 200`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, title_en, title_or, summary_en, track_slug, region_scope, career_stage, salary_band, key_exams, status, updated_at
         FROM careers_articles
         WHERE status = 'published'
         ORDER BY featured DESC, updated_at DESC
         LIMIT 100`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, title_en, title_or, summary_en, gov_badge, department_en, benefit_amount_summary, target_beneficiaries, last_date, is_published, updated_at
         FROM scheme_articles
         WHERE is_published = 1
         ORDER BY updated_at DESC
         LIMIT 100`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, title_en, title_or, summary_en, resource_type_badge, exam_board_tag, paper_code, is_published, updated_at
         FROM study_articles
         WHERE is_published = 1
         ORDER BY updated_at DESC
         LIMIT 100`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT id, slug, capsule_date, category, title_en, title_or, summary_en, is_published, created_at
         FROM cso_current_affairs
         WHERE is_published = 1
         ORDER BY capsule_date DESC
         LIMIT 60`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT slug, category, title_en, title_or, conducting_body, advt_notice_no, exam_event_date, summary_en, updated_at
         FROM exam_updates
         WHERE status = 'published' AND deleted_at IS NULL
         ORDER BY updated_at DESC
         LIMIT 120`
      ).all().catch(() => ({ results: [] })),
      env.DB.prepare(
        `SELECT id, query_normalized, target_url, target_title, target_hub, created_at
         FROM search_aliases
         ORDER BY created_at DESC
         LIMIT 200`
      ).all().catch(() => ({ results: [] }))
    ]);
    jobRows = (jobsRes && jobsRes.results) || [];
    guideRows = (guidesRes && guidesRes.results) || [];
    careerRows = (careersRes && careersRes.results) || [];
    schemeRows = (schemesRes && schemesRes.results) || [];
    studyRows = (studyRes && studyRes.results) || [];
    caRows = (caRes && caRes.results) || [];
    examUpdateRows = (examRes && examRes.results) || [];
    aliasRows = (aliasesRes && aliasesRes.results) || [];
  }

  const items = buildSearchIndexRecords({ jobRows, guideRows, careerRows, schemeRows, studyRows, caRows, examUpdateRows });
  if (aliasRows.length) {
    const byUrl = new Map();
    items.forEach((it) => {
      if (it && it.url) byUrl.set(String(it.url).toLowerCase(), it);
    });
    aliasRows.forEach((al) => {
      const targetUrl = String(al.target_url || '').trim();
      const qNorm = String(al.query_normalized || '').trim();
      if (!targetUrl || !qNorm) return;
      const existing = byUrl.get(targetUrl.toLowerCase());
      if (existing) {
        existing.keywords = `${existing.keywords || ''} ${qNorm}`.trim();
      } else {
        items.unshift({
          id: al.id || `alias-${qNorm}`,
          type: al.target_hub === 'jobs' ? 'job_alert' : (al.target_hub === 'exam-updates' ? 'exam_update' : 'guide'),
          url: targetUrl,
          title_en: al.target_title || qNorm,
          title_or: '',
          org: 'CSOdisha Verified Alias',
          district: 'All Odisha',
          category_label_en: 'Recommended Match',
          category_label_or: 'ସୁପାରିଶ ପୃଷ୍ଠା',
          deadline_iso: '',
          deadline_label: '',
          keywords: `${qNorm} ${al.target_title || ''}`.trim(),
          updated_at: al.created_at || ''
        });
      }
    });
  }
  const payload = {
    ok: true,
    version: 'v539',
    generated_at: new Date().toISOString(),
    total: items.length,
    aliases_count: aliasRows.length,
    items
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

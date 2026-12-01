/**
 * Admin Studio & Public Sync — Utilities & Atlas Studio API (v550)
 * Routes:
 *   GET/POST /api/admin/utilities          (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET/POST /api/admin/utilities-studio   (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/utilities-live    (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive companion tables — preserves 100% of Bucket A `odisha_districts`,
 * `govt_portals_directory`, `odisha_holidays` & `utility_tools_meta` rows.
 */
import { requireAdmin } from './ai-providers.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import { ensureUtilitiesSchema } from '../../_lib/utilities-v478.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';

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

const VERIFIED_GOV_RE = /^https?:\/\/(?:[^/]+\.)?(?:gov\.in|nic\.in|org\.in|ac\.in)(?:\/|$)/i;

export const FLYOUT_GROUPS = [
  { key: 'geography_pin', icon: '🗺️', label_en: 'Odisha Geography, Blocks & PIN', label_or: 'ଓଡ଼ିଶା ଭୂଗୋଳ, ବ୍ଲକ୍ ଓ ପିନ୍', is_direct_link: false, enabled: true, sort_order: 1 },
  { key: 'photo_pdf_resume', icon: '🖼️', label_en: 'Photo, PDF, Media & Resume Studio', label_or: 'ଫଟୋ, PDF, ମିଡିଆ ଓ ରିଜ୍ୟୁମ୍ ଷ୍ଟୁଡିଓ', is_direct_link: false, enabled: true, sort_order: 2 },
  { key: 'calculators', icon: '🧮', label_en: 'Age, Marks, CGPA & Pay Calculators', label_or: 'ବୟସ, ମାର୍କ, CGPA ଓ ଦରମା କାଲକୁଲେଟର୍', is_direct_link: false, enabled: true, sort_order: 3 },
  { key: 'portals_dbt', icon: '🏛️', label_en: 'Verified .gov.in Portals & DBT Helper', label_or: 'ଯାଞ୍ଚିତ .gov.in ପୋର୍ଟାଲ୍ ଓ DBT ସହାୟକ', is_direct_link: false, enabled: true, sort_order: 4 },
  { key: 'holiday_calendar', icon: '📅', label_en: 'Odisha Holiday & Exam Calendar (2026–27)', label_or: 'ଓଡ଼ିଶା ଛୁଟି ଓ ପରୀକ୍ଷା କ୍ୟାଲେଣ୍ଡର୍ (୨୦୨୬–୨୭)', is_direct_link: true, href: '/utilities/calendar', enabled: true, sort_order: 5 },
  { key: 'helplines_checklists', icon: '☎️', label_en: 'Odisha Helplines & Citizen Checklists', label_or: 'ଓଡ଼ିଶା ହେଲ୍ପଲାଇନ୍ ଓ ନାଗରିକ ଚେକଲିଷ୍ଟ', is_direct_link: false, enabled: true, sort_order: 6 }
];

const SEED_UTILITIES_24 = [
  // Flyout 1: Odisha Geography, Blocks & PIN (3)
  ['odisha-atlas', '/utilities/odisha-atlas', 'geography_pin', 'data_directory', 0, '30-District & 314-Block Atlas', '୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ଆଟଲାସ୍', 'Cascading Division, District, Block & Tehsil explorer for all 30 Odisha districts and 314 CD blocks.', 'ଓଡ଼ିଶାର ସମସ୍ତ ୩୦ ଜିଲ୍ଲା, ୩ ରାଜସ୍ୱ ଡିଭିଜନ୍ ଓ ୩୧୪ ବ୍ଲକ୍ ବିବରଣୀ।', 'D1 Live Atlas', 'Verified Odisha Revenue Division directory', '["jobs","schemes","study"]', 10, 1, 1],
  ['pincode-finder', '/utilities/pincode-finder', 'geography_pin', 'data_directory', 0, 'Odisha PIN Code & Post Office Finder', 'ଓଡ଼ିଶା ପିନ୍ କୋଡ୍ ଖୋଜା', 'Instant Odisha 6-digit PIN code lookup by PIN, district, headquarters, or block.', '୬-ଅଙ୍କ ବିଶିଷ୍ଟ ଓଡ଼ିଶା ପିନ୍ କୋଡ୍ ଓ ଡାକଘର ଖୋଜନ୍ତୁ।', 'D1 Directory', 'Instant client + D1 lookup', '["jobs","schemes"]', 20, 0, 0],
  ['odisha-land-converter', '/utilities/odisha-land-converter', 'geography_pin', 'client_tool', 0, 'Odisha Land & Unit Converter', 'ଓଡ଼ିଶା ଜମି ମାପ ରୂପାନ୍ତରକ', 'Convert Acre, Decimal, Guntha, Mana, Bigha & Sq.Ft across Standard Odisha & Khordha/Bhubaneswar revenue scales.', 'ଏକର, ଡିସିମିଲ୍, ଗୁଣ୍ଠ, ମାଣ ଓ ବର୍ଗଫୁଟ ଜମି ମାପ ରୂପାନ୍ତର।', '100% On-Device', 'Runs locally in your browser · Zero file upload', '["schemes"]', 30, 0, 1],

  // Flyout 2: Photo, PDF, Media & Resume Studio (7)
  ['photo-resizer', '/utilities/photo-resizer', 'photo_pdf_resume', 'client_tool', 0, 'Exam Photo & Signature Resizer', 'ପରୀକ୍ଷା ଫଟୋ ଓ ଦସ୍ତଖତ ରିସାଇଜର୍', 'Resize exam passport photos & signatures to exact pixel & KB targets for OPSC, OSSC, OSSSC, SSC & UPSC.', 'OPSC, OSSC, OSSSC ଓ SSC ପାଇଁ ନିର୍ଦ୍ଦିଷ୍ଟ KB ଓ ପିକ୍ସେଲ୍ ଫଟୋ ରିସାଇଜ୍।', '100% On-Device', 'Runs locally in your browser · Zero file upload', '["jobs","exams"]', 40, 1, 1],
  ['passport-photo-sheet', '/utilities/passport-photo-sheet', 'photo_pdf_resume', 'client_tool', 0, 'Passport Photo Print Sheet', 'ପାସପୋର୍ଟ ଫଟୋ ପ୍ରିଣ୍ଟ ସିଟ୍', 'Arrange 6, 8, or 12 passport photos with cut-guides onto a print-ready 4×6 or A4 sheet locally.', '୪×୬ କିମ୍ବା A4 ସିଟ୍‌ରେ ୬, ୮ କିମ୍ବା ୧୨ ପାସପୋର୍ଟ ଫଟୋ ପ୍ରିଣ୍ଟ କରନ୍ତୁ।', '100% On-Device', 'Runs locally in your browser · Zero file upload', '["jobs"]', 50, 0, 0],
  ['pdf-compressor', '/utilities/pdf-compressor', 'photo_pdf_resume', 'client_tool', 0, 'PDF Compressor, Split & Merge', 'PDF କମ୍ପ୍ରେସ୍, ସ୍ପ୍ଲିଟ୍ ଓ ମର୍ଜ', 'Compress scanned certificates to 100 KB / 200 KB / 500 KB / 1 MB targets locally for Govt portals.', 'ସରକାରୀ ପୋର୍ଟାଲ୍ ପାଇଁ ସାର୍ଟିଫିକେଟ୍ PDF କମ୍ପ୍ରେସ୍ ଓ ମର୍ଜ କରନ୍ତୁ।', '100% On-Device', 'Runs locally in your browser · Zero file upload', '["jobs","schemes"]', 60, 0, 1],
  ['images-to-pdf', '/utilities/images-to-pdf', 'photo_pdf_resume', 'client_tool', 0, 'Images to A4 PDF Maker', 'ଫଟୋରୁ A4 PDF ନିର୍ମାତା', 'Combine and reorder multiple certificate/marksheet images into one clean A4 PDF directly in your browser.', 'ଏକାଧିକ ମାର୍କସିଟ୍ ଓ ସାର୍ଟିଫିକେଟ୍ ଫଟୋକୁ ଗୋଟିଏ A4 PDF କରନ୍ତୁ।', '100% On-Device', 'Runs locally in your browser · Zero file upload', '["jobs","study"]', 70, 0, 0],
  ['media-converter', '/utilities/media-converter', 'photo_pdf_resume', 'client_tool', 0, 'Image Format & DPI Converter', 'ଇମେଜ୍ ଫର୍ମାଟ୍ ଓ DPI ରୂପାନ୍ତରକ', 'Convert photos and scanned documents between JPG, PNG, and WebP with exact width and quality controls.', 'JPG, PNG ଓ WebP ମଧ୍ୟରେ ଫଟୋ ଫର୍ମାଟ୍ ଓ DPI ବଦଳାନ୍ତୁ।', '100% On-Device', 'Runs locally in your browser · Zero file upload', '["jobs"]', 80, 0, 0],
  ['document-scanner', '/utilities/document-scanner', 'photo_pdf_resume', 'client_tool', 0, 'Document & Certificate Scanner', 'ଡକ୍ୟୁମେଣ୍ଟ ଓ ସାର୍ଟିଫିକେଟ୍ ସ୍କାନର୍', 'Convert phone photos of certificates into crisp grayscale or high-contrast B&W scans and export to JPG/PDF.', 'ଫୋନ୍ ଫଟୋକୁ ସ୍ପଷ୍ଟ ସାର୍ଟିଫିକେଟ୍ ସ୍କାନ୍ ଓ PDF ରେ ପରିଣତ କରନ୍ତୁ।', '100% On-Device', 'Runs locally in your browser · Zero file upload', '["jobs","schemes"]', 90, 0, 0],
  ['resume-maker', '/utilities/resume-maker', 'photo_pdf_resume', 'client_tool', 0, 'Odisha Resume & Biodata Maker', 'ଓଡ଼ିଶା ରିଜ୍ୟୁମ୍ ଓ ବାୟୋଡାଟା ନିର୍ମାତା', 'Build ATS fresher resumes, Odisha Walk-in / Guest Faculty biodata, or experienced CVs with A4 print export.', 'ଓଡ଼ିଶା ଚାକିରି ଓ ୱାକ୍-ଇନ୍ ପାଇଁ ATS ରିଜ୍ୟୁମ୍ ଓ ବାୟୋଡାଟା ତିଆରି କରନ୍ତୁ।', '100% On-Device', 'Runs locally in your browser · Auto-saved locally', '["jobs","careers"]', 100, 0, 0],

  // Flyout 3: Age, Marks, CGPA & Pay Calculators (7)
  ['age-calculator', '/utilities/age-calculator', 'calculators', 'client_tool', 0, 'Age-on-Cutoff Calculator', 'କଟଅଫ୍ ତାରିଖ ବୟସ ଗଣନା', 'Calculate exact age in Years, Months & Days on recruitment cutoff date with Odisha SC/ST/SEBC/Women/PwBD rules.', 'ବିଜ୍ଞପ୍ତି କଟଅଫ୍ ତାରିଖ ଅନୁଯାୟୀ ସଠିକ୍ ବୟସ ଓ ବୟସ ଛାଡ଼ ଗଣନା।', '100% On-Device', 'Runs locally in your browser · Zero data stored', '["jobs","exams"]', 110, 1, 1],
  ['negative-marking-calculator', '/utilities/negative-marking-calculator', 'calculators', 'client_tool', 0, 'Negative Marking Simulator', 'ନେଗେଟିଭ୍ ମାର୍କିଂ ସିମୁଲେଟର୍', 'Simulate exact net score, accuracy & negative penalty for OPSC, OSSC, OSSSC, SSC, RRB, IBPS & TET exams.', 'OPSC, OSSC, OSSSC ଓ TET ପାଇଁ ସଠିକ୍ ନେଟ୍ ସ୍କୋର୍ ଗଣନା କରନ୍ତୁ।', '100% On-Device', 'Runs locally in your browser · Zero data stored', '["exams","study"]', 120, 0, 0],
  ['cgpa-percentage-converter', '/utilities/cgpa-percentage-converter', 'calculators', 'client_tool', 0, 'CGPA to Percentage Converter', 'CGPA ରୁ ଶତକଡ଼ା ରୂପାନ୍ତରକ', 'Convert CGPA/SGPA to exact percentage using official BPUT, Utkal/Sambalpur/Berhampur/Rama Devi CBCS, CBSE & CHSE formulas.', 'BPUT, ଉତ୍କଳ, ସମ୍ବଲପୁର ଓ ବ୍ରହ୍ମପୁର ବିଶ୍ୱବିଦ୍ୟାଳୟ CGPA ରୁ % ହିସାବ।', '100% On-Device', 'Runs locally in your browser · Official Odisha formulas', '["jobs","study"]', 130, 0, 0],
  ['odisha-salary-calculator', '/utilities/odisha-salary-calculator', 'calculators', 'client_tool', 0, 'Odisha ORSP Salary Calculator', 'ଓଡ଼ିଶା ORSP ଦରମା କାଲକୁଲେଟର୍', 'Estimate gross & in-hand Odisha Govt salary across ORSP 2017 Pay Matrix Levels 1–17 with DA, HRA, GIS & NPS.', 'ORSP ୨୦୧୭ ପେ ମ୍ୟାଟ୍ରିକ୍ସ ଲେଭେଲ୍ ୧–୧୭ ଅନୁଯାୟୀ ମାସିକ ଦରମା ହିସାବ।', '100% On-Device', 'Runs locally in your browser · ORSP 2017 Matrix', '["jobs","careers"]', 140, 0, 1],
  ['pet-physical-checker', '/utilities/pet-physical-checker', 'calculators', 'client_tool', 0, 'Police / Forest PET Checker', 'ପୋଲିସ୍ / ଫରେଷ୍ଟ PET ଯାଞ୍ଚକର୍ତ୍ତା', 'Verify Height, Weight, Chest & Running/Walking benchmarks for Odisha Police Constable/SI, Forest Guard & Excise.', 'ଓଡ଼ିଶା ପୋଲିସ୍ ଓ ଫରେଷ୍ଟ ଗାର୍ଡ ଶାରୀରିକ ପରୀକ୍ଷା (PET) ମାନଦଣ୍ଡ ଯାଞ୍ଚ।', '100% On-Device', 'Runs locally in your browser · Official OPRB/OSSSC norms', '["jobs","exams"]', 150, 0, 0],
  ['odia-typing-counter', '/utilities/odia-typing-counter', 'calculators', 'client_tool', 0, 'Odia Phonetic Typing & Counter', 'ଓଡ଼ିଆ ଫୋନେଟିକ୍ ଟାଇପିଂ ଓ ଗଣନା', 'Convert phonetic words into Odia Unicode (ଓଡ଼ିଆ) and track live word count, characters & reading time.', 'ଇଂରାଜୀ ଅକ୍ଷରରୁ ଓଡ଼ିଆ ୟୁନିକୋଡ୍ ଟାଇପିଂ ଓ ଶବ୍ଦ ଗଣନା।', '100% On-Device', 'Runs locally in your browser · Unicode Odia', '["study","exams"]', 160, 0, 0],
  ['electricity-solar-calculator', '/utilities/electricity-solar-calculator', 'calculators', 'client_tool', 0, 'Odisha Bill & Solar Calculator', 'ଓଡ଼ିଶା ବିଜୁଳି ବିଲ୍ ଓ ସୋଲାର୍ ଗଣନା', 'Estimate domestic electricity bills across TPCODL, TPNODL, TPSODL & TPWODL slabs plus PM Surya Ghar solar subsidies.', 'TPCODL/TPNODL/TPSODL/TPWODL ବିଜୁଳି ବିଲ୍ ଓ ପିଏମ୍ ସୂର୍ଯ୍ୟ ଘର ସବସିଡି।', '100% On-Device', 'Runs locally in your browser · OERC 2026 Slabs', '["schemes"]', 170, 0, 0],

  // Flyout 4: Verified .gov.in Portals & DBT Helper (4)
  ['govt-portals', '/utilities/govt-portals', 'portals_dbt', 'data_directory', 0, 'Verified .gov.in Portals Directory', 'ଯାଞ୍ଚିତ .gov.in ପୋର୍ଟାଲ୍ ତାଲିକା', 'D1-backed directory of verified Odisha One, Bhulekh, e-District, SAMS, OSSP, Subhadra, CM-KISAN & Parivahan portals.', 'ଓଡ଼ିଶା ୱାନ୍, ଭୂଲେଖ, ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ, SAMS ଓ ସୁଭଦ୍ରା ସରକାରୀ ପୋର୍ଟାଲ୍।', 'Verified .gov.in', 'Anti-scam verified official links only', '["schemes","jobs"]', 180, 1, 1],
  ['edistrict-certificate-helper', '/utilities/edistrict-certificate-helper', 'portals_dbt', 'guide_checklist', 0, 'e-District Certificate Helper', 'ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ପ୍ରମାଣପତ୍ର ସହାୟକ', 'Interactive document checklist, citizen fee & validity guide for Odisha Resident, Income, Caste & Legal Heir certificates.', 'ଆବାସିକ, ଆୟ, ଜାତି ଓ ଉତ୍ତରାଧିକାରୀ ପ୍ରମାଣପତ୍ର ପାଇଁ ଦସ୍ତାବିଜ୍ ଚେକଲିଷ୍ଟ।', 'Citizen Guide', 'Official Odisha e-District checklist', '["schemes","jobs"]', 190, 0, 0],
  ['dbt-ifsc-lookup', '/utilities/dbt-ifsc-lookup', 'portals_dbt', 'guide_checklist', 0, 'DBT, NPCI & IFSC Lookup', 'DBT, NPCI ଓ IFSC ଯାଞ୍ଚ', 'Search Odisha bank IFSC/MICR codes (SBI, UCO, PNB, OGB, UGB) & verify Aadhaar–NPCI DBT seeding for welfare payouts.', 'ଓଡ଼ିଶା ବ୍ୟାଙ୍କ IFSC କୋଡ୍ ଓ ଆଧାର-NPCI DBT ସିଡିଂ ଯାଞ୍ଚ ଗାଇଡ୍।', 'DBT Helper', 'Subhadra, CM-KISAN & OSSP ready', '["schemes"]', 200, 0, 0],
  ['apaar-abc-id-helper', '/utilities/apaar-abc-id-helper', 'portals_dbt', 'guide_checklist', 0, 'APAAR / ABC ID & DigiLocker Guide', 'APAAR / ABC ID ଓ ଡିଜିଲକର୍ ଗାଇଡ୍', 'Verify Aadhaar vs. UDISE+ / BSE / CHSE demographic match before generating your 12-digit APAAR / ABC ID.', 'ଆଧାର ଓ ସ୍କୁଲ୍ ରେକର୍ଡ ମିଳାଇ ୧୨-ଅଙ୍କ APAAR / ABC ID ତିଆରି କରନ୍ତୁ।', 'Student Guide', 'NEP 2020 APAAR & DigiLocker ready', '["study","schemes"]', 210, 0, 0],

  // Direct Link 5: Odisha Holiday & Exam Calendar (2026–27) (1, is_direct_link = 1)
  ['calendar', '/utilities/calendar', 'holiday_calendar', 'calendar', 1, 'Odisha Holiday & Exam Calendar (2026–27)', 'ଓଡ଼ିଶା ଛୁଟି ଓ ପରୀକ୍ଷା କ୍ୟାଲେଣ୍ଡର୍ (୨୦୨୬–୨୭)', 'D1-backed 2026–27 Odisha Govt Gazetted, Optional, Bank holidays & major exam windows with 1-tap .ics export.', '୨୦୨୬–୨୭ ଓଡ଼ିଶା ସରକାରୀ ଛୁଟି, ବ୍ୟାଙ୍କ ଛୁଟି ଓ ପରୀକ୍ଷା ତାରିଖ (.ics)।', 'D1 Live Calendar', 'Direct calendar page · 1-tap .ics export', '["exams","jobs"]', 220, 1, 1],

  // Flyout 6: Odisha Helplines & Citizen Checklists (2)
  ['helplines', '/utilities/helplines', 'helplines_checklists', 'data_directory', 0, 'Odisha Emergency & Citizen Helplines', 'ଓଡ଼ିଶା ଜରୁରୀକାଳୀନ ଓ ନାଗରିକ ହେଲ୍ପଲାଇନ୍', '1-tap dial & copy directory for 112 Emergency, 104 Health, 181 Women, 1930 Cyber Crime, 155335 Citizen & 14678 Subhadra.', '୧୧୨ ଜରୁରୀକାଳୀନ, ୧୦୪ ସ୍ୱାସ୍ଥ୍ୟ, ୧୮୧ ମହିଳା ଓ ୧୯୩୦ ସାଇବର୍ ହେଲ୍ପଲାଇନ୍।', 'Toll-Free 24×7', '1-tap dial & copy verified numbers', '["schemes"]', 230, 0, 0],
  ['otr-document-checklist', '/utilities/otr-document-checklist', 'helplines_checklists', 'guide_checklist', 0, 'OPSC / OSSC / OSSSC OTR Checklist', 'OPSC / OSSC / OSSSC OTR ଚେକଲିଷ୍ଟ', 'Interactive localStorage document readiness tracker for One-Time Registration (OTR) across Odisha recruitment boards.', 'OPSC, OSSC ଓ OSSSC ଏକକାଳୀନ ପଞ୍ଜୀକରଣ (OTR) ଦସ୍ତାବିଜ୍ ଚେକଲିଷ୍ଟ।', 'Exam Checklist', 'Saved locally in your browser', '["jobs","exams"]', 240, 0, 0]
];

const SEED_GUIDES_CHECKLISTS = [
  [
    'edistrict-resident-income-caste', 'edistrict-certificate-helper',
    'Odisha e-District Resident, Income, Caste & Legal Heir Certificates',
    'ଓଡ଼ିଶା ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ଆବାସିକ, ଆୟ, ଜାତି ଓ ଉତ୍ତରାଧିକାରୀ ପ୍ରମାଣପତ୍ର',
    JSON.stringify([
      { en: 'Keep Aadhaar Card & active mobile number ready for OTP verification', or: 'OTP ଯାଞ୍ଚ ପାଇଁ ଆଧାର କାର୍ଡ ଓ ସକ୍ରିୟ ମୋବାଇଲ୍ ନମ୍ବର ରଖନ୍ତୁ' },
      { en: 'Attach ROR (Patta) / Holding Tax / Electricity Bill for address or caste lineage', or: 'ଠିକଣା କିମ୍ବା ଜାତି ପ୍ରମାଣ ପାଇଁ ପଟ୍ଟା (ROR) କିମ୍ବା ବିଦ୍ୟୁତ୍ ବିଲ୍ ସଂଲଗ୍ନ କରନ୍ତୁ' },
      { en: 'Submit online at edistrict.odisha.gov.in or via nearest Mo Seba Kendra (₹30 govt fee)', or: 'edistrict.odisha.gov.in କିମ୍ବା ନିକଟସ୍ଥ ମୋ ସେବା କେନ୍ଦ୍ରରେ ଆବେଦନ କରନ୍ତୁ (₹୩୦)' },
      { en: 'Download QR-verified digital certificate and verify authenticity online', or: 'QR-ଯାଞ୍ଚିତ ଡିଜିଟାଲ୍ ପ୍ରମାଣପତ୍ର ଡାଉନଲୋଡ୍ କରନ୍ତୁ' }
    ]),
    'https://edistrict.odisha.gov.in/', '₹30 Govt Fee · QR Verified', 10
  ],
  [
    'dbt-npci-aadhaar-seeding', 'dbt-ifsc-lookup',
    'Aadhaar–NPCI DBT Bank Seeding & IFSC Verification (Subhadra / CM-KISAN / OSSP)',
    'ଆଧାର–NPCI DBT ବ୍ୟାଙ୍କ ସିଡିଂ ଓ IFSC ଯାଞ୍ଚ ଗାଇଡ୍',
    JSON.stringify([
      { en: 'Confirm your Odisha Bank IFSC & active single-holder savings account', or: 'ଆପଣଙ୍କ ବ୍ୟାଙ୍କ IFSC ଓ ସକ୍ରିୟ ସଞ୍ଚୟ ଖାତା ଯାଞ୍ଚ କରନ୍ତୁ' },
      { en: 'Visit bank branch with Aadhaar + Passbook and submit NPCI Aadhaar Mapper Consent Form', or: 'ଆଧାର ଓ ପାସବୁକ୍ ସହ ବ୍ୟାଙ୍କ ଯାଇ NPCI ଆଧାର ମ୍ୟାପର୍ ଫର୍ମ ଦାଖଲ କରନ୍ତୁ' },
      { en: 'Verify live seeding status on myaadhaar.uidai.gov.in → Bank Seeding Status', or: 'myaadhaar.uidai.gov.in ରେ ବ୍ୟାଙ୍କ ସିଡିଂ ସ୍ଥିତି ଯାଞ୍ଚ କରନ୍ତୁ' },
      { en: 'Complete e-KYC on Subhadra / CM-KISAN / Odisha State Scholarship Portal (OSSP)', or: 'ସୁଭଦ୍ରା, CM-KISAN କିମ୍ବା OSSP ପୋର୍ଟାଲ୍‌ରେ e-KYC ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ' }
    ]),
    'https://myaadhaar.uidai.gov.in/', 'NPCI DBT Mandatory', 20
  ],
  [
    'apaar-abc-digilocker-steps', 'apaar-abc-id-helper',
    '12-Digit APAAR / ABC ID Creation & DigiLocker Document Sync',
    '୧୨-ଅଙ୍କ APAAR / ABC ID ତିଆରି ଓ ଡିଜିଲକର୍ ସଂଯୋଗ',
    JSON.stringify([
      { en: 'Ensure exact Name & DOB match between Aadhaar and School UDISE+ / BSE / CHSE certificate', or: 'ଆଧାର ଓ ସ୍କୁଲ୍ UDISE+ / BSE / CHSE ସାର୍ଟିଫିକେଟ୍‌ରେ ନାମ ଓ ଜନ୍ମ ତାରିଖ ସମାନ ଥିବା ଯାଞ୍ଚ କରନ୍ତୁ' },
      { en: 'Submit parental consent form at school (for Nursery–Class 12) or log in to abc.gov.in (for College/UG/PG)', or: 'ସ୍କୁଲ୍‌ରେ ଅଭିଭାବକ ସମ୍ମତି ଫର୍ମ ଦିଅନ୍ତୁ କିମ୍ବା abc.gov.in ରେ ଲଗଇନ୍ କରନ୍ତୁ' },
      { en: 'Fetch BSE Odisha / CHSE Odisha marksheets inside DigiLocker using Roll Number & Year', or: 'ଡିଜିଲକର୍‌ରେ BSE / CHSE ମାର୍କସିଟ୍ ସଂଗ୍ରହ କରନ୍ତୁ' }
    ]),
    'https://www.abc.gov.in/', 'NEP 2020 APAAR Ready', 30
  ],
  [
    'otr-opsc-ossc-osssc-checklist', 'otr-document-checklist',
    'OPSC / OSSC / OSSSC One-Time Registration (OTR) Readiness Checklist',
    'OPSC / OSSC / OSSSC ଏକକାଳୀନ ପଞ୍ଜୀକରଣ (OTR) ଦସ୍ତାବିଜ୍ ତାଲିକା',
    JSON.stringify([
      { en: 'Passport Photo (200×230 px, 20–100 KB JPG, light background) — use CSO Photo Resizer', or: 'ପାସପୋର୍ଟ ଫଟୋ (୨୦୦×୨୩୦ px, ୨୦–୧୦୦ KB JPG)' },
      { en: 'Clear Signature on White Paper (140×60 px, 10–20 KB JPG)', or: 'ଧଳା କାଗଜରେ ସ୍ପଷ୍ଟ ଦସ୍ତଖତ (୧୪୦×୬୦ px, ୧୦–୨୦ KB)' },
      { en: '10th / HSC Certificate & Marksheet (BSE Odisha / CBSE / ICSE) with Odia pass proof', or: '୧୦ମ / HSC ପ୍ରମାଣପତ୍ର ଓ ଓଡ଼ିଆ ଭାଷା ଉତ୍ତୀର୍ଣ୍ଣ ପ୍ରମାଣ' },
      { en: 'Active QR-verified e-District Resident & Caste / SEBC Non-Creamy Layer Certificate', or: 'ସକ୍ରିୟ QR-ଯାଞ୍ଚିତ ଆବାସିକ ଓ ଜାତି / SEBC ପ୍ରମାଣପତ୍ର' },
      { en: 'Aadhaar-linked active mobile & email for OTR OTP + Employment Exchange card if applicable', or: 'OTR OTP ପାଇଁ ଆଧାର-ସଂଯୁକ୍ତ ମୋବାଇଲ୍ ଓ ଇମେଲ୍' }
    ]),
    'https://www.opsc.gov.in/', 'OPSC · OSSC · OSSSC', 40
  ]
];

const DEFAULT_PORTAL_CONFIG = {
  top_hub_label_en: 'All Citizen & Exam Utilities',
  top_hub_label_or: 'ସମସ୍ତ ନାଗରିକ ଓ ପରୀକ୍ଷା ଉପକରଣ',
  show_featured_rail: true,
  show_schemes_launcher_banner: true,
  privacy_banner_text: '🔒 100% On-Device · Zero Uploads',
  cross_hub_embeds: {
    jobs: ['photo-resizer', 'age-calculator', 'otr-document-checklist'],
    exams: ['negative-marking-calculator', 'calendar', 'pet-physical-checker'],
    schemes: ['govt-portals', 'edistrict-certificate-helper', 'dbt-ifsc-lookup'],
    study: ['cgpa-percentage-converter', 'odia-typing-counter', 'images-to-pdf'],
    homepage: ['photo-resizer', 'pdf-compressor', 'age-calculator', 'odisha-land-converter', 'odisha-salary-calculator', 'odisha-atlas']
  },
  flyout_groups: FLYOUT_GROUPS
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

function safeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript)\s*:/i.test(s)) return '';
  if (s.startsWith('/')) return s.slice(0, 500);
  try {
    const u = new URL(s);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString().slice(0, 500);
  } catch {}
  return '';
}

function slugify(raw, fallback = 'utility-item') {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  return s || fallback;
}

function detectDomainBadge(urlStr) {
  try {
    const h = new URL(urlStr).hostname.toLowerCase();
    if (h.endsWith('.gov.in')) return '.gov.in';
    if (h.endsWith('.nic.in')) return '.nic.in';
    if (h.endsWith('.org.in')) return '.org.in';
    if (h.endsWith('.ac.in')) return '.ac.in';
  } catch {}
  return '';
}

const DEFAULT_TOOL_FORMULAS = {
  'odisha-salary-calculator': {
    default_da_pct: 63,
    prev_da_pct: 60,
    arrears_months: 4,
    arrears_period: 'July–Oct 2026',
    hra_city_pct: 16,
    hra_hq_pct: 12,
    hra_nac_pct: 8,
    hra_rural_pct: 4,
    nps_emp_pct: 10,
    nps_gov_pct: 14,
    prof_tax_inr: 200
  },
  'age-calculator': {
    default_cutoff_date: '2026-01-01',
    min_age: 21,
    ur_max_age: 38,
    sebc_relax_yrs: 3,
    sc_st_women_relax_yrs: 5,
    pwd_relax_yrs: 10
  },
  'odisha-land-converter': {
    decimal_per_acre: 100,
    guntha_per_acre: 40,
    mana_per_acre: 4,
    bigha_per_acre: 1.6,
    sqft_per_decimal: 435.6
  },
  'electricity-solar-calculator': {
    subsidy_1kw_inr: 30000,
    subsidy_2kw_inr: 60000,
    subsidy_3kw_inr: 78000,
    monthly_units_per_kw: 120,
    oerc_slab_1: 3.0,
    oerc_slab_2: 4.8,
    oerc_slab_3: 5.8,
    oerc_slab_4: 6.2
  },
  'cgpa-percentage-converter': {
    bput_offset: 0.5,
    bput_multiplier: 10,
    cbse_multiplier: 9.5,
    chse_multiplier: 10
  }
};

function buildDefaultToolFaqs(u) {
  const title = String((u && u.title_en) || 'Odisha Citizen Utility').trim();
  const priv = String((u && u.privacy_note) || 'Runs 100% locally in your browser with zero file uploads.').trim();
  return [
    {
      q_en: `Is ${title} free and private to use?`,
      q_or: `${title} କଣ ମାଗଣା ଓ ସୁରକ୍ଷିତ?`,
      a_en: `Yes. ${title} on Common Sense Odisha is 100% free and privacy-first: ${priv}`,
      a_or: `ହଁ, Common Sense Odisha ର ଏହି ଉପକରଣ ସମ୍ପୂର୍ଣ୍ଣ ମାଗଣା ଓ ଆପଣଙ୍କ ବ୍ରାଉଜରରେ ସୁରକ୍ଷିତ ଭାବେ କାମ କରେ।`
    },
    {
      q_en: `Does ${title} follow official Odisha 2026–27 norms?`,
      q_or: `ଏହି ଉପକରଣ କଣ ଓଡ଼ିଶା ୨୦୨୬–୨୭ ସରକାରୀ ନିୟମ ଅନୁସାରେ କାମ କରେ?`,
      a_en: `Yes, all formulas, slabs, and official .gov.in references are continuously verified against Government of Odisha notifications.`,
      a_or: `ହଁ, ସମସ୍ତ ସୂତ୍ର ଓ ସରକାରୀ .gov.in ତଥ୍ୟ ଓଡ଼ିଶା ସରକାରଙ୍କ ନିୟମ ଅନୁଯାୟୀ ନିୟମିତ ଯାଞ୍ଚ କରାଯାଏ।`
    }
  ];
}

let studioReady = null;
export async function ensureUtilitiesStudioSchema(db) {
  if (!db) return;
  await ensureUtilitiesSchema(db);
  if (!studioReady) {
    studioReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS utility_tools_meta (
          tool_slug TEXT PRIMARY KEY,
          route_path TEXT NOT NULL,
          flyout_group TEXT NOT NULL,
          tool_kind TEXT DEFAULT 'client_tool',
          is_direct_link INTEGER DEFAULT 0,
          title_en TEXT NOT NULL,
          title_or TEXT DEFAULT '',
          summary_en TEXT DEFAULT '',
          summary_or TEXT DEFAULT '',
          badge_label TEXT DEFAULT '100% On-Device',
          privacy_note TEXT DEFAULT 'Runs locally in your browser · Zero file upload',
          cross_hubs_json TEXT DEFAULT '[]',
          formula_config_json TEXT DEFAULT '{}',
          faqs_json TEXT DEFAULT '[]',
          sort_order INTEGER DEFAULT 100,
          is_pinned INTEGER DEFAULT 0,
          is_featured INTEGER DEFAULT 0,
          is_enabled INTEGER DEFAULT 1,
          deleted_at TEXT DEFAULT '',
          updated_at TEXT
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS utility_guides_checklists (
          item_key TEXT PRIMARY KEY,
          tool_slug TEXT NOT NULL,
          title_en TEXT NOT NULL,
          title_or TEXT DEFAULT '',
          steps_json TEXT DEFAULT '[]',
          official_url TEXT DEFAULT '',
          badge_text TEXT DEFAULT '',
          sort_order INTEGER DEFAULT 100,
          is_enabled INTEGER DEFAULT 1,
          updated_at TEXT
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS utility_revisions (
          id TEXT PRIMARY KEY,
          entity_kind TEXT NOT NULL,
          entity_key TEXT NOT NULL,
          label TEXT NOT NULL,
          snapshot_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS utilities_portal_config (
          config_key TEXT PRIMARY KEY,
          config_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`)
      ]);

      // Add optional columns non-destructively if missing on live D1
      for (const colSql of [
        `ALTER TABLE odisha_districts ADD COLUMN helpline TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE odisha_districts ADD COLUMN highlights_or TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE utility_tools_meta ADD COLUMN formula_config_json TEXT NOT NULL DEFAULT '{}'`,
        `ALTER TABLE utility_tools_meta ADD COLUMN faqs_json TEXT NOT NULL DEFAULT '[]'`
      ]) {
        try { await db.prepare(colSql).run(); } catch {}
      }

      const nowIso = new Date().toISOString();
      const seedStmts = SEED_UTILITIES_24.map((row) =>
        db.prepare(`
          INSERT OR IGNORE INTO utility_tools_meta (
            tool_slug, route_path, flyout_group, tool_kind, is_direct_link,
            title_en, title_or, summary_en, summary_or, badge_label, privacy_note,
            cross_hubs_json, sort_order, is_pinned, is_featured, is_enabled, deleted_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, '', ?)
        `).bind(...row, nowIso)
      );
      const guideStmts = SEED_GUIDES_CHECKLISTS.map((g) =>
        db.prepare(`
          INSERT OR IGNORE INTO utility_guides_checklists (
            item_key, tool_slug, title_en, title_or, steps_json, official_url, badge_text, sort_order, is_enabled, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        `).bind(...g, nowIso)
      );
      await db.batch([...seedStmts, ...guideStmts]);
    })().catch((e) => { studioReady = null; throw e; });
  }
  return studioReady;
}

async function saveUtilityRevision(db, entityKind, entityKey, label, snapshot) {
  if (!db || !entityKey) return;
  const id = `urev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO utility_revisions (id, entity_kind, entity_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, String(entityKind), String(entityKey), String(label || 'Saved').slice(0, 140), JSON.stringify(snapshot || {}), nowIso)
    .run().catch(() => {});
  await db.prepare(`
    DELETE FROM utility_revisions
    WHERE entity_kind = ? AND entity_key = ? AND id NOT IN (
      SELECT id FROM utility_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(entityKind), String(entityKey), String(entityKind), String(entityKey)).run().catch(() => {});
}

/**
 * Exact 30-district deduplication (fixes legacy duplicate Nabarangpur/Nabrangpur rows without dropping D1 data).
 */
export function dedupeOdishaDistricts(rows) {
  const seen = new Map();
  for (const r of (rows || [])) {
    const normSlug = String(r.slug || '').trim().toLowerCase().replace(/^nabrangpur$/, 'nabarangpur');
    const normName = String(r.name_en || '').trim().toLowerCase().replace(/^nabrangpur$/, 'nabarangpur');
    const key = normSlug || normName;
    if (!key) continue;
    const prev = seen.get(key);
    const blocks = parseJson(r.blocks_json, []);
    const subs = parseJson(r.subdivisions_json, []);
    const tehsils = parseJson(r.tehsils_json, []);
    const item = {
      ...r,
      slug: normSlug || r.slug,
      blocks: Array.isArray(blocks) ? blocks : [],
      subdivisions: Array.isArray(subs) ? subs : [],
      tehsils: Array.isArray(tehsils) ? tehsils : []
    };
    if (!prev || (item.blocks.length > prev.blocks.length) || (!prev.name_or && item.name_or)) {
      seen.set(key, item);
    }
  }
  return Array.from(seen.values()).sort((a, b) => {
    const dc = String(a.division || '').localeCompare(String(b.division || ''));
    return dc !== 0 ? dc : String(a.name_en || '').localeCompare(String(b.name_en || ''));
  });
}

function computeEnOrParity(item) {
  const hasTitle = String(item.title_or || '').trim().length >= 2;
  const hasSum = String(item.summary_or || '').trim().length >= 6;
  if (hasTitle && hasSum) return 'bilingual';
  if (hasTitle) return 'partial';
  return 'missing';
}

/**
 * Active 2026 Google SEO readiness score (0–100%):
 * Validates WebApplication + BreadcrumbList + ItemList structured data (NEVER retired FAQPage or HowTo).
 */
function computeUtilitySeoScore(item) {
  let pts = 0;
  if (String(item.title_en || '').trim().length >= 6) pts += 25;
  if (String(item.title_or || '').trim().length >= 3) pts += 15;
  if (String(item.summary_en || '').trim().length >= 24) pts += 20;
  if (String(item.route_path || '').startsWith('/utilities/')) pts += 15;
  if (String(item.badge_label || '').trim() && String(item.privacy_note || '').trim()) pts += 15;
  if (Array.isArray(item.cross_hubs) && item.cross_hubs.length > 0) pts += 10;
  return Math.min(100, pts);
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM utilities_portal_config WHERE config_key = 'portal_settings'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    cross_hub_embeds: { ...DEFAULT_PORTAL_CONFIG.cross_hub_embeds, ...(parsed.cross_hub_embeds || {}) },
    flyout_groups: Array.isArray(parsed.flyout_groups) && parsed.flyout_groups.length ? parsed.flyout_groups : FLYOUT_GROUPS
  };
}

async function loadTelemetryMap(db) {
  const map = new Map();
  const rows = await safeAll(
    db,
    `SELECT path,
            COUNT(*) AS views,
            SUM(CASE WHEN LOWER(COALESCE(event_type, '')) LIKE '%launch%' OR LOWER(COALESCE(event_type, '')) LIKE '%calc%' OR LOWER(COALESCE(event_type, '')) LIKE '%click%' THEN 1 ELSE 0 END) AS launches
     FROM analytics_events
     WHERE path LIKE '/utilities/%'
     GROUP BY path
     LIMIT 200`
  );
  for (const r of rows) {
    const slug = String(r.path || '').replace(/^\/utilities\//, '').replace(/\.html$/i, '').replace(/\/+$/, '').split('?')[0];
    if (slug) map.set(slug, { views: Number(r.views || 0), launches: Number(r.launches || 0) });
  }
  return map;
}

export async function loadHydratedUtilities(db) {
  await ensureUtilitiesStudioSchema(db);
  const [toolRows, districtRows, portalRows, guideRows, holidayRows, telemetryMap] = await Promise.all([
    safeAll(db, `SELECT * FROM utility_tools_meta ORDER BY is_pinned DESC, sort_order ASC, title_en ASC`),
    safeAll(db, `SELECT * FROM odisha_districts WHERE deleted_at IS NULL ORDER BY division ASC, name_en ASC`),
    safeAll(db, `SELECT * FROM govt_portals_directory WHERE deleted_at IS NULL ORDER BY is_featured DESC, sort_order ASC, id ASC`),
    safeAll(db, `SELECT * FROM utility_guides_checklists ORDER BY sort_order ASC, item_key ASC`),
    safeAll(db, `SELECT * FROM odisha_holidays WHERE deleted_at IS NULL ORDER BY holiday_date ASC`),
    loadTelemetryMap(db)
  ]);

  const activeUtilities = [];
  const trashedItems = [];
  for (const r of toolRows) {
    const crossHubs = parseJson(r.cross_hubs_json, []);
    const storedFormula = parseJson(r.formula_config_json, {});
    const defaultFormula = DEFAULT_TOOL_FORMULAS[String(r.tool_slug)] || {};
    const formulaConfig = { ...defaultFormula, ...(storedFormula && typeof storedFormula === 'object' ? storedFormula : {}) };
    const faqs = parseJson(r.faqs_json, []);
    const tel = telemetryMap.get(r.tool_slug) || { views: 0, launches: 0 };
    const item = {
      tool_slug: String(r.tool_slug),
      route_path: String(r.route_path || `/utilities/${r.tool_slug}`),
      flyout_group: String(r.flyout_group || 'calculators'),
      tool_kind: String(r.tool_kind || 'client_tool'),
      is_direct_link: Number(r.is_direct_link || 0),
      title_en: String(r.title_en || ''),
      title_or: String(r.title_or || ''),
      summary_en: String(r.summary_en || ''),
      summary_or: String(r.summary_or || ''),
      badge_label: String(r.badge_label || '100% On-Device'),
      privacy_note: String(r.privacy_note || ''),
      cross_hubs: Array.isArray(crossHubs) ? crossHubs : [],
      formula_config: formulaConfig,
      formula_config_json: JSON.stringify(formulaConfig),
      faqs: Array.isArray(faqs) ? faqs : [],
      sort_order: Number(r.sort_order || 100),
      is_pinned: Number(r.is_pinned || 0),
      is_featured: Number(r.is_featured || 0),
      is_enabled: Number(r.is_enabled ?? 1),
      status: String(r.deleted_at || '').trim() ? 'trashed' : (Number(r.is_enabled ?? 1) === 1 ? 'published' : 'draft'),
      deleted_at: String(r.deleted_at || ''),
      updated_at: String(r.updated_at || ''),
      telemetry: tel
    };
    item.enOrParity = computeEnOrParity(item);
    item.seoScore = computeUtilitySeoScore(item);
    if (item.deleted_at) trashedItems.push(item);
    else activeUtilities.push(item);
  }

  const districts = dedupeOdishaDistricts(districtRows);
  const guidesChecklists = guideRows.map((g) => ({
    ...g,
    steps: parseJson(g.steps_json, [])
  }));

  return {
    utilities: activeUtilities,
    trashedItems,
    districts,
    portals: portalRows,
    guidesChecklists,
    calendarEvents: holidayRows
  };
}

function buildPublicUtilitiesJsonLd(utilities) {
  const breadcrumbList = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
      { '@type': 'ListItem', position: 2, name: 'Citizen & Exam Utilities', item: 'https://csodisha.com/utilities/' }
    ]
  };
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Common Sense Odisha — 24 Citizen & Exam Utilities',
    url: 'https://csodisha.com/utilities/',
    numberOfItems: utilities.length,
    itemListElement: utilities.slice(0, 30).map((u, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'WebApplication',
        name: u.title_en,
        url: `https://csodisha.com${u.route_path}`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        dateModified: u.updated_at || new Date().toISOString().slice(0, 10)
      }
    }))
  };
  return { breadcrumbList, itemList };
}

// ============================================================================
// PUBLIC SYNC ENDPOINT: GET /api/public/utilities-live (+ ?preview=draft)
// ============================================================================
export async function handlePublicUtilitiesLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: PUBLIC_SWR_HEADERS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405, PUBLIC_SWR_HEADERS);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500, NO_STORE_HEADERS);

  const url = new URL(request.url);
  const wantDraft = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantDraft) {
    try {
      const actor = await requireAdmin(request, env);
      if (actor) isAdminPreview = true;
    } catch {
      isAdminPreview = false;
    }
  }

  const [hydrated, portalConfig] = await Promise.all([
    loadHydratedUtilities(env.DB),
    loadPortalConfig(env.DB)
  ]);

  const visibleUtilities = hydrated.utilities.filter((u) => isAdminPreview || u.is_enabled === 1);
  const featuredUtilities = visibleUtilities.filter((u) => u.is_featured === 1).slice(0, 8);
  const jsonLd = buildPublicUtilitiesJsonLd(visibleUtilities);

  return json({
    ok: true,
    previewMode: isAdminPreview ? 'draft' : 'live',
    total: visibleUtilities.length,
    utilities: visibleUtilities,
    featuredUtilities,
    flyoutGroups: portalConfig.flyout_groups,
    districts: hydrated.districts,
    portals: hydrated.portals,
    guidesChecklists: hydrated.guidesChecklists.filter((g) => isAdminPreview || Number(g.is_enabled) === 1),
    calendarEvents: hydrated.calendarEvents,
    portalConfig,
    jsonLd,
    syncedAt: new Date().toISOString()
  }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

// ============================================================================
// ADMIN ENDPOINT: GET & POST /api/admin/utilities-studio
// ============================================================================
export async function handleAdminUtilitiesStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureUtilitiesStudioSchema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const entityKind = String(url.searchParams.get('entityKind') || '').trim();
    const entityKey = String(url.searchParams.get('entityKey') || '').trim();

    const [hydrated, portalConfig, revisions] = await Promise.all([
      loadHydratedUtilities(env.DB),
      loadPortalConfig(env.DB),
      entityKind && entityKey
        ? safeAll(env.DB, `SELECT id, entity_kind, entity_key, label, created_at FROM utility_revisions WHERE entity_kind = ? AND entity_key = ? ORDER BY created_at DESC LIMIT 5`, [entityKind, entityKey])
        : Promise.resolve([])
    ]);

    const totalBlocks = hydrated.districts.reduce((s, d) => s + (Array.isArray(d.blocks) ? d.blocks.length : 0), 0);
    const kpis = {
      allUtilities24: hydrated.utilities.length,
      clientTools: hydrated.utilities.filter((u) => u.tool_kind === 'client_tool').length,
      districts30: hydrated.districts.length,
      totalBlocks,
      verifiedPortalsHelplines: hydrated.portals.length,
      calendarEvents: hydrated.calendarEvents.length,
      missingOdia: hydrated.utilities.filter((u) => u.enOrParity !== 'bilingual').length,
      publishedUtilities: hydrated.utilities.filter((u) => u.is_enabled === 1).length,
      draftUtilities: hydrated.utilities.filter((u) => u.is_enabled !== 1).length
    };

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      utilities: hydrated.utilities,
      trashedItems: hydrated.trashedItems,
      districts: hydrated.districts,
      portals: hydrated.portals,
      guidesChecklists: hydrated.guidesChecklists,
      calendarEvents: hydrated.calendarEvents,
      portalConfig,
      revisions
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action);

    const purge = () => invalidateAllPublicCaches(request, [
      '/utilities/', '/api/public/utilities-live', '/api/public/utilities/districts',
      '/api/public/utilities/portals', '/api/public/utilities/holidays', '/sitemap.xml', '/'
    ]).catch(() => {});

    // 1. SAVE UTILITY METADATA
    if (action === 'save_utility') {
      const u = body.utility || body;
      const titleEn = String(u.title_en || '').trim();
      if (titleEn.length < 3) return json({ ok: false, error: 'Utility English title is required.' }, 400);
      const slug = slugify(u.tool_slug || titleEn, `util-${Date.now().toString(36)}`);
      const prev = await safeFirst(env.DB, 'SELECT * FROM utility_tools_meta WHERE tool_slug = ?', [slug]);
      if (prev) await saveUtilityRevision(env.DB, 'utility', slug, 'Edited Utility Metadata', prev);

      const routePath = String(u.route_path || `/utilities/${slug}`).trim();
      const flyoutGroup = FLYOUT_GROUPS.some((g) => g.key === u.flyout_group) ? u.flyout_group : 'calculators';
      const toolKind = ['client_tool', 'data_directory', 'guide_checklist', 'calendar'].includes(u.tool_kind) ? u.tool_kind : 'client_tool';
      const crossHubs = Array.isArray(u.cross_hubs) ? u.cross_hubs.map(String) : [];
      const formulaObj = (u.formula_config && typeof u.formula_config === 'object')
        ? u.formula_config
        : parseJson(u.formula_config_json, parseJson(prev && prev.formula_config_json, DEFAULT_TOOL_FORMULAS[slug] || {}));
      const faqsArr = Array.isArray(u.faqs)
        ? u.faqs.slice(0, 10)
        : parseJson(u.faqs_json, parseJson(prev && prev.faqs_json, []));

      await env.DB.prepare(`
        INSERT INTO utility_tools_meta (
          tool_slug, route_path, flyout_group, tool_kind, is_direct_link,
          title_en, title_or, summary_en, summary_or, badge_label, privacy_note,
          cross_hubs_json, formula_config_json, faqs_json, sort_order, is_pinned, is_featured, is_enabled, deleted_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(tool_slug) DO UPDATE SET
          route_path = excluded.route_path,
          flyout_group = excluded.flyout_group,
          tool_kind = excluded.tool_kind,
          is_direct_link = excluded.is_direct_link,
          title_en = excluded.title_en,
          title_or = excluded.title_or,
          summary_en = excluded.summary_en,
          summary_or = excluded.summary_or,
          badge_label = excluded.badge_label,
          privacy_note = excluded.privacy_note,
          cross_hubs_json = excluded.cross_hubs_json,
          formula_config_json = excluded.formula_config_json,
          faqs_json = excluded.faqs_json,
          sort_order = excluded.sort_order,
          is_pinned = excluded.is_pinned,
          is_featured = excluded.is_featured,
          is_enabled = excluded.is_enabled,
          deleted_at = '',
          updated_at = excluded.updated_at
      `).bind(
        slug,
        routePath.startsWith('/') ? routePath.slice(0, 160) : `/utilities/${slug}`,
        flyoutGroup,
        toolKind,
        u.is_direct_link ? 1 : 0,
        titleEn.slice(0, 180),
        String(u.title_or || '').slice(0, 200),
        String(u.summary_en || '').slice(0, 600),
        String(u.summary_or || '').slice(0, 600),
        String(u.badge_label || '100% On-Device').slice(0, 60),
        String(u.privacy_note || 'Runs locally in your browser · Zero file upload').slice(0, 160),
        JSON.stringify(crossHubs),
        JSON.stringify(formulaObj || {}),
        JSON.stringify(Array.isArray(faqsArr) ? faqsArr : []),
        Number(u.sort_order || 100),
        u.is_pinned ? 1 : 0,
        u.is_featured ? 1 : 0,
        u.status === 'draft' || u.is_enabled === 0 ? 0 : 1,
        nowIso
      ).run();
      await purge();
      return json({ ok: true, tool_slug: slug });
    }

    // 1b. v550: BATCH & SINGLE $0 AI ENRICHMENT ACROSS ALL 24 TOOLS (never overwrites custom configs)
    if (action === 'batch_enrich_utilities' || action === 'enrich_utility') {
      const hydrated = await loadHydratedUtilities(env.DB);
      const targetSlug = String(body.tool_slug || '').trim();
      const pool = targetSlug
        ? hydrated.utilities.filter((x) => x.tool_slug === targetSlug)
        : hydrated.utilities;
      const candidates = pool.filter((u) => (
        !String(u.title_or || '').trim()
        || !String(u.summary_en || '').trim()
        || !String(u.summary_or || '').trim()
        || !Array.isArray(u.faqs) || !u.faqs.length
        || !Array.isArray(u.cross_hubs) || !u.cross_hubs.length
      )).slice(0, 28);

      let aiMap = {};
      let providerUsed = 'Local Rule Engine';
      if (candidates.length) {
        try {
          const compact = candidates.map((u) => ({
            slug: u.tool_slug,
            title_en: u.title_en,
            flyout: u.flyout_group,
            has_or: Boolean(String(u.title_or || '').trim()),
            has_faqs: Array.isArray(u.faqs) && u.faqs.length > 0
          }));
          const aiRes = await invokeStudioAi(env, {
            task: 'suggest_and_draft',
            systemPrompt: 'You are Common Sense Odisha Citizen Utilities Editor. Return strict valid JSON object keyed by tool_slug. Use natural Unicode NFC Odia (ଓଡ଼ିଆ).',
            userPrompt: `Enrich these Odisha citizen/exam utilities with missing Odia titles, EN/Odia summaries, 2 concise bilingual FAQs, and cross_hubs (subset of: jobs, exams, schemes, study, careers). Return JSON keyed by slug:\n${JSON.stringify(compact)}`,
            structuredJson: true,
            maxTokens: 2800,
            temperature: 0.2
          });
          if (aiRes && aiRes.parsed && typeof aiRes.parsed === 'object') {
            aiMap = aiRes.parsed;
            providerUsed = aiRes.providerLabel || aiRes.provider || '$0 Free AI';
          }
        } catch { /* fallback to deterministic defaults */ }
      }

      let enrichedCount = 0;
      const updatedSlugs = [];
      for (const u of candidates) {
        const ai = (aiMap && aiMap[u.tool_slug]) || {};
        const nextTitleOr = String(u.title_or || '').trim() || String(ai.title_or || `${u.title_en} — ଓଡ଼ିଆ`).trim().normalize('NFC');
        const nextSumEn = String(u.summary_en || '').trim() || String(ai.summary_en || `100% on-device ${u.title_en} verified for Odisha 2026–27 norms.`).trim();
        const nextSumOr = String(u.summary_or || '').trim() || String(ai.summary_or || `${nextTitleOr} — ଓଡ଼ିଶା ନାଗରିକ ଓ ପରୀକ୍ଷାର୍ଥୀଙ୍କ ପାଇଁ ମାଗଣା ଉପକରଣ।`).trim().normalize('NFC');
        const nextFaqs = (Array.isArray(u.faqs) && u.faqs.length)
          ? u.faqs
          : (Array.isArray(ai.faqs) && ai.faqs.length ? ai.faqs.slice(0, 6) : buildDefaultToolFaqs(u));
        const nextCross = (Array.isArray(u.cross_hubs) && u.cross_hubs.length)
          ? u.cross_hubs
          : (Array.isArray(ai.cross_hubs) && ai.cross_hubs.length ? ai.cross_hubs.map(String) : ['jobs', 'schemes']);

        await env.DB.prepare(`
          UPDATE utility_tools_meta
          SET title_or = ?, summary_en = ?, summary_or = ?, faqs_json = ?, cross_hubs_json = ?, updated_at = ?
          WHERE tool_slug = ?
        `).bind(
          nextTitleOr.slice(0, 200),
          nextSumEn.slice(0, 600),
          nextSumOr.slice(0, 600),
          JSON.stringify(nextFaqs),
          JSON.stringify(nextCross),
          nowIso,
          u.tool_slug
        ).run();
        enrichedCount += 1;
        updatedSlugs.push(u.tool_slug);
      }

      if (enrichedCount > 0) await purge();
      return json({ ok: true, enrichedCount, totalScanned: pool.length, provider: providerUsed, updatedSlugs });
    }

    // 2. TOGGLE LIVE / PIN / FEATURED / REORDER
    if ((action === 'toggle_live' || action === 'toggle_pin' || action === 'toggle_featured') && body.tool_slug) {
      const slug = String(body.tool_slug);
      const prev = await safeFirst(env.DB, 'SELECT * FROM utility_tools_meta WHERE tool_slug = ?', [slug]);
      if (!prev) return json({ ok: false, error: 'Utility not found' }, 404);
      await saveUtilityRevision(env.DB, 'utility', slug, `Toggled ${action}`, prev);
      const col = action === 'toggle_live' ? 'is_enabled' : (action === 'toggle_pin' ? 'is_pinned' : 'is_featured');
      const next = Number(prev[col] || 0) === 1 ? 0 : 1;
      await env.DB.prepare(`UPDATE utility_tools_meta SET ${col} = ?, updated_at = ? WHERE tool_slug = ?`).bind(next, nowIso, slug).run();
      await purge();
      return json({ ok: true, tool_slug: slug, [col]: next });
    }

    if (action === 'reorder_utilities' && Array.isArray(body.order)) {
      const stmts = body.order.slice(0, 60).map((slug, idx) =>
        env.DB.prepare('UPDATE utility_tools_meta SET sort_order = ?, updated_at = ? WHERE tool_slug = ?').bind((idx + 1) * 10, nowIso, String(slug))
      );
      if (stmts.length) await env.DB.batch(stmts);
      await purge();
      return json({ ok: true, reordered: stmts.length });
    }

    // 3. SAVE DISTRICT (30-District Odisha Atlas & 314 Blocks)
    if (action === 'save_district') {
      const d = body.district || body;
      const slug = slugify(d.slug || d.name_en, '');
      if (!slug) return json({ ok: false, error: 'District slug is required.' }, 400);
      const prev = await safeFirst(env.DB, 'SELECT * FROM odisha_districts WHERE slug = ?', [slug]);
      if (!prev) return json({ ok: false, error: 'District not found.' }, 404);
      await saveUtilityRevision(env.DB, 'district', slug, 'Edited District Atlas Record', prev);

      const blocksArr = Array.isArray(d.blocks)
        ? d.blocks.map((x) => String(x || '').trim()).filter(Boolean)
        : String(d.blocks_csv || '').split(',').map((x) => x.trim()).filter(Boolean);
      const subsArr = Array.isArray(d.subdivisions)
        ? d.subdivisions.map((x) => String(x || '').trim()).filter(Boolean)
        : parseJson(prev.subdivisions_json, []);

      await env.DB.prepare(`
        UPDATE odisha_districts SET
          name_en = ?, name_or = ?, division = ?, hq_en = ?, hq_or = ?,
          blocks_json = ?, subdivisions_json = ?, pin_prefixes = ?,
          collectorate_url = ?, helpline = ?, rivers_en = ?, gi_tags_en = ?,
          highlights_or = ?, updated_at = ?
        WHERE slug = ?
      `).bind(
        String(d.name_en || prev.name_en).slice(0, 80),
        String(d.name_or !== undefined ? d.name_or : prev.name_or).slice(0, 100),
        ['Central', 'Northern', 'Southern'].includes(d.division) ? d.division : prev.division,
        String(d.hq_en !== undefined ? d.hq_en : prev.hq_en).slice(0, 100),
        String(d.hq_or !== undefined ? d.hq_or : prev.hq_or).slice(0, 100),
        JSON.stringify(blocksArr.length ? blocksArr : parseJson(prev.blocks_json, [])),
        JSON.stringify(subsArr),
        String(d.pin_prefixes !== undefined ? d.pin_prefixes : prev.pin_prefixes).slice(0, 80),
        safeUrl(d.collectorate_url !== undefined ? d.collectorate_url : prev.collectorate_url),
        String(d.helpline !== undefined ? d.helpline : (prev.helpline || '')).slice(0, 80),
        String(d.rivers_en !== undefined ? d.rivers_en : prev.rivers_en).slice(0, 260),
        String(d.gi_tags_en !== undefined ? d.gi_tags_en : prev.gi_tags_en).slice(0, 320),
        String(d.highlights_or !== undefined ? d.highlights_or : (prev.highlights_or || '')).slice(0, 320),
        nowIso,
        slug
      ).run();
      await purge();
      return json({ ok: true, slug });
    }

    // 4. PORTALS & HELPLINES CRUD
    if (action === 'save_portal') {
      const p = body.portal || body;
      const titleEn = String(p.title_en || '').trim();
      const officialUrl = safeUrl(p.official_url || '');
      if (!titleEn) return json({ ok: false, error: 'Portal or Helpline title is required.' }, 400);
      const isHelpline = p.category === 'helplines';
      const badge = officialUrl ? (detectDomainBadge(officialUrl) || (isHelpline ? 'Toll-Free' : '')) : (isHelpline ? 'Toll-Free' : '');
      if (!isHelpline && (!officialUrl || !detectDomainBadge(officialUrl))) {
        return json({ ok: false, error: 'Verified portals must use an official .gov.in, .nic.in, .org.in, or .ac.in URL.' }, 400);
      }
      const finalUrl = officialUrl || `https://odisha.gov.in/#helpline-${slugify(titleEn)}`;

      if (p.id) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM govt_portals_directory WHERE id = ?', [Number(p.id)]);
        if (prev) await saveUtilityRevision(env.DB, 'portal', String(p.id), 'Edited Portal/Helpline', prev);
        await env.DB.prepare(`
          UPDATE govt_portals_directory SET
            category = ?, title_en = ?, title_or = ?, domain_badge = ?, official_url = ?,
            helpline = ?, summary_en = ?, summary_or = ?, is_featured = ?, sort_order = ?, updated_at = ?
          WHERE id = ?
        `).bind(
          String(p.category || 'citizen-services').slice(0, 60),
          titleEn.slice(0, 180), String(p.title_or || '').slice(0, 200),
          badge || '.gov.in', finalUrl, String(p.helpline || '').slice(0, 80),
          String(p.summary_en || '').slice(0, 500), String(p.summary_or || '').slice(0, 500),
          p.is_featured ? 1 : 0, Number(p.sort_order || 10), nowIso, Number(p.id)
        ).run();
        await purge();
        return json({ ok: true, id: Number(p.id) });
      }
      const ins = await env.DB.prepare(`
        INSERT INTO govt_portals_directory (category, title_en, title_or, domain_badge, official_url, helpline, summary_en, summary_or, is_featured, sort_order, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        String(p.category || 'citizen-services').slice(0, 60),
        titleEn.slice(0, 180), String(p.title_or || '').slice(0, 200),
        badge || '.gov.in', finalUrl, String(p.helpline || '').slice(0, 80),
        String(p.summary_en || '').slice(0, 500), String(p.summary_or || '').slice(0, 500),
        p.is_featured ? 1 : 0, Number(p.sort_order || 10), nowIso
      ).run();
      await purge();
      return json({ ok: true, id: ins?.meta?.last_row_id || 0 });
    }

    if (action === 'delete_portal' && body.id) {
      const prev = await safeFirst(env.DB, 'SELECT * FROM govt_portals_directory WHERE id = ?', [Number(body.id)]);
      if (prev) await saveUtilityRevision(env.DB, 'portal', String(body.id), 'Deleted Portal/Helpline', prev);
      await env.DB.prepare('UPDATE govt_portals_directory SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(nowIso, nowIso, Number(body.id)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    // 5. GUIDES & OTR CHECKLISTS CRUD
    if (action === 'save_guide_checklist') {
      const g = body.guide || body;
      const titleEn = String(g.title_en || '').trim();
      const toolSlug = String(g.tool_slug || 'edistrict-certificate-helper').trim();
      if (!titleEn) return json({ ok: false, error: 'Guide title is required.' }, 400);
      const itemKey = slugify(g.item_key || `${toolSlug}-${titleEn}`, `gc-${Date.now().toString(36)}`);
      const prev = await safeFirst(env.DB, 'SELECT * FROM utility_guides_checklists WHERE item_key = ?', [itemKey]);
      if (prev) await saveUtilityRevision(env.DB, 'guide', itemKey, 'Edited Guide/Checklist', prev);

      const stepsArr = Array.isArray(g.steps)
        ? g.steps.map((st) => ({ en: String(st?.en || '').trim(), or: String(st?.or || '').trim() })).filter((st) => st.en || st.or)
        : [];
      await env.DB.prepare(`
        INSERT INTO utility_guides_checklists (item_key, tool_slug, title_en, title_or, steps_json, official_url, badge_text, sort_order, is_enabled, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(item_key) DO UPDATE SET
          tool_slug = excluded.tool_slug, title_en = excluded.title_en, title_or = excluded.title_or,
          steps_json = excluded.steps_json, official_url = excluded.official_url, badge_text = excluded.badge_text,
          sort_order = excluded.sort_order, is_enabled = excluded.is_enabled, updated_at = excluded.updated_at
      `).bind(
        itemKey, toolSlug, titleEn.slice(0, 200), String(g.title_or || '').slice(0, 220),
        JSON.stringify(stepsArr), safeUrl(g.official_url || ''), String(g.badge_text || '').slice(0, 60),
        Number(g.sort_order || 10), g.is_enabled === 0 ? 0 : 1, nowIso
      ).run();
      await purge();
      return json({ ok: true, item_key: itemKey });
    }

    if (action === 'delete_guide_checklist' && body.item_key) {
      await env.DB.prepare('DELETE FROM utility_guides_checklists WHERE item_key = ?').bind(String(body.item_key)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    // 6. 2026–27 CALENDAR EVENTS CRUD
    if (action === 'save_calendar_event') {
      const ev = body.event || body;
      const dt = String(ev.holiday_date || '').trim().slice(0, 10);
      const titleEn = String(ev.title_en || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || !titleEn) {
        return json({ ok: false, error: 'Valid YYYY-MM-DD date and English title are required.' }, 400);
      }
      const yr = Number(dt.slice(0, 4)) || 2026;
      const hType = ['gazetted', 'optional', 'bank', 'exam-window'].includes(ev.holiday_type) ? ev.holiday_type : 'gazetted';
      if (ev.id) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM odisha_holidays WHERE id = ?', [Number(ev.id)]);
        if (prev) await saveUtilityRevision(env.DB, 'calendar', String(ev.id), 'Edited Calendar Event', prev);
        await env.DB.prepare(`
          UPDATE odisha_holidays SET holiday_date = ?, year_num = ?, title_en = ?, title_or = ?, holiday_type = ?, notes_en = ?, updated_at = ? WHERE id = ?
        `).bind(dt, yr, titleEn.slice(0, 180), String(ev.title_or || '').slice(0, 200), hType, String(ev.notes_en || '').slice(0, 320), nowIso, Number(ev.id)).run();
        await purge();
        return json({ ok: true, id: Number(ev.id) });
      }
      const ins = await env.DB.prepare(`
        INSERT OR REPLACE INTO odisha_holidays (holiday_date, year_num, title_en, title_or, holiday_type, notes_en, deleted_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, NULL, ?)
      `).bind(dt, yr, titleEn.slice(0, 180), String(ev.title_or || '').slice(0, 200), hType, String(ev.notes_en || '').slice(0, 320), nowIso).run();
      await purge();
      return json({ ok: true, id: ins?.meta?.last_row_id || 0 });
    }

    if (action === 'delete_calendar_event' && body.id) {
      await env.DB.prepare('UPDATE odisha_holidays SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(nowIso, nowIso, Number(body.id)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    // 7. TRASH / RESTORE / PERMANENT DELETE / BULK ACTION
    if (action === 'trash_item' && body.tool_slug) {
      const slug = String(body.tool_slug);
      const prev = await safeFirst(env.DB, 'SELECT * FROM utility_tools_meta WHERE tool_slug = ?', [slug]);
      if (prev) await saveUtilityRevision(env.DB, 'utility', slug, 'Moved to Trash', prev);
      await env.DB.prepare('UPDATE utility_tools_meta SET is_enabled = 0, deleted_at = ?, updated_at = ? WHERE tool_slug = ?').bind(nowIso, nowIso, slug).run();
      await purge();
      return json({ ok: true, trashed: true });
    }

    if (action === 'restore_item' && (body.tool_slug || (Array.isArray(body.keys) && body.keys.length))) {
      const slugs = Array.isArray(body.keys) && body.keys.length ? body.keys.map(String).filter(Boolean).slice(0, 40) : [String(body.tool_slug)];
      for (const s of slugs) {
        await env.DB.prepare("UPDATE utility_tools_meta SET is_enabled = 0, deleted_at = '', updated_at = ? WHERE tool_slug = ?").bind(nowIso, s).run();
      }
      await purge();
      return json({ ok: true, restored: true, restoredCount: slugs.length, status: 'draft' });
    }

    if (action === 'empty_trash') {
      if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required to empty Trash.' }, 400);
      const res = await env.DB.prepare("DELETE FROM utility_tools_meta WHERE deleted_at != ''").run();
      await purge();
      return json({ ok: true, purged: Number(res?.meta?.changes || 0) });
    }

    if (action === 'delete_permanent' && body.tool_slug) {
      if (body.confirm !== true) return json({ ok: false, error: 'Explicit confirmation required.' }, 400);
      await env.DB.prepare('DELETE FROM utility_tools_meta WHERE tool_slug = ?').bind(String(body.tool_slug)).run();
      await purge();
      return json({ ok: true, deleted: true });
    }

    if (action === 'bulk_action') {
      const op = String(body.bulkOp || body.op || '');
      const keys = Array.isArray(body.keys) ? body.keys.map(String).filter(Boolean).slice(0, 40) : [];
      if (!keys.length) return json({ ok: false, error: 'No utilities selected.' }, 400);
      let affected = 0;
      for (const slug of keys) {
        if (op === 'publish' || op === 'draft') {
          await env.DB.prepare('UPDATE utility_tools_meta SET is_enabled = ?, updated_at = ? WHERE tool_slug = ?').bind(op === 'publish' ? 1 : 0, nowIso, slug).run();
          affected++;
        } else if (op === 'feature') {
          await env.DB.prepare('UPDATE utility_tools_meta SET is_featured = 1, updated_at = ? WHERE tool_slug = ?').bind(nowIso, slug).run();
          affected++;
        } else if (op === 'assign_flyout' && FLYOUT_GROUPS.some((g) => g.key === body.flyout_group)) {
          await env.DB.prepare('UPDATE utility_tools_meta SET flyout_group = ?, updated_at = ? WHERE tool_slug = ?').bind(body.flyout_group, nowIso, slug).run();
          affected++;
        } else if (op === 'trash') {
          await env.DB.prepare('UPDATE utility_tools_meta SET is_enabled = 0, deleted_at = ?, updated_at = ? WHERE tool_slug = ?').bind(nowIso, nowIso, slug).run();
          affected++;
        }
      }
      await purge();
      return json({ ok: true, bulkOp: op, affected });
    }

    // 8. ROLLBACK REVISION
    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM utility_revisions WHERE id = ?', [String(body.revision_id)]);
      if (!rev) return json({ ok: false, error: 'Revision not found.' }, 404);
      const s = parseJson(rev.snapshot_json, {});
      if (rev.entity_kind === 'utility') {
        await env.DB.prepare(`
          UPDATE utility_tools_meta SET
            title_en = ?, title_or = ?, summary_en = ?, summary_or = ?, flyout_group = ?, tool_kind = ?,
            badge_label = ?, privacy_note = ?, cross_hubs_json = ?, sort_order = ?, is_pinned = ?, is_featured = ?,
            is_enabled = ?, deleted_at = '', updated_at = ?
          WHERE tool_slug = ?
        `).bind(
          s.title_en || '', s.title_or || '', s.summary_en || '', s.summary_or || '',
          s.flyout_group || 'calculators', s.tool_kind || 'client_tool',
          s.badge_label || '100% On-Device', s.privacy_note || '', s.cross_hubs_json || '[]',
          Number(s.sort_order || 100), Number(s.is_pinned || 0), Number(s.is_featured || 0),
          Number(s.is_enabled ?? 1), nowIso, rev.entity_key
        ).run();
      } else if (rev.entity_kind === 'district') {
        await env.DB.prepare(`
          UPDATE odisha_districts SET
            name_en = ?, name_or = ?, division = ?, hq_en = ?, hq_or = ?, blocks_json = ?,
            pin_prefixes = ?, collectorate_url = ?, rivers_en = ?, gi_tags_en = ?, updated_at = ?
          WHERE slug = ?
        `).bind(
          s.name_en || '', s.name_or || '', s.division || 'Central', s.hq_en || '', s.hq_or || '',
          s.blocks_json || '[]', s.pin_prefixes || '', s.collectorate_url || '', s.rivers_en || '', s.gi_tags_en || '', nowIso, rev.entity_key
        ).run();
      }
      await purge();
      return json({ ok: true, restored: true });
    }

    // 9. SERVER-SIDE ROUTE, .GOV.IN & DISTRICT .NIC.IN VERIFICATION (v550: 4s timeout + HEAD -> GET fallback)
    if (action === 'verify_links') {
      const hydrated = await loadHydratedUtilities(env.DB);
      const origin = new URL(request.url).origin;
      const scope = String(body.scope || 'all'); // all | tools | portals | districts
      const results = {};
      const targets = [];
      if (scope === 'all' || scope === 'tools') {
        hydrated.utilities.slice(0, 30).forEach((u) => {
          const rp = String(u.route_path || `/utilities/${u.tool_slug}`);
          targets.push({ key: `tool:${u.tool_slug}`, id: u.tool_slug, url: rp.startsWith('/') ? `${origin}${rp}` : rp });
        });
      }
      if (scope === 'all' || scope === 'portals') {
        hydrated.portals.slice(0, 30).forEach((p) => {
          if (p.official_url) targets.push({ key: `portal:${p.id}`, id: `portal:${p.id}`, url: p.official_url });
        });
      }
      if (scope === 'all' || scope === 'districts') {
        hydrated.districts.slice(0, 30).forEach((d) => {
          if (d.collectorate_url) targets.push({ key: `district:${d.slug}`, id: `district:${d.slug}`, url: d.collectorate_url });
        });
      }
      let okCount = 0;
      let brokenCount = 0;
      await Promise.all(targets.map(async (t) => {
        const t0 = Date.now();
        const probe = async (method) => {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4000);
          try {
            return await fetch(t.url, {
              method,
              redirect: 'follow',
              signal: ctrl.signal,
              headers: { 'User-Agent': 'CSOdisha-UtilLinkVerifier/1.0 (+https://csodisha.com)' }
            });
          } finally {
            clearTimeout(timer);
          }
        };
        let status = 0;
        let ok = false;
        try {
          let resp = await probe('HEAD');
          if (resp.status === 405 || resp.status === 403 || resp.status === 400 || resp.status >= 500) {
            resp = await probe('GET');
          }
          status = resp.status;
          ok = status >= 200 && status < 400;
        } catch {
          try {
            const resp = await probe('GET');
            status = resp.status;
            ok = status >= 200 && status < 400;
          } catch {
            status = 0;
            ok = false;
          }
        }
        const latencyMs = Math.max(1, Date.now() - t0);
        if (ok) okCount += 1;
        else brokenCount += 1;
        const entry = {
          id: t.id,
          url: t.url,
          status,
          ok,
          latencyMs,
          ms: latencyMs,
          official: VERIFIED_GOV_RE.test(t.url) || t.url.startsWith(origin)
        };
        results[t.key] = entry;
        if (t.key.startsWith('tool:')) results[t.id] = entry;
      }));
      return json({ ok: true, checked: targets.length, okCount, brokenCount, results, checkedAt: nowIso });
    }

    // 10. PORTAL CONFIG SAVE / EXPORT / IMPORT
    if (action === 'save_portal_config' || action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare(`
        INSERT INTO utilities_portal_config (config_key, config_json, updated_at)
        VALUES ('portal_settings', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at
      `).bind(JSON.stringify(cfg), nowIso).run();
      await purge();
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (action === 'export_config') {
      const [portalConfig, hydrated] = await Promise.all([loadPortalConfig(env.DB), loadHydratedUtilities(env.DB)]);
      return json({ ok: true, portalConfig, utilities: hydrated.utilities, exportedAt: nowIso });
    }

    // 11. INDEXNOW PING
    if (action === 'ping_indexing') {
      const origin = new URL(request.url).origin;
      const hydrated = await loadHydratedUtilities(env.DB);
      const urls = [
        `${origin}/utilities/`,
        ...hydrated.utilities.filter((u) => u.is_enabled === 1).map((u) => `${origin}${u.route_path}`)
      ];
      let dispatched = false;
      const key = env && env.INDEXNOW_KEY ? String(env.INDEXNOW_KEY).trim() : '';
      if (key) {
        try {
          const r = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({ host: new URL(origin).host, key, urlList: urls })
          });
          dispatched = r.ok;
        } catch {}
      }
      return json({
        ok: true,
        urlCount: urls.length,
        indexNow: { configured: Boolean(key), status: dispatched ? 'dispatched' : 'queued', pingedAt: nowIso }
      });
    }

    return json({ ok: false, error: `Unsupported action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

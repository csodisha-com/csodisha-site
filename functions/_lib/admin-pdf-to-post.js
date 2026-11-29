/**
 * Common Sense Odisha — One-Click PDF-to-Post Draft Generator & Publisher API (v462)
 * Endpoints:
 *   POST /api/admin/pdf-to-post          — Extract & parse local PDF upload, public PDF URL, or pasted text
 *                                          into a complete bilingual (EN / ଓଡ଼ିଆ) job_articles draft
 *   POST /api/admin/pdf-to-post/publish  — Upsert reviewed draft into D1 `job_articles` + purge edge caches
 */

import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';
import { syncAndPurgeJobPublish } from './admin-full-site-sync.js';
import { extractJobMetadataFromPdfBytes } from './jobs-publishing-house.js';

export const ODISHA_30_DISTRICTS = [
  { en: 'Angul', or: 'ଅନୁଗୁଳ', aliases: ['angul', 'anugul'] },
  { en: 'Balangir', or: 'ବଲାଙ୍ଗୀର', aliases: ['balangir', 'bolangir'] },
  { en: 'Balasore', or: 'ବାଲେଶ୍ୱର', aliases: ['balasore', 'baleswar', 'baleshwar'] },
  { en: 'Bargarh', or: 'ବରଗଡ଼', aliases: ['bargarh', 'baragarh'] },
  { en: 'Bhadrak', or: 'ଭଦ୍ରକ', aliases: ['bhadrak'] },
  { en: 'Boudh', or: 'ବୌଦ୍ଧ', aliases: ['boudh', 'baudh'] },
  { en: 'Cuttack', or: 'କଟକ', aliases: ['cuttack'] },
  { en: 'Deogarh', or: 'ଦେବଗଡ଼', aliases: ['deogarh', 'debagarh'] },
  { en: 'Dhenkanal', or: 'ଢେଙ୍କାନାଳ', aliases: ['dhenkanal'] },
  { en: 'Gajapati', or: 'ଗଜପତି', aliases: ['gajapati', 'paralakhemundi'] },
  { en: 'Ganjam', or: 'ଗଞ୍ଜାମ', aliases: ['ganjam', 'berhampur', 'brahmapur', 'chatrapur'] },
  { en: 'Jagatsinghpur', or: 'ଜଗତସିଂହପୁର', aliases: ['jagatsinghpur'] },
  { en: 'Jajpur', or: 'ଯାଜପୁର', aliases: ['jajpur'] },
  { en: 'Jharsuguda', or: 'ଝାରସୁଗୁଡ଼ା', aliases: ['jharsuguda'] },
  { en: 'Kalahandi', or: 'କଳାହାଣ୍ଡି', aliases: ['kalahandi', 'bhawanipatna'] },
  { en: 'Kandhamal', or: 'କନ୍ଧମାଳ', aliases: ['kandhamal', 'phulbani'] },
  { en: 'Kendrapara', or: 'କେନ୍ଦ୍ରାପଡ଼ା', aliases: ['kendrapara', 'kendrapada'] },
  { en: 'Kendujhar', or: 'କେନ୍ଦୁଝର', aliases: ['kendujhar', 'keonjhar'] },
  { en: 'Khordha', or: 'ଖୋର୍ଦ୍ଧା', aliases: ['khordha', 'khurda', 'bhubaneswar'] },
  { en: 'Koraput', or: 'କୋରାପୁଟ', aliases: ['koraput', 'jeypore'] },
  { en: 'Malkangiri', or: 'ମାଲକାନଗିରି', aliases: ['malkangiri'] },
  { en: 'Mayurbhanj', or: 'ମୟୂରଭଞ୍ଜ', aliases: ['mayurbhanj', 'baripada'] },
  { en: 'Nabarangpur', or: 'ନବରଙ୍ଗପୁର', aliases: ['nabarangpur', 'nawarangpur'] },
  { en: 'Nayagarh', or: 'ନୟାଗଡ଼', aliases: ['nayagarh'] },
  { en: 'Nuapada', or: 'ନୂଆପଡ଼ା', aliases: ['nuapada'] },
  { en: 'Puri', or: 'ପୁରୀ', aliases: ['puri'] },
  { en: 'Rayagada', or: 'ରାୟଗଡ଼ା', aliases: ['rayagada'] },
  { en: 'Sambalpur', or: 'ସମ୍ବଲପୁର', aliases: ['sambalpur', 'burla'] },
  { en: 'Subarnapur', or: 'ସୁବର୍ଣ୍ଣପୁର', aliases: ['subarnapur', 'sonepur'] },
  { en: 'Sundargarh', or: 'ସୁନ୍ଦରଗଡ଼', aliases: ['sundargarh', 'sundergarh', 'rourkela'] }
];

const MONTHS = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12'
};

function str(v, max = 500) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

function slugify(input, fallback = 'odisha-job-notice') {
  const s = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 88);
  return s || fallback;
}

function safeUrl(raw) {
  const s = str(raw, 600);
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {}
  return '';
}

function jsonRes(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      ...extraHeaders
    }
  });
}

function normalizeDateString(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
  if (m) {
    const dd = Number(m[1]);
    const mm = Number(m[2]);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${m[3]}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
  }
  m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9}),?\s+(\d{4})$/i);
  if (m) {
    const mm = MONTHS[m[2].toLowerCase()];
    const dd = Number(m[1]);
    if (mm && dd >= 1 && dd <= 31) {
      return `${m[3]}-${mm}-${String(dd).padStart(2, '0')}`;
    }
  }
  return '';
}

export const RESERVED_JOB_CATEGORY_SLUGS = ['teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships'];

export function sanitizeJobSlug(input, fallback = 'odisha-job-notice') {
  const s = slugify(input, fallback);
  return RESERVED_JOB_CATEGORY_SLUGS.includes(s) ? `${s}-notice` : s;
}

export function detectJobCategory(text, districtObj = { en: 'All Odisha' }) {
  const hay = String(text || '');
  if (/\b(?:apprentice(?:ship)?|naps|nats|trade\s+apprentice|graduate\s+apprentice|technician\s+apprentice)\b/i.test(hay)) {
    return { job_category: 'apprenticeships', sector_slug: 'government', region_scope: districtObj.en !== 'All Odisha' ? 'odisha' : 'central' };
  }
  if (/\b(?:private\s+limited|pvt\.?\s*ltd\.?|campus\s+drive|placement\s+drive|corporate\s+hiring|ctc\b|wfh\b|work\s+from\s+home)\b/i.test(hay)) {
    return { job_category: 'private', sector_slug: 'private', region_scope: 'odisha' };
  }
  if (/\b(?:teacher|teaching|guest\s+faculty|lecturer|assistant\s+professor|professor|principal|pgt|tgt|prt|oavs|jnv|kvs|nvs|itep|b\.?\s*ed)\b/i.test(hay)) {
    const isCentral = /\b(?:jnv|kvs|nvs|cbse|central\s+university|kendriya|navodaya|ugc|ncert)\b/i.test(hay);
    return { job_category: 'teaching', sector_slug: 'government', region_scope: isCentral ? 'central' : 'odisha' };
  }
  if (/\bwalk[\s-]?in\b/i.test(hay) && districtObj.en !== 'All Odisha') {
    return { job_category: 'district-walkin', sector_slug: 'government', region_scope: 'odisha' };
  }
  if (/\b(?:upsc|ssc|rrb|ibps|sbi|rbi|drdo|isro|aiims|epfo|esic|railways?|govt\.?\s+of\s+india|ministry\s+of|central\s+govt)\b/i.test(hay)) {
    return { job_category: 'central-govt', sector_slug: 'government', region_scope: 'central' };
  }
  return { job_category: 'odisha-govt', sector_slug: 'government', region_scope: 'odisha' };
}

export function detectCanonicalQualification(text) {
  const hay = String(text || '');
  if (/\b(?:b\.?\s*ed|otet|osstet|ctet|post\s*graduate|master'?s?\s+degree|m\.?\s*sc|m\.?\s*a\.?|m\.?\s*com|ugc\s+net|ph\.?\s*d|itep)\b/i.test(hay)) {
    return { level: 'B.Ed / PG', summary: 'Post Graduate / B.Ed (and OTET/OSSTET/CTET/NET as applicable)' };
  }
  if (/\b(?:graduate|graduation|bachelor'?s?\s+degree|b\.?\s*tech|b\.?\s*e\.?|b\.?\s*sc|b\.?\s*a\.?|b\.?\s*com|mbbs)\b/i.test(hay)) {
    return { level: 'Graduate', summary: 'Bachelor Degree / Graduation from a recognized University' };
  }
  if (/\b(?:iti|diploma|polytechnic|gnm|anm|d\.?\s*pharm)\b/i.test(hay)) {
    return { level: 'ITI/Diploma', summary: 'ITI / Diploma / Technical certification from recognized board' };
  }
  if (/\b(?:\+2|12th|intermediate|higher\s+secondary|chse|hsc\s+plus\s+two)\b/i.test(hay)) {
    return { level: '+2', summary: 'Higher Secondary (+2 / 12th) pass' };
  }
  if (/\b(?:10th|matric(?:ulation)?|hsc|high\s+school\s+certificate)\b/i.test(hay)) {
    return { level: '10th', summary: '10th / Matriculation (HSC) pass' };
  }
  return { level: 'Graduate', summary: 'Refer to official notification PDF for post-wise educational eligibility.' };
}

export function detectOdishaDistrict(text) {
  const hay = String(text || '').toLowerCase();
  for (const d of ODISHA_30_DISTRICTS) {
    for (const a of d.aliases) {
      const re = new RegExp(`\\b${a}\\b`, 'i');
      if (re.test(hay)) return d;
    }
  }
  return { en: 'All Odisha', or: 'ସମଗ୍ର ଓଡ଼ିଶା', aliases: [] };
}

function detectOrganisation(text, districtObj) {
  const hay = String(text || '');
  const patterns = [
    { re: /\b(?:jawahar\s+navodaya\s+vidyalaya|pm\s*shri\s+school\s+jnv|\bjnv\b)/i, en: `PM SHRI School JNV, ${districtObj.en !== 'All Odisha' ? districtObj.en : 'Odisha'}`, or: `ପିଏମ୍ ଶ୍ରୀ ଜବାହର ନବୋଦୟ ବିଦ୍ୟାଳୟ (JNV), ${districtObj.or}` },
    { re: /\b(?:opsc|odisha\s+public\s+service\s+commission)\b/i, en: 'Odisha Public Service Commission (OPSC)', or: 'ଓଡ଼ିଶା ଲୋକସେବା ଆୟୋଗ (OPSC)' },
    { re: /\b(?:ossc|odisha\s+staff\s+selection\s+commission)\b/i, en: 'Odisha Staff Selection Commission (OSSC)', or: 'ଓଡ଼ିଶା କର୍ମଚାରୀ ଚୟନ ଆୟୋଗ (OSSC)' },
    { re: /\b(?:osssc|odisha\s+sub-?ordinate\s+staff\s+selection\s+commission)\b/i, en: 'Odisha Sub-Ordinate Staff Selection Commission (OSSSC)', or: 'ଓଡ଼ିଶା ଅଧସ୍ତନ କର୍ମଚାରୀ ଚୟନ ଆୟୋଗ (OSSSC)' },
    { re: /\b(?:oavs|odisha\s+adarsha\s+vidyalaya)\b/i, en: 'Odisha Adarsha Vidyalaya Sangathan (OAVS)', or: 'ଓଡ଼ିଶା ଆଦର୍ଶ ବିଦ୍ୟାଳୟ ସଙ୍ଗଠନ (OAVS)' },
    { re: /\b(?:oprb|odisha\s+police\s+recruitment\s+board)\b/i, en: 'Odisha Police Recruitment Board (OPRB)', or: 'ଓଡ଼ିଶା ପୋଲିସ ନିଯୁକ୍ତି ବୋର୍ଡ (OPRB)' },
    { re: /\b(?:collectorate|office\s+of\s+the\s+collector|district\s+magistrate|zila\s+parishad)\b/i, en: `District Collectorate, ${districtObj.en !== 'All Odisha' ? districtObj.en : 'Odisha'}`, or: `ଜିଲ୍ଲାପାଳଙ୍କ କାର୍ଯ୍ୟାଳୟ, ${districtObj.or}` },
    { re: /\b(?:cdm\s*&?\s*pho|chief\s+district\s+medical|nhm\s+odisha)\b/i, en: `CDM & PHO / NHM, ${districtObj.en !== 'All Odisha' ? districtObj.en : 'Odisha'}`, or: `ଜିଲ୍ଲା ମୁଖ୍ୟ ଚିକିତ୍ସାଳୟ / NHM, ${districtObj.or}` },
    { re: /\b(?:college|university|vidyalaya|mahavidyalaya)\b/i, en: districtObj.en !== 'All Odisha' ? `Govt. Institution / College, ${districtObj.en}` : 'Odisha State University / Govt. College', or: `ସରକାରୀ ଶିକ୍ଷାନୁଷ୍ଠାନ, ${districtObj.or}` }
  ];
  for (const p of patterns) {
    if (p.re.test(hay)) return { en: p.en, or: p.or };
  }
  const officeMatch = hay.match(/(?:Office\s+of\s+the\s+[A-Za-z0-9,&.\-\s]{4,70})/i);
  if (officeMatch) {
    const clean = officeMatch[0].replace(/\s+/g, ' ').trim();
    return { en: clean, or: `${clean} (${districtObj.or})` };
  }
  return {
    en: districtObj.en !== 'All Odisha' ? `Government of Odisha (${districtObj.en})` : 'Government of Odisha',
    or: `ଓଡ଼ିଶା ସରକାର (${districtObj.or})`
  };
}

function extractPostTitles(text) {
  const hits = [];
  const patterns = [
    /\b(?:PGT|TGT|PRT|PET)\s*(?:\([A-Za-z &/.-]{2,30}\)|[-–]\s*[A-Za-z &/.-]{2,30})?/gi,
    /\b(?:Contractual\s+Teacher|Guest\s+Faculty|Assistant\s+Professor|Junior\s+Assistant|Junior\s+Clerk|Revenue\s+Inspector|Amin|PEO|ARI|Staff\s+Nurse|ANM|Pharmacist|Lab\s+Technician|Data\s+Entry\s+Operator|DEO|Sub-?Inspector|Constable|Forest\s+Guard|Art\s+Teacher|Music\s+Teacher|Librarian)\b/gi
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text)) !== null && hits.length < 12) {
      const val = m[0].replace(/\s+/g, ' ').trim();
      if (val && !hits.some((h) => h.toLowerCase() === val.toLowerCase())) {
        hits.push(val);
      }
    }
  }
  return hits;
}

export async function extractPdfTextFromBytes(uint8) {
  if (!uint8 || !uint8.length) return '';
  const cap = Math.min(uint8.length, 900000);
  let latin = '';
  for (let i = 0; i < cap; i += 1) {
    const c = uint8[i];
    latin += (c >= 32 && c <= 126) || c === 10 || c === 13 || c === 9 ? String.fromCharCode(c) : ' ';
  }

  const chunks = [];
  const parenRe = /\(([^()\\]{2,220})\)/g;
  let pm;
  while ((pm = parenRe.exec(latin)) !== null && chunks.length < 3000) {
    chunks.push(pm[1]);
  }

  // Attempt lightweight FlateDecode stream decompression when DecompressionStream is available
  if (typeof DecompressionStream !== 'undefined') {
    const streamMarker = 'stream';
    const endMarker = 'endstream';
    let pos = 0;
    let streamCount = 0;
    while (streamCount < 16) {
      const sIdx = latin.indexOf(streamMarker, pos);
      if (sIdx === -1) break;
      let dataStart = sIdx + streamMarker.length;
      if (uint8[dataStart] === 13 && uint8[dataStart + 1] === 10) dataStart += 2;
      else if (uint8[dataStart] === 10 || uint8[dataStart] === 13) dataStart += 1;
      const eIdx = latin.indexOf(endMarker, dataStart);
      if (eIdx === -1) break;
      pos = eIdx + endMarker.length;
      streamCount += 1;

      const sliceLen = eIdx - dataStart;
      if (sliceLen < 12 || sliceLen > 180000) continue;
      // Check zlib header (0x78 ...)
      if (uint8[dataStart] === 0x78) {
        try {
          const ds = new DecompressionStream('deflate');
          const writer = ds.writable.getWriter();
          writer.write(uint8.slice(dataStart, eIdx));
          writer.close();
          const inflated = await new Response(ds.readable).text();
          let tm;
          const innerParen = /\(([^()\\]{2,220})\)/g;
          while ((tm = innerParen.exec(inflated)) !== null && chunks.length < 4000) {
            chunks.push(tm[1]);
          }
        } catch {
          // Non-fatal: skip compressed image/font stream
        }
      }
    }
  }

  const combined = (chunks.length ? chunks.join(' ') + '\n' : '') + latin.replace(/\s+/g, ' ');
  return combined.trim().slice(0, 60000);
}

export function parseNoticeToBilingualJobDraft({ rawText = '', pdfUrl = '', filename = '', bytes = null } = {}) {
  const baseFromBytes = bytes && bytes.length ? extractJobMetadataFromPdfBytes(bytes) : {};
  const text = String(rawText || '').replace(/\s+/g, ' ').trim();
  const safePdfUrl = safeUrl(pdfUrl);

  const districtObj = detectOdishaDistrict(text + ' ' + filename);
  const orgObj = detectOrganisation(text + ' ' + filename, districtObj);
  const postTitles = extractPostTitles(text);

  // Ref / Advt Number
  const refMatch = text.match(/(?:L\.?\s*No\.?|Letter\s+No\.?|Ref\.?\s*No\.?|Advt\.?\s*No\.?|Advertisement\s+No\.?|Notification\s+No\.?|Notice\s+No\.?)\s*[:\-]?\s*([A-Za-z0-9\/\-_.]{3,48}(?:\s+of\s+\d{4}(?:-\d{2,4})?)?)/i);
  const advtNumber = str((refMatch && refMatch[1]) || baseFromBytes.advt_number || '', 80);

  // Vacancy count
  const vacMatch = text.match(/(?:total\s+(?:no\.?\s*of\s*)?(?:vacancies|posts)|vacancies\s*[:\-]|posts\s*[:\-])\s*[:\-]?\s*(\d{1,6})/i)
    || text.match(/\b(\d{1,5})\s+(?:vacancies|regular\s+posts|contractual\s+posts|posts)\b/i);
  const totalVacancies = vacMatch
    ? Number(vacMatch[1])
    : (baseFromBytes.total_vacancies ? Number(baseFromBytes.total_vacancies) : (postTitles.length || 0));

  // Dates
  const dateToken = '(\\d{1,2}[-\\/.]\\d{1,2}[-\\/.]\\d{4}|\\d{4}[-\\/.]\\d{1,2}[-\\/.]\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)?\\s+[A-Za-z]{3,9},?\\s+\\d{4})';
  const startRe = new RegExp(`(?:opening\\s+date|start\\s+date|commencement|apply\\s+from|dated)[^0-9A-Za-z]{0,25}${dateToken}`, 'i');
  const lastRe = new RegExp(`(?:last\\s+date|closing\\s+date|apply\\s+upto|submission\\s+ends|walk[\\s-]?in[\\s-]?interview\\s+(?:on|date))[^0-9A-Za-z]{0,35}${dateToken}`, 'i');
  const examRe = new RegExp(`(?:exam(?:ination)?\\s+date|written\\s+test|interview\\s+date|walk[\\s-]?in\\s+on)[^0-9A-Za-z]{0,35}${dateToken}`, 'i');

  const startDate = normalizeDateString((text.match(startRe) || [])[1]) || baseFromBytes.application_start_date || '';
  const lastDate = normalizeDateString((text.match(lastRe) || [])[1]) || baseFromBytes.last_date || '';
  const examDate = normalizeDateString((text.match(examRe) || [])[1]) || baseFromBytes.exam_date || '';

  // Age Limit
  let minAge = baseFromBytes.min_age || null;
  let maxAge = baseFromBytes.max_age || null;
  const ageRange = text.match(/(?:age\s+limit|between\s+the\s+age\s+of|age)[^0-9]{0,25}(\d{2})\s*(?:years?|yrs?)?\s*(?:to|and|-|–)\s*(\d{2})/i);
  const maxAgeOnly = text.match(/(?:upper\s+age\s+limit|maximum\s+age|not\s+exceeding|below)\s*(?:is|of|:)?\s*(\d{2})\s*(?:years?|yrs?)/i);
  if (ageRange) {
    minAge = Number(ageRange[1]);
    maxAge = Number(ageRange[2]);
  } else if (maxAgeOnly) {
    maxAge = Number(maxAgeOnly[1]);
  }
  const ageLimitSummary = (minAge && maxAge)
    ? `${minAge}–${maxAge} years (Relaxation as per Govt. rules)`
    : (maxAge ? `Up to ${maxAge} years (as per notification)` : '21–38 years / As per Odisha Govt. rules');

  // Fee
  let feeSummary = '₹0 (No Examination Fee — Odisha Govt. / Walk-In)';
  const feeMatch = text.match(/(?:application\s+fee|examination\s+fee|fee)[^₹Rs0-9]{0,25}(?:₹|Rs\.?\s*)(\d{2,5})/i);
  if (feeMatch) {
    feeSummary = `₹${feeMatch[1]} (Check SC/ST/PwD/Women exemption in official PDF)`;
  } else if (/\b(?:no\s+fee|nil\s+fee|free\s+of\s+cost|exempted\s+from\s+fee)\b/i.test(text)) {
    feeSummary = '₹0 (Nil / Exempted)';
  }

  // Pay / Salary
  const payMatch = text.match(/(?:₹|Rs\.?\s*)(\d{2,3},?\d{3}(?:\s*[-–to]+\s*(?:₹|Rs\.?\s*)?\d{2,3},?\d{3})?)(?:\s*(?:per\s+month|\/month|p\.?m\.?|consolidated))?/i);
  const salaryPayScale = payMatch ? `₹${payMatch[1].replace(/Rs\.?\s*/gi, '')} / month` : 'As per Odisha Govt. / Official Notification Norms';

  // Qualification & Job Category (v466 canonical auto-detection)
  const catDetected = detectJobCategory(text + ' ' + filename, districtObj);
  const qualDetected = detectCanonicalQualification(text);
  let qualLevel = baseFromBytes.qualification_level || qualDetected.level;
  let qualSummary = baseFromBytes.qualification_summary || qualDetected.summary;

  // Official URLs
  const urlRe = /https?:\/\/[a-z0-9.-]+\.(?:gov\.in|nic\.in|odisha\.gov\.in|edu\.in|ac\.in)(?:\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)?/gi;
  const foundUrls = [];
  let um;
  while ((um = urlRe.exec(text)) !== null && foundUrls.length < 5) {
    const clean = um[0].replace(/[.,;)\]]+$/, '').replace(/^http:\/\//i, 'https://');
    if (!foundUrls.includes(clean)) foundUrls.push(clean);
  }
  const officialWebsiteUrl = foundUrls[0] || baseFromBytes.official_website_url || (safePdfUrl.startsWith('http') ? safePdfUrl : '');

  const isWalkIn = /\bwalk[\s-]?in\b/i.test(text);
  const selectionMode = isWalkIn ? 'Walk-In Interview / Document Verification' : 'Written Exam / CBT / Merit List';

  // Bilingual Title & Summary
  const postLabelEn = postTitles.length ? postTitles.slice(0, 3).join(', ') : 'Recruitment';
  const yearMatch = text.match(/\b(202[5-9](?:[-–]2[6-9])?)\b/);
  const yearStr = yearMatch ? yearMatch[1] : '2026-27';
  const vacSuffixEn = totalVacancies > 0 ? ` (${String(totalVacancies).padStart(2, '0')} Posts)` : '';
  const vacSuffixOr = totalVacancies > 0 ? ` (${totalVacancies}ଟି ପଦବୀ)` : '';

  const titleEn = `${orgObj.en} — ${postLabelEn} Recruitment ${yearStr}${vacSuffixEn}`.slice(0, 180);
  const titleOr = `${orgObj.or} — ${postLabelEn} ନିଯୁକ୍ତି ${yearStr}${vacSuffixOr}`.slice(0, 200);
  const rawSlug = slugify(`${orgObj.en}-${postLabelEn}-${yearStr}`);
  const slug = RESERVED_JOB_CATEGORY_SLUGS.includes(rawSlug) ? `${rawSlug}-notice` : rawSlug;

  const summaryEn = `${orgObj.en} has invited applications for ${totalVacancies > 0 ? `${totalVacancies} ` : ''}${postLabelEn} posts in ${districtObj.en}, Odisha.${advtNumber ? ` Ref: ${advtNumber}.` : ''}${lastDate ? ` Last/Interview Date: ${lastDate}.` : ''} Qualification: ${qualSummary}.`;
  const summaryOr = `${orgObj.or} ପକ୍ଷରୁ ${districtObj.or} ଜିଲ୍ଲାରେ ${totalVacancies > 0 ? `${totalVacancies}ଟି ` : ''}${postLabelEn} ପଦବୀ ପାଇଁ ବିଜ୍ଞପ୍ତି ପ୍ରକାଶ ପାଇଛି।${lastDate ? ` ଶେଷ/ସାକ୍ଷାତକାର ତାରିଖ: ${lastDate}।` : ''} ଯୋଗ୍ୟତା: ${qualLevel}।`;

  const bodyLinesEn = [
    `## Overview`,
    summaryEn,
    ``,
    `## Key Recruitment Details`,
    `- **Recruiting Organization:** ${orgObj.en}`,
    `- **District / Location:** ${districtObj.en}, Odisha`,
    advtNumber ? `- **Notification / Ref No.:** ${advtNumber}` : '',
    totalVacancies > 0 ? `- **Total Vacancies:** ${totalVacancies} Posts` : '',
    postTitles.length ? `- **Posts Mentioned:** ${postTitles.join(', ')}` : '',
    `- **Qualification:** ${qualSummary}`,
    `- **Age Limit:** ${ageLimitSummary}`,
    `- **Application Fee:** ${feeSummary}`,
    `- **Pay / Remuneration:** ${salaryPayScale}`,
    `- **Selection Mode:** ${selectionMode}`,
    startDate ? `- **Start / Notice Date:** ${startDate}` : '',
    lastDate ? `- **Last Date / Walk-In Date:** ${lastDate}` : '',
    examDate ? `- **Exam / Interview Date:** ${examDate}` : '',
    safePdfUrl ? `- **Official PDF:** ${safePdfUrl}` : ''
  ].filter(Boolean).join('\n');

  const bodyLinesOr = [
    `## ସାରାଂଶ`,
    summaryOr,
    ``,
    `## ମୁଖ୍ୟ ନିଯୁକ୍ତି ବିବରଣୀ`,
    `- **ନିଯୁକ୍ତି ସଂସ୍ଥା:** ${orgObj.or}`,
    `- **ଜିଲ୍ଲା / ସ୍ଥାନ:** ${districtObj.or}, ଓଡ଼ିଶା`,
    advtNumber ? `- **ବିଜ୍ଞପ୍ତି ନମ୍ବର:** ${advtNumber}` : '',
    totalVacancies > 0 ? `- **ମୋଟ ପଦବୀ:** ${totalVacancies}` : '',
    `- **ଶିକ୍ଷାଗତ ଯୋଗ୍ୟତା:** ${qualLevel}`,
    `- **ବୟସ ସୀମା:** ${ageLimitSummary}`,
    `- **ଆବେଦନ ଫି:** ${feeSummary}`,
    lastDate ? `- **ଶେଷ / ସାକ୍ଷାତକାର ତାରିଖ:** ${lastDate}` : ''
  ].filter(Boolean).join('\n');

  return {
    slug: sanitizeJobSlug(slug, 'odisha-job-notice'),
    job_category: catDetected.job_category,
    sector_slug: catDetected.sector_slug,
    region_scope: catDetected.region_scope,
    title_en: titleEn,
    title_or: titleOr,
    advt_number: advtNumber,
    organisation_en: orgObj.en,
    organisation_or: orgObj.or,
    location_district: districtObj.en,
    post_titles: postTitles,
    total_vacancies: totalVacancies,
    qualification_level: qualLevel,
    qualification_summary: qualSummary,
    min_age: minAge,
    max_age: maxAge,
    age_limit_summary: ageLimitSummary,
    fee_summary: feeSummary,
    salary_pay_scale: salaryPayScale,
    selection_mode: selectionMode,
    application_start_date: startDate,
    last_date: lastDate,
    exam_date: examDate,
    notification_pdf_url: safePdfUrl,
    official_website_url: officialWebsiteUrl,
    lifecycle_stage: 'notification',
    summary_en: summaryEn,
    summary_or: summaryOr,
    article_body_en: bodyLinesEn,
    article_body_or: bodyLinesOr
  };
}

export async function handleAdminPdfToPostApi(request, env, actor, subAction = '', ctx = null) {
  if (request.method !== 'POST') {
    return jsonRes({ ok: false, error: 'Method not allowed. Use POST.' }, 405);
  }

  // Action 2: 1-Click Publish reviewed draft directly to D1 `job_articles` + purge edge caches
  if (subAction === 'publish') {
    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonRes({ ok: false, error: 'Invalid JSON payload.' }, 400);
    }

    const titleEn = str(body.title_en, 240);
    if (!titleEn) {
      return jsonRes({ ok: false, error: 'English job title (title_en) is required.' }, 400);
    }
    const slug = sanitizeJobSlug(body.slug || titleEn, 'job-' + Date.now().toString(36));
    const titleOr = str(body.title_or, 260);
    const summaryEn = str(body.summary_en, 800);
    const summaryOr = str(body.summary_or, 800);
    const bodyEn = str(body.article_body_en, 40000);
    const bodyOr = str(body.article_body_or, 40000);
    const orgEn = str(body.organisation_en || 'Government of Odisha', 180);
    const advtNumber = str(body.advt_number, 100);
    const district = str(body.location_district || 'All Odisha', 80);
    const totalVacancies = Math.max(0, Number(body.total_vacancies || 0) || 0);
    const qualLevel = str(body.qualification_level, 120);
    const qualSummary = str(body.qualification_summary, 300);
    const salaryPayScale = str(body.salary_pay_scale, 200);
    const selectionMode = str(body.selection_mode, 160);
    const startDate = normalizeDateString(body.application_start_date) || str(body.application_start_date, 40);
    const lastDate = normalizeDateString(body.last_date) || str(body.last_date, 40);
    const examDate = normalizeDateString(body.exam_date) || str(body.exam_date, 40);
    const pdfUrl = safeUrl(body.notification_pdf_url);
    const webUrl = safeUrl(body.official_website_url || body.official_apply_url || pdfUrl);
    const isPublished = body.is_published === false || body.is_published === 0 ? 0 : 1;
    const minAge = body.min_age != null && body.min_age !== '' ? Number(body.min_age) : null;
    const maxAge = body.max_age != null && body.max_age !== '' ? Number(body.max_age) : null;

    if (!env || !env.DB) {
      return jsonRes({ ok: false, error: 'Database binding unavailable.' }, 500);
    }

    const existing = await env.DB.prepare('SELECT id FROM job_articles WHERE slug = ? LIMIT 1').bind(slug).first();
    let recordId = existing ? existing.id : `job_pdf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    if (existing) {
      await env.DB.prepare(
        `UPDATE job_articles SET
          title_en = ?, title_or = ?, summary_en = ?, summary_or = ?,
          article_body_en = ?, article_body_or = ?,
          organisation_en = ?, advt_number = ?, location_district = ?,
          total_vacancies = ?, qualification_level = ?, qualification_summary = ?,
          min_age = ?, max_age = ?, salary_pay_scale = ?, selection_mode = ?,
          application_start_date = ?, last_date = ?, exam_date = ?,
          notification_pdf_url = ?, official_website_url = ?, official_apply_url = ?,
          lifecycle_stage = 'notification', is_published = ?,
          published_at = COALESCE(published_at, datetime('now')),
          updated_at = datetime('now')
         WHERE id = ?`
      ).bind(
        titleEn, titleOr, summaryEn, summaryOr,
        bodyEn, bodyOr,
        orgEn, advtNumber, district,
        totalVacancies, qualLevel, qualSummary,
        minAge, maxAge, salaryPayScale, selectionMode,
        startDate, lastDate, examDate,
        pdfUrl, webUrl, webUrl,
        isPublished, recordId
      ).run();
    } else {
      await env.DB.prepare(
        `INSERT INTO job_articles (
          id, slug, title_en, title_or, summary_en, summary_or,
          article_body_en, article_body_or,
          organisation_en, advt_number, location_district,
          total_vacancies, qualification_level, qualification_summary,
          min_age, max_age, salary_pay_scale, selection_mode,
          application_start_date, last_date, exam_date,
          notification_pdf_url, official_website_url, official_apply_url,
          lifecycle_stage, is_published, published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'notification', ?, datetime('now'), datetime('now'), datetime('now'))`
      ).bind(
        recordId, slug, titleEn, titleOr, summaryEn, summaryOr,
        bodyEn, bodyOr,
        orgEn, advtNumber, district,
        totalVacancies, qualLevel, qualSummary,
        minAge, maxAge, salaryPayScale, selectionMode,
        startDate, lastDate, examDate,
        pdfUrl, webUrl, webUrl,
        isPublished
      ).run();
    }

    await invalidateAllPublicCaches(request);
    await syncAndPurgeJobPublish(request, env, slug, ctx);
    return jsonRes({
      ok: true,
      id: recordId,
      slug,
      updated: Boolean(existing),
      is_published: Boolean(isPublished),
      live_url: `/jobs/${slug}`,
      actor: (actor && actor.email) || 'admin'
    }, existing ? 200 : 201, { 'X-CSO-Cache-Purged': '1' });
  }

  // Action 1: Extract & parse PDF (local file upload, public PDF URL, or pasted notice text)
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  let pdfBytes = null;
  let pdfUrl = '';
  let rawText = '';
  let filename = '';
  let source = 'text';

  if (ct.startsWith('multipart/form-data')) {
    let form;
    try {
      form = await request.formData();
    } catch {
      return jsonRes({ ok: false, error: 'Invalid multipart form data.' }, 400);
    }
    const file = form.get('file');
    pdfUrl = safeUrl(form.get('pdf_url'));
    rawText = str(form.get('raw_text'), 50000);
    if (file && typeof file !== 'string' && file.size > 0) {
      if (file.size > 25 * 1024 * 1024) {
        return jsonRes({ ok: false, error: 'PDF file exceeds 25 MB limit.' }, 413);
      }
      filename = str(file.name || 'notice.pdf', 160);
      const buf = await file.arrayBuffer();
      pdfBytes = new Uint8Array(buf);
      source = 'upload';
      // Optional R2 upload so the PDF gets an instant hosted URL
      if (env && env.MEDIA && !pdfUrl) {
        try {
          const safeBase = slugify(filename.replace(/\.pdf$/i, ''), 'notice').slice(0, 48);
          const key = `jobs-publishing/${Date.now()}-${safeBase}.pdf`;
          await env.MEDIA.put(key, buf, { httpMetadata: { contentType: 'application/pdf' } });
          pdfUrl = `/api/media/${key}`;
        } catch {
          // Non-fatal if R2 unavailable in dev
        }
      }
    }
  } else {
    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonRes({ ok: false, error: 'Invalid JSON request body.' }, 400);
    }
    pdfUrl = safeUrl(body.pdf_url);
    rawText = str(body.raw_text, 50000);
    filename = str(body.filename, 160);
    if (pdfUrl && /^https:\/\//i.test(pdfUrl) && !rawText) {
      source = 'url';
      try {
        const res = await fetch(pdfUrl, { redirect: 'follow' });
        if (res.ok) {
          const buf = await res.arrayBuffer();
          if (buf.byteLength > 0 && buf.byteLength <= 12 * 1024 * 1024) {
            pdfBytes = new Uint8Array(buf);
          }
        }
      } catch {
        // Graceful fallback to URL/filename heuristics
      }
    }
  }

  let extractedPdfText = '';
  if (pdfBytes && pdfBytes.length) {
    extractedPdfText = await extractPdfTextFromBytes(pdfBytes);
  }
  const mergedText = [rawText, extractedPdfText].filter(Boolean).join('\n').trim();
  if (!mergedText && !pdfUrl) {
    return jsonRes({ ok: false, error: 'Provide a local PDF file, a public .pdf URL, or pasted notice text.' }, 400);
  }

  const draft = parseNoticeToBilingualJobDraft({
    rawText: mergedText,
    pdfUrl,
    filename,
    bytes: pdfBytes
  });

  return jsonRes({
    ok: true,
    source,
    extracted_chars: mergedText.length,
    draft
  }, 200);
}

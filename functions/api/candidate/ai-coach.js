/**
 * Candidate Grounded AI Coach — Tap-to-Decode & Adaptive 5-MCQ Weak-Subject Drill (v562)
 * Route: POST /api/candidate/ai-coach (guarded by requireCandidateSession -> HTTP 401 JSON unauthenticated)
 * Actions:
 *   - decode_notice : Grounded structured decode of a Job / Exam / Scheme / Study item (D1-cached in candidate_ai_notice_cache)
 *   - micro_quiz    : Adaptive 5-MCQ drill tuned to weakest subject + calibration_level (foundation | practice | revision)
 *   - submit_quiz   : Persist attempt to candidate_quiz_attempts + update calibration_level & readinessScore
 *
 * Strictly uses ONLY permanent $0 free-tier AI stack via callFreeAiJsonWaterfall (zero Cerebras / HF).
 * Automatically enforces DPDP Rules 2025 Minor Safe-Mode (age_years < 18 -> deterministic, zero AI profiling).
 * Stamps every response with IT Rules 2026 SGI Badge.
 */

import {
  ensureOnboardingArchitectSchema,
  requireCandidateSession,
  callFreeAiJsonWaterfall,
  computeOdishaAgeProfile,
  computeReadinessScore,
  getCandidateDocChecklist,
  normalizeAgeYears,
  safeParseJson,
  sha256Hex,
  SGI_BADGE
} from './onboarding-design.js';
import { ensureGuidanceHubV564Schema } from './requests.js';

const NO_STORE_JSON = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE_JSON });
}

async function safeFirst(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    return await stmt.first();
  } catch {
    return null;
  }
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const r = await stmt.all();
    return Array.isArray(r?.results) ? r.results : [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Curated Deterministic 5-MCQ Bank (Fallback & Minor-Safe / Offline-Ready)
// ---------------------------------------------------------------------------
const DETERMINISTIC_MCQ_BANKS = {
  odisha: [
    { q_en: 'Which river is the longest river flowing through Odisha?', q_alt: 'ଓଡ଼ିଶା ଦେଇ ପ୍ରବାହିତ ହେଉଥିବା ଦୀର୍ଘତମ ନଦୀ କିଏ?', opts: ['Mahanadi', 'Brahmani', 'Baitarani', 'Rushikulya'], ans: 0, exp: 'Mahanadi is ~494 km inside Odisha and feeds Hirakud Dam.' },
    { q_en: 'How many Community Development (CD) Blocks are there in Odisha?', q_alt: 'ଓଡ଼ିଶାରେ ମୋଟ କେତୋଟି CD ବ୍ଲକ୍ ଅଛି?', opts: ['284', '300', '314', '326'], ans: 2, exp: 'Odisha has 30 districts, 58 sub-divisions, and 314 CD blocks.' },
    { q_en: 'Utkal Divas (Odisha Province Formation Day) is observed on:', q_alt: 'ଉତ୍କଳ ଦିବସ ପ୍ରତିବର୍ଷ କେଉଁ ତାରିଖରେ ପାଳନ କରାଯାଏ?', opts: ['15 August', '1 April', '26 January', '23 March'], ans: 1, exp: 'Odisha was carved out as a separate province on 1 April 1936.' },
    { q_en: 'Similipal Biosphere Reserve is located in which district of Odisha?', q_alt: 'ଶିମିଳିପାଳ ଜୈବମଣ୍ଡଳ ସଂରକ୍ଷିତ ଅଞ୍ଚଳ କେଉଁ ଜିଲ୍ଲାରେ ଅବସ୍ଥିତ?', opts: ['Kendujhar', 'Balasore', 'Mayurbhanj', 'Sundargarh'], ans: 2, exp: 'Similipal National Park & Tiger Reserve lies in Mayurbhanj district.' },
    { q_en: 'Which Odisha port is a major deep-water port under the Ministry of Ports?', q_alt: 'ଓଡ଼ିଶାର କେଉଁ ବନ୍ଦର ଏକ ପ୍ରମୁଖ ବୃହତ୍ ବନ୍ଦର (Major Port)?', opts: ['Gopalpur', 'Dhamra', 'Paradip', 'Astaranga'], ans: 2, exp: 'Paradip Port in Jagatsinghpur is Odisha’s designated Major Port.' }
  ],
  odia: [
    { q_en: 'Identify the correct Sandhi of "ବିଦ୍ୟା + ଆଳୟ":', q_alt: '"ବିଦ୍ୟା + ଆଳୟ" ର ସଠିକ୍ ସନ୍ଧି କ’ଣ?', opts: ['ବିଦ୍ୟାଳୟ', 'ବିଦ୍ୟଳୟ', 'ବିଦ୍ୟାଆଳୟ', 'ବିଦ୍ୟୟ'], ans: 0, exp: 'ଆ + ଆ = ଆ (ସ୍ୱର ସନ୍ଧି) -> ବିଦ୍ୟାଳୟ।' },
    { q_en: 'Who is revered as "Utkala Gouraba" in Odisha?', q_alt: 'ଓଡ଼ିଶାରେ "ଉତ୍କଳ ଗୌରବ" ଭାବେ କିଏ ପରିଚିତ?', opts: ['Gopabandhu Das', 'Madhusudan Das', 'Fakir Mohan Senapati', 'Radhanath Ray'], ans: 1, exp: 'Madhusudan Das is honoured as Utkala Gouraba; Gopabandhu Das is Utkalamani.' },
    { q_en: 'Who authored the classic Odia novel "Chha Mana Atha Guntha"?', q_alt: 'ପ୍ରସିଦ୍ଧ ଓଡ଼ିଆ ଉପନ୍ୟାସ "ଛଅ ମାଣ ଆଠ ଗୁଣ୍ଠ" ର ଲେଖକ କିଏ?', opts: ['Gangadhar Meher', 'Fakir Mohan Senapati', 'Gopinath Mohanty', 'Surendra Mohanty'], ans: 1, exp: 'Fakir Mohan Senapati (Vyasakabi) authored Chha Mana Atha Guntha.' },
    { q_en: 'Choose the correct antonym (ବିପରୀତ ଶବ୍ଦ) of "ଅନୁକୂଳ":', q_alt: '"ଅନୁକୂଳ" ର ବିପରୀତ ଶବ୍ଦ କିଏ?', opts: ['ସୁକୂଳ', 'ପ୍ରତିକୂଳ', 'ବିପୁଳ', 'ନିର୍ମଳ'], ans: 1, exp: 'ଅନୁକୂଳ (favourable) ↔ ପ୍ରତିକୂଳ (unfavourable).' },
    { q_en: '"ଦଶାନନ" belongs to which Samasa (ସମାସ)?', q_alt: '"ଦଶାନନ" କେଉଁ ସମାସ ଅନ୍ତର୍ଭୁକ୍ତ?', opts: ['ଦ୍ୱନ୍ଦ୍ୱ', 'ବହୁବ୍ରୀହି', 'ଅବ୍ୟୟୀଭାବ', 'ତତ୍ପୁରୁଷ'], ans: 1, exp: 'ଦଶ ଆନନ ଯାହାର (ରାବଣ) — ବହୁବ୍ରୀହି ସମାସ।' }
  ],
  quant: [
    { q_en: 'A train travels 180 km in 3 hours. What is its speed in m/s?', q_alt: 'ଏକ ଟ୍ରେନ୍ ୩ ଘଣ୍ଟାରେ ୧୮୦ କିମି ଗଲେ ବେଗ m/s ରେ କେତେ?', opts: ['15 m/s', '16.67 m/s', '18 m/s', '20 m/s'], ans: 1, exp: 'Speed = 60 km/h × (5/18) = 16.67 m/s.' },
    { q_en: 'If 25% of a number is 45, what is 60% of the same number?', q_alt: 'ଯଦି ଏକ ସଂଖ୍ୟାର ୨୫% = ୪୫, ତେବେ ସେହି ସଂଖ୍ୟାର ୬୦% କେତେ?', opts: ['90', '108', '112', '120'], ans: 1, exp: 'Number = 45 × 4 = 180; 60% of 180 = 108.' },
    { q_en: 'Simple Interest on ₹5,000 at 8% p.a. for 3 years is:', q_alt: '₹୫,୦୦୦ ଉପରେ ୮% ହାରରେ ୩ ବର୍ଷର ସରଳ ସୁଧ କେତେ?', opts: ['₹1,000', '₹1,150', '₹1,200', '₹1,400'], ans: 2, exp: 'SI = (5000 × 8 × 3) / 100 = ₹1,200.' },
    { q_en: 'A can finish a task in 12 days and B in 6 days. Together they finish in:', q_alt: 'A ଗୋଟିଏ କାମ ୧୨ ଦିନରେ ଓ B ୬ ଦିନରେ କରେ। ଉଭୟ ମିଶି କେତେ ଦିନରେ କରିବେ?', opts: ['3 days', '4 days', '5 days', '4.5 days'], ans: 1, exp: 'Combined rate = 1/12 + 1/6 = 3/12 = 1/4 -> 4 days.' },
    { q_en: 'Average of first five odd natural numbers (1, 3, 5, 7, 9) is:', q_alt: 'ପ୍ରଥମ ୫ଟି ଅଯୁଗ୍ମ ପ୍ରାକୃତିକ ସଂଖ୍ୟାର ହାରାହାରି କେତେ?', opts: ['4', '5', '6', '7'], ans: 1, exp: 'Average of first n odd natural numbers is always n = 5.' }
  ],
  computer: [
    { q_en: 'Which shortcut key permanently deletes a selected file in Windows (bypassing Recycle Bin)?', q_alt: 'Windows ରେ Recycle Bin ଛାଡ଼ି ଫାଇଲ୍ ସ୍ଥାୟୀ ଡିଲିଟ୍ ପାଇଁ କେଉଁ ସର୍ଟକଟ୍ ବ୍ୟବହାର ହୁଏ?', opts: ['Ctrl + D', 'Shift + Delete', 'Alt + Delete', 'Ctrl + Backspace'], ans: 1, exp: 'Shift + Delete permanently deletes files without moving to Recycle Bin.' },
    { q_en: 'In relational databases (DBMS), SQL stands for:', q_alt: 'DBMS ରେ SQL ର ପୂର୍ଣ୍ଣ ରୂପ କ’ଣ?', opts: ['Structured Query Language', 'Simple Queue Logic', 'System Query Link', 'Sequential Query Layer'], ans: 0, exp: 'SQL stands for Structured Query Language.' },
    { q_en: 'Which OSI layer is responsible for logical IP addressing and routing?', q_alt: 'IP ଆଡ୍ରେସିଂ ଓ ରାଉଟିଂ କେଉଁ OSI ସ୍ତରର କାମ?', opts: ['Data Link Layer', 'Network Layer', 'Transport Layer', 'Session Layer'], ans: 1, exp: 'Layer 3 (Network Layer) handles IP addressing and packet routing.' },
    { q_en: 'What does HTTPS add over standard HTTP?', q_alt: 'HTTP ତୁଳନାରେ HTTPS କ’ଣ ଅତିରିକ୍ତ ସୁରକ୍ଷା ଦିଏ?', opts: ['Compression only', 'TLS/SSL encryption & server authentication', 'Faster DNS lookup', 'Offline caching'], ans: 1, exp: 'HTTPS secures HTTP over TLS/SSL for encryption and integrity.' },
    { q_en: 'In spreadsheets (Excel/Calc), every formula must begin with which symbol?', q_alt: 'Excel ରେ ପ୍ରତ୍ୟେକ ଫର୍ମୁଲା କେଉଁ ଚିହ୍ନରୁ ଆରମ୍ଭ ହୁଏ?', opts: ['#', '@', '=', '$'], ans: 2, exp: 'All spreadsheet formulas start with the equals sign (=).' }
  ],
  pedagogy: [
    { q_en: 'Under NEP 2020, what is the new curricular and pedagogical structure for school education?', q_alt: 'NEP 2020 ଅନୁଯାୟୀ ବିଦ୍ୟାଳୟ ଶିକ୍ଷାର ନୂତନ ଗଠନ କ’ଣ?', opts: ['10+2', '5+3+3+4', '6+3+3+2', '4+4+4+3'], ans: 1, exp: 'NEP 2020 introduces the 5+3+3+4 structure (Foundational, Preparatory, Middle, Secondary).' },
    { q_en: 'Who proposed the Zone of Proximal Development (ZPD) in educational psychology?', q_alt: 'ଶିକ୍ଷା ମନୋବିଜ୍ଞାନରେ Zone of Proximal Development (ZPD) କିଏ ପ୍ରସ୍ତାବ କରିଥିଲେ?', opts: ['Jean Piaget', 'Lev Vygotsky', 'B.F. Skinner', 'Lawrence Kohlberg'], ans: 1, exp: 'Lev Vygotsky formulated ZPD and sociocultural scaffolding theory.' },
    { q_en: 'Formative assessment is primarily conducted to:', q_alt: 'Formative Assessment ର ମୁଖ୍ୟ ଉଦ୍ଦେଶ୍ୟ କ’ଣ?', opts: ['Rank students annually', 'Monitor learning continuously and give feedback', 'Issue final certificates', 'Replace classroom teaching'], ans: 1, exp: 'Formative assessment provides ongoing diagnostic feedback during learning.' },
    { q_en: 'RTE Act 2009 guarantees free and compulsory education for children aged:', q_alt: 'RTE ଆଇନ ୨୦୦୯ କେଉଁ ବୟସର ପିଲାଙ୍କୁ ମାଗଣା ଓ ବାଧ୍ୟତାମୂଳକ ଶିକ୍ଷା ଦିଏ?', opts: ['3–12 years', '5–15 years', '6–14 years', '6–18 years'], ans: 2, exp: 'Article 21A / RTE Act 2009 covers children aged 6 to 14 years.' },
    { q_en: 'Which stage in Piaget’s cognitive theory is marked by conservation and logical operations on concrete objects?', q_alt: 'Piaget ଙ୍କ କେଉଁ ସ୍ତରରେ ପିଲାମାନେ conservation ଓ ତର୍କସଙ୍ଗତ ଚିନ୍ତନ ଶିଖନ୍ତି?', opts: ['Sensorimotor', 'Pre-operational', 'Concrete Operational', 'Formal Operational'], ans: 2, exp: 'Concrete Operational stage (7–11 years) develops conservation and reversibility.' }
  ],
  general: [
    { q_en: 'Which Article of the Indian Constitution deals with the Right to Equality before Law?', q_alt: 'ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ଆଇନ ଆଗରେ ସମାନତା ଅଧିକାର ଦିଏ?', opts: ['Article 14', 'Article 19', 'Article 21', 'Article 32'], ans: 0, exp: 'Article 14 guarantees equality before law and equal protection of laws.' },
    { q_en: 'Which gas is primarily responsible for the greenhouse effect on Earth?', q_alt: 'ପୃଥିବୀରେ ଗ୍ରୀନହାଉସ୍ ପ୍ରଭାବ ପାଇଁ ମୁଖ୍ୟତଃ କେଉଁ ଗ୍ୟାସ୍ ଦାୟୀ?', opts: ['Nitrogen', 'Carbon Dioxide', 'Argon', 'Neon'], ans: 1, exp: 'Carbon dioxide (CO2) is the primary anthropogenic greenhouse gas.' },
    { q_en: 'Find the next number in the series: 3, 7, 15, 31, ?', q_alt: 'ଧାରାଟିର ପରବର୍ତ୍ତୀ ସଂଖ୍ୟା ବାଛନ୍ତୁ: 3, 7, 15, 31, ?', opts: ['47', '55', '63', '65'], ans: 2, exp: 'Each term is (2 × previous) + 1: 31 × 2 + 1 = 63.' },
    { q_en: 'Choose the grammatically correct sentence:', q_alt: 'ବ୍ୟାକରଣଗତ ଭାବେ ସଠିକ୍ ବାକ୍ୟଟି ବାଛନ୍ତୁ:', opts: ['Each of the students have a book.', 'Each of the students has a book.', 'Each of the student has a book.', 'Each students has a book.'], ans: 1, exp: '"Each of + plural noun" always takes a singular verb ("has").' },
    { q_en: 'Who is the ex-officio Chairman of the Rajya Sabha in India?', q_alt: 'ଭାରତରେ ରାଜ୍ୟସଭାର ପଦାଧିକାର ସଭାପତି କିଏ?', opts: ['President of India', 'Prime Minister', 'Vice President of India', 'Speaker of Lok Sabha'], ans: 2, exp: 'Under Article 64, the Vice President of India is ex-officio Chairman of Rajya Sabha.' }
  ]
};

function pickBankForSubject(subject) {
  const s = String(subject || '').toLowerCase();
  if (/odia|ଓଡ଼ିଆ/.test(s)) return DETERMINISTIC_MCQ_BANKS.odia;
  if (/odisha|history|geo|gk|current/.test(s)) return DETERMINISTIC_MCQ_BANKS.odisha;
  if (/quant|math|aptitude|arithmetic/.test(s)) return DETERMINISTIC_MCQ_BANKS.quant;
  if (/comp|it|cod|prog|dbms|web|tech|iti|electr|mech|civil|typing/.test(s)) return DETERMINISTIC_MCQ_BANKS.computer;
  if (/pedagog|teach|nep|child|otet|osstet|b\.ed|itep/.test(s)) return DETERMINISTIC_MCQ_BANKS.pedagogy;
  return DETERMINISTIC_MCQ_BANKS.general;
}

async function fetchGroundedItemFromD1(db, itemType, itemId) {
  if (!itemId) return null;
  if (itemType === 'job') {
    return safeFirst(db, 'SELECT id, slug, title_en, title_or, organisation_en, qualification_summary, min_age, max_age, location_district, last_date, official_apply_url, summary_en FROM job_articles WHERE id = ? OR slug = ? LIMIT 1', [itemId, itemId]);
  }
  if (itemType === 'exam') {
    return safeFirst(db, 'SELECT id, slug, title_en, title_or, conducting_body, exam_event_date, stage_status_en, official_url, summary_en FROM exam_updates WHERE id = ? OR slug = ? LIMIT 1', [itemId, itemId]);
  }
  if (itemType === 'scheme') {
    return safeFirst(db, 'SELECT id, slug, title_en, title_or, department_en, benefit_amount_summary, eligibility_summary_en, last_date, official_apply_url FROM scheme_articles WHERE id = ? OR slug = ? LIMIT 1', [itemId, itemId]);
  }
  if (itemType === 'study') {
    return safeFirst(db, 'SELECT id, slug, title_en, title_or, summary_en, exam_track FROM study_articles WHERE id = ? OR slug = ? LIMIT 1', [itemId, itemId]);
  }
  return null;
}

function buildDeterministicDecode({ itemType, title, organisation, meta, summary, grounded, prefs, ageProfile, langMode }) {
  const qual = prefs?.qualification || 'Graduation';
  const cat = ageProfile?.relaxationLabel || 'UR';
  const minAge = grounded?.min_age || 21;
  const baseMax = grounded?.max_age || 38;
  const effMax = baseMax + Number(ageProfile?.relaxationYears || 0);
  const lastDate = grounded?.last_date || grounded?.exam_event_date || '';
  const org = grounded?.organisation_en || grounded?.conducting_body || grounded?.department_en || organisation || 'Official Odisha Portal';
  const baseSummary = grounded?.summary_en || grounded?.eligibility_summary_en || summary || meta || `${title} published under ${org}.`;

  const altPrefix = (langMode === 'hi' || langMode === 'bilingual_hi')
    ? `सारांश (${org}): ${title}। अपनी योग्यता (${qual}) और श्रेणी (${cat}) की आधिकारिक .gov.in अधिसूचना से पुष्टि करें।`
    : `ସାରାଂଶ (${org}): ${title}। ନିଜର ଯୋଗ୍ୟତା (${qual}) ଏବଂ ବର୍ଗ (${cat}) ସରକାରୀ .gov.in ବିଜ୍ଞପ୍ତିରେ ଯାଞ୍ଚ କରନ୍ତୁ।`;

  return {
    title,
    item_type: itemType,
    summary_en: String(baseSummary).slice(0, 260),
    summary_alt: altPrefix,
    eligibility_fit: itemType === 'job'
      ? `Profile: ${qual} · ${cat} (Estimated upper limit ~${effMax} yrs vs base ${minAge}–${baseMax} yrs). ${ageProfile?.feeWaiverHint || ''}`
      : `Tailored for ${qual} · ${cat} (${prefs?.home_district || 'Odisha'}). Verify official eligibility clauses in the primary notification PDF.`,
    key_dates_and_fees: lastDate
      ? `Key Date / Deadline: ${lastDate}. Always check final fee/date corrigenda on the official .gov.in portal.`
      : 'Check latest schedule, corrigenda, and fee details directly on the linked official .gov.in portal.',
    prep_checklist: [
      'Verify official .gov.in PDF notification & qualification match',
      'Keep OTR profile, 20–50 KB photo/signature & valid category certificate ready',
      `Revise ${safeParseJson(prefs?.weak_subjects_json, ['Odisha GK'])[0] || 'core syllabus'} + previous year papers`
    ],
    official_verify_note: SGI_BADGE
  };
}

// ---------------------------------------------------------------------------
// POST /api/candidate/ai-coach
// ---------------------------------------------------------------------------
export async function handleCandidateAiCoach(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '').trim().toLowerCase();
  const nowIso = new Date().toISOString();

  const prefs = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);
  const ageProfile = computeOdishaAgeProfile(prefs || { category: 'UR' });
  const ageYears = normalizeAgeYears(prefs?.age_years);
  const isMinor = Boolean(ageProfile.isMinor || (ageYears !== null && ageYears < 18));
  const aiAllowed = !isMinor && Number(prefs?.ai_personalization_consent ?? 1) === 1;
  const langMode = String(body.language_mode || prefs?.language_mode || 'bilingual');

  // -------------------------------------------------------------------------
  // Action 1: decode_notice (D1-cached by content + qualification + language)
  // -------------------------------------------------------------------------
  if (action === 'decode_notice') {
    const itemType = ['job', 'exam', 'scheme', 'study'].includes(String(body.item_type || '').toLowerCase())
      ? String(body.item_type).toLowerCase()
      : 'job';
    const itemId = String(body.item_id || body.slug || '').trim().slice(0, 120);
    const title = String(body.title || '').trim().slice(0, 200);
    if (!title && !itemId) return json({ ok: false, error: 'Item title or item_id is required.' }, 400);

    const qual = String(prefs?.qualification || 'Graduation').trim();
    const cacheKey = await sha256Hex(`${itemType}|${itemId || title}|${qual}|${langMode}`);
    const cachedRow = await safeFirst(env.DB, 'SELECT decoded_json, ai_provider, created_at FROM candidate_ai_notice_cache WHERE cache_key = ?', [cacheKey]);
    if (cachedRow && cachedRow.decoded_json) {
      return json({
        ok: true,
        cached: true,
        ai_provider: cachedRow.ai_provider || 'cached',
        decoded: safeParseJson(cachedRow.decoded_json, {}),
        sgi_badge: SGI_BADGE
      });
    }

    const grounded = await fetchGroundedItemFromD1(env.DB, itemType, itemId);
    const resolvedTitle = title || grounded?.title_en || 'Official Notification';
    let decoded = buildDeterministicDecode({
      itemType,
      title: resolvedTitle,
      organisation: String(body.organisation || ''),
      meta: String(body.meta || ''),
      summary: String(body.summary || ''),
      grounded,
      prefs,
      ageProfile,
      langMode
    });
    let aiProvider = isMinor ? 'deterministic_minor_guard' : 'deterministic';

    if (aiAllowed) {
      const systemPrompt = [
        'You are CSOdisha Grounded Notice Decoder for Odisha & Indian exam/scheme aspirants.',
        'Use ONLY the grounded facts provided; NEVER invent dates, fees, or vacancies not in the input.',
        'Return STRICT JSON ONLY with keys:',
        '{"summary_en":"<=220 chars","summary_alt":"Odia or Hindi translation matching language_mode <=220 chars","eligibility_fit":"<=180 chars","key_dates_and_fees":"<=160 chars","prep_checklist":["step 1","step 2","step 3"]}'
      ].join(' ');
      const userPrompt = JSON.stringify({
        item_type: itemType,
        title: resolvedTitle,
        organisation: grounded?.organisation_en || grounded?.conducting_body || grounded?.department_en || body.organisation || '',
        meta: body.meta || '',
        grounded_summary: grounded?.summary_en || grounded?.eligibility_summary_en || body.summary || '',
        last_date: grounded?.last_date || grounded?.exam_event_date || '',
        student_qualification: qual,
        student_category: ageProfile.relaxationLabel,
        student_age_years: ageProfile.ageYears,
        language_mode: langMode
      });

      const aiRes = await callFreeAiJsonWaterfall(
        env,
        systemPrompt,
        userPrompt,
        (p) => Boolean(p && p.summary_en && Array.isArray(p.prep_checklist))
      );
      if (aiRes.ok && aiRes.parsed) {
        decoded = {
          title: resolvedTitle,
          item_type: itemType,
          summary_en: String(aiRes.parsed.summary_en || decoded.summary_en).slice(0, 300),
          summary_alt: String(aiRes.parsed.summary_alt || decoded.summary_alt).slice(0, 320),
          eligibility_fit: String(aiRes.parsed.eligibility_fit || decoded.eligibility_fit).slice(0, 260),
          key_dates_and_fees: String(aiRes.parsed.key_dates_and_fees || decoded.key_dates_and_fees).slice(0, 240),
          prep_checklist: (aiRes.parsed.prep_checklist || []).slice(0, 4).map((x) => String(x || '').slice(0, 140)).filter(Boolean),
          official_verify_note: SGI_BADGE
        };
        aiProvider = aiRes.provider;
      }
    }

    await env.DB.prepare(`
      INSERT INTO candidate_ai_notice_cache (cache_key, item_type, item_id, qualification, language_mode, decoded_json, ai_provider, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(cache_key) DO UPDATE SET
        decoded_json = excluded.decoded_json,
        ai_provider = excluded.ai_provider,
        created_at = excluded.created_at
    `).bind(cacheKey, itemType, itemId, qual, langMode, JSON.stringify(decoded), aiProvider, nowIso).run().catch(() => {});

    return json({
      ok: true,
      cached: false,
      ai_provider: aiProvider,
      decoded,
      sgi_badge: SGI_BADGE
    });
  }

  // -------------------------------------------------------------------------
  // Action 2: micro_quiz (Adaptive 5-MCQ Weak-Subject + Mistake-Log Loop)
  // -------------------------------------------------------------------------
  if (action === 'micro_quiz') {
    await ensureGuidanceHubV564Schema(env.DB);
    const weakList = safeParseJson(prefs?.weak_subjects_json, []);
    const [recent, mistakeRows] = await Promise.all([
      safeAll(env.DB, 'SELECT subject, score, total FROM candidate_quiz_attempts WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 8', [auth.candidateId]),
      safeAll(env.DB, 'SELECT subject, error_type, note FROM candidate_mistake_log WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 30', [auth.candidateId])
    ]);

    // Analyze most frequent recurring error_type & subject from candidate_mistake_log
    const errCounts = new Map();
    const subjCounts = new Map();
    for (const m of mistakeRows) {
      const et = String(m.error_type || '').trim();
      const sb = String(m.subject || '').trim();
      if (et) errCounts.set(et, (errCounts.get(et) || 0) + 1);
      if (sb) subjCounts.set(sb, (subjCounts.get(sb) || 0) + 1);
    }
    let topErrorType = '';
    let topErrorCount = 0;
    for (const [k, v] of errCounts.entries()) {
      if (v > topErrorCount) { topErrorType = k; topErrorCount = v; }
    }
    let topMistakeSubject = '';
    let topSubjCount = 0;
    for (const [k, v] of subjCounts.entries()) {
      if (v > topSubjCount) { topMistakeSubject = k; topSubjCount = v; }
    }
    const mistakeFocus = topErrorType
      ? { error_type: topErrorType, subject: topMistakeSubject || '', count: topErrorCount, sample_notes: mistakeRows.slice(0, 3).map((m) => String(m.note || '').slice(0, 100)).filter(Boolean) }
      : null;

    let targetSubject = String(body.subject || '').trim().slice(0, 80);
    if (!targetSubject && topMistakeSubject) {
      targetSubject = topMistakeSubject;
    }
    if (!targetSubject && recent.length) {
      const weakestAttempt = recent.slice().sort((a, b) => (a.score / Math.max(1, a.total)) - (b.score / Math.max(1, b.total)))[0];
      if (weakestAttempt && weakestAttempt.score / Math.max(1, weakestAttempt.total) < 0.7) {
        targetSubject = weakestAttempt.subject;
      }
    }
    if (!targetSubject) targetSubject = (Array.isArray(weakList) && weakList[0]) || 'Odisha GK & History';

    const calLevel = ['foundation', 'practice', 'revision'].includes(String(body.calibration_level || prefs?.calibration_level || 'practice'))
      ? String(body.calibration_level || prefs?.calibration_level || 'practice')
      : 'practice';

    let questions = pickBankForSubject(targetSubject);
    if (mistakeFocus) {
      const tipByType = {
        'Concept Gap': 'Concept Check — verify the core rule before picking.',
        'Calculation': 'Calculation Trap — double-check units and arithmetic step.',
        'Misread': 'Read Carefully — watch for NOT / EXCEPT wording.',
        'Time Pressure': 'Speed Drill — eliminate 2 options within 15 seconds.'
      };
      const tip = tipByType[mistakeFocus.error_type] || '';
      if (tip) {
        questions = questions.map((q) => Object.assign({}, q, { exp: `${q.exp} [${mistakeFocus.error_type} Focus: ${tip}]` }));
      }
    }
    let aiProvider = isMinor ? 'deterministic_minor_guard' : 'deterministic';

    if (aiAllowed) {
      const systemPrompt = [
        'You are CSOdisha Adaptive Exam Tutor for Odisha & Indian competitive exams.',
        'Generate exactly 5 accurate, unambiguous multiple-choice questions for the requested subject and difficulty calibration_level (foundation=easy concepts, practice=exam standard, revision=tricky high-yield).',
        mistakeFocus
          ? `CRITICAL PERSONALIZATION: The student frequently makes "${mistakeFocus.error_type}" mistakes${mistakeFocus.subject ? ' in ' + mistakeFocus.subject : ''}. Design questions and concise explanations that specifically drill and cure this recurring "${mistakeFocus.error_type}" pattern.`
          : '',
        'Return STRICT JSON ONLY: {"questions":[{"q_en":"...","q_alt":"Odia or Hindi translation","opts":["A","B","C","D"],"ans":0,"exp":"Concise explanation <=140 chars"}]}',
        'Ensure ans is an integer 0..3 matching the exact correct option in opts.'
      ].filter(Boolean).join(' ');
      const userPrompt = JSON.stringify({
        subject: targetSubject,
        calibration_level: calLevel,
        language_mode: langMode,
        qualification: prefs?.qualification || 'Graduation',
        target_exams: safeParseJson(prefs?.target_exams_json, ['OSSC CGLRE']),
        recurring_mistake_pattern: mistakeFocus
      });

      const aiRes = await callFreeAiJsonWaterfall(
        env,
        systemPrompt,
        userPrompt,
        (p) => Boolean(p && Array.isArray(p.questions) && p.questions.length >= 5)
      );
      if (aiRes.ok && aiRes.parsed) {
        const cleanQs = aiRes.parsed.questions.slice(0, 5).map((q) => {
          const opts = Array.isArray(q?.opts) && q.opts.length >= 4 ? q.opts.slice(0, 4).map((o) => String(o).slice(0, 120)) : null;
          const ans = Number.isInteger(Number(q?.ans)) && Number(q.ans) >= 0 && Number(q.ans) <= 3 ? Number(q.ans) : 0;
          if (!q?.q_en || !opts) return null;
          return {
            q_en: String(q.q_en).slice(0, 220),
            q_alt: String(q.q_alt || '').slice(0, 240),
            opts,
            ans,
            exp: String(q.exp || '').slice(0, 180)
          };
        }).filter(Boolean);
        if (cleanQs.length === 5) {
          questions = cleanQs;
          aiProvider = aiRes.provider;
        }
      }
    }

    return json({
      ok: true,
      subject: targetSubject,
      calibration_level: calLevel,
      mistakeFocus,
      questions,
      ai_provider: aiProvider,
      sgi_badge: SGI_BADGE
    });
  }

  // -------------------------------------------------------------------------
  // Action 3: submit_quiz (Save score -> candidate_quiz_attempts + Recalibrate)
  // -------------------------------------------------------------------------
  if (action === 'submit_quiz') {
    const subject = String(body.subject || 'General Practice').trim().slice(0, 80);
    const total = Math.max(1, Math.min(100, Math.floor(Number(body.total || 5))));
    const score = Math.max(0, Math.min(total, Math.floor(Number(body.score || 0))));
    const id = `qza_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const pct = Math.round((score / total) * 100);
    const recommendedCalibration = pct < 40 ? 'foundation' : (pct >= 80 ? 'revision' : 'practice');

    const stmts = [
      env.DB.prepare(`
        INSERT INTO candidate_quiz_attempts (id, candidate_id, subject, score, total, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).bind(id, auth.candidateId, subject, score, total, nowIso)
    ];
    if (body.update_calibration !== false) {
      stmts.push(
        env.DB.prepare('UPDATE candidate_preferences SET calibration_level = ?, updated_at = ? WHERE LOWER(candidate_email) = ?')
          .bind(recommendedCalibration, nowIso, auth.email)
      );
    }
    await env.DB.batch(stmts);

    const [recentAttempts, updatedPrefs, docChecklist, bpRow] = await Promise.all([
      safeAll(env.DB, 'SELECT id, subject, score, total, created_at FROM candidate_quiz_attempts WHERE candidate_id = ? ORDER BY created_at DESC LIMIT 10', [auth.candidateId]),
      safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]),
      getCandidateDocChecklist(env.DB, auth.candidateId),
      safeFirst(env.DB, 'SELECT daily_roadmap_json FROM candidate_dashboard_blueprints WHERE candidate_id = ?', [auth.candidateId])
    ]);

    const readinessScore = computeReadinessScore({
      prefs: updatedPrefs,
      docChecklist,
      roadmap: safeParseJson(bpRow?.daily_roadmap_json, []),
      quizAttempts: recentAttempts
    });

    return json({
      ok: true,
      attempt: { id, subject, score, total, pct, created_at: nowIso },
      recommendedCalibration,
      recentQuizAttempts: recentAttempts,
      readinessScore,
      sgi_badge: SGI_BADGE
    });
  }

  return json({ ok: false, error: `Unknown ai-coach action: ${action}` }, 400);
}

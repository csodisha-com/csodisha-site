/**
 * Candidate AI Course Discovery & 'Others' Track Resolver (v564)
 * Route: POST /api/candidate/track-resolve (guarded by requireCandidateSession -> HTTP 401 JSON unauthenticated)
 * Actions:
 *   - resolve          : Resolves any custom/unlisted course or exam via CSOdisha D1 + ai_custom_track_cache
 *                        + $0 free-tier AI waterfall -> returns Verification Card & caches JSON dossier in D1.
 *   - suggest_eligible : Profile-based discovery suggesting 5–6 eligible courses/exams for the candidate's
 *                        numeric age, qualification, stream, state/UT, category & Odia language proof.
 *
 * Strictly uses ONLY permanent $0 free-tier AI stack via callFreeAiJsonWaterfall (zero Cerebras / HF).
 * Enforces DPDP Rules 2025 Minor Safe-Mode (age_years < 18 -> deterministic, zero AI profiling).
 * Stamps every output with IT Rules 2026 SGI Badge.
 */

import {
  ensureOnboardingArchitectSchema,
  requireCandidateSession,
  callFreeAiJsonWaterfall,
  normalizeAgeYears,
  normalizeStateUt,
  safeParseJson,
  SGI_BADGE
} from './onboarding-design.js';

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

export function slugifyTrack(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || 'custom-track';
}

let _trackCacheReady = null;
export async function ensureCustomTrackCacheSchema(db) {
  if (!db) return;
  if (!_trackCacheReady) {
    _trackCacheReady = (async () => {
      await db.prepare(`CREATE TABLE IF NOT EXISTS ai_custom_track_cache (
        slug TEXT PRIMARY KEY,
        course_name TEXT NOT NULL,
        state_ut TEXT DEFAULT 'Odisha',
        language_mode TEXT DEFAULT 'bilingual',
        dossier_json TEXT NOT NULL,
        ai_provider TEXT DEFAULT 'deterministic',
        hit_count INTEGER DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`).run();
    })().catch((e) => { _trackCacheReady = null; throw e; });
  }
  await _trackCacheReady;
}

export function buildDeterministicTrackDossier({ courseName, domain, subDomain, stateUt, qualification, category, d1Matches }) {
  const cleanName = String(courseName || 'Odisha Competitive Exam').trim().slice(0, 110);
  const slug = slugifyTrack(cleanName);
  const low = cleanName.toLowerCase();
  const isOdisha = normalizeStateUt(stateUt) === 'Odisha';

  let conductingBody = isOdisha ? 'Odisha State Commission / Directorate' : 'National / State Examination Authority';
  let officialPortal = isOdisha ? 'https://www.odisha.gov.in' : 'https://www.india.gov.in';
  let examPattern = 'Objective CBT / OMR Written Screening followed by Mains / Skill Test & Document Verification.';
  let negativeMarking = '0.25 marks per wrong answer (verify exact scheme in official .gov.in notice)';
  let coreSubjects = ['General Studies & Current Affairs', 'Quantitative Aptitude', 'Logical Reasoning', 'Language & Comprehension', 'Computer Awareness'];
  let relatedTracks = ['OSSC CGLRE', 'OSSSC CRE', 'OPSC OAS'];

  if (/otet|osstet|oavs|ltr|b\.?ed|itep|ctet|teach/.test(low)) {
    conductingBody = /ctet/.test(low) ? 'CBSE (Central Board of Secondary Education)' : 'BSE Odisha / Directorate of Secondary Education (DSE Odisha)';
    officialPortal = /ctet/.test(low) ? 'https://ctet.nic.in' : 'https://bseodisha.ac.in';
    examPattern = '150 Objective MCQs (150 Minutes) covering Child Development & Pedagogy, Languages (Odia/English), and Stream Subjects.';
    negativeMarking = /otet|ctet/.test(low) ? 'No negative marking (qualifying 60% UR / 50% reserved)' : 'Verify paper-wise negative marking (0.25 in OAVS/LTR CBT)';
    coreSubjects = ['Child Development & Pedagogy (CDP)', 'NEP 2020 & School Pedagogy', 'Odia Language & Grammar', 'English Comprehension', 'Subject Stream (Science / Arts)'];
    relatedTracks = ['OTET', 'OSSTET', 'OAVS PRT/TGT/PGT', 'Odisha LTR Teacher'];
  } else if (/opsc|oas|ocs|civil/.test(low)) {
    conductingBody = 'Odisha Public Service Commission (OPSC)';
    officialPortal = 'https://www.opsc.gov.in';
    examPattern = '3-Stage Selection: Prelims (GS-I + CSAT Qualifying) -> Mains Written (9 Papers incl. Odia/English & Optional) -> Personality Test.';
    negativeMarking = '1/3rd (0.33) negative marking in Prelims objective papers';
    coreSubjects = ['Odisha History, Geography & Economy', 'Indian Polity & Constitution', 'Current Affairs (National & Odisha)', 'CSAT Aptitude & Reasoning', 'Ethics & Essay Writing'];
    relatedTracks = ['OPSC OAS / OCS', 'OPSC ASO', 'OSSC CGLRE'];
  } else if (/ossc|cgl/.test(low)) {
    conductingBody = 'Odisha Staff Selection Commission (OSSC)';
    officialPortal = 'https://www.ossc.gov.in';
    examPattern = 'Prelims CBT (150 Marks — Arithmetic, DI, Reasoning, Computer, Current Affairs) -> Mains Written -> Computer Skill Test & Certificate Verification.';
    negativeMarking = '0.25 marks deducted per incorrect answer in Prelims CBT';
    coreSubjects = ['Arithmetic & Data Interpretation', 'Logical Reasoning', 'Computer & Internet Awareness', 'Current Affairs (Odisha & National)', 'Odia & English Grammar'];
    relatedTracks = ['OSSC CGLRE', 'OSSC CHSL', 'OSSSC Combined Recruitment'];
  } else if (/osssc|ri |ari |amin|forest|peo|ja/.test(low)) {
    conductingBody = 'Odisha Sub-Ordinate Staff Selection Commission (OSSSC)';
    officialPortal = 'https://www.osssc.gov.in';
    examPattern = 'Prelims Screening CBT + Mains Written (English, Odia, Math, GK, Computer) + Practical Skill Test / PST (for Forest/Excise).';
    negativeMarking = '0.33 or 0.25 marks per wrong answer (verify current advertisement)';
    coreSubjects = ['Odia Grammar & Composition', 'English Grammar', 'Mathematics (Class 10 Standard)', 'Odisha GK & Current Affairs', 'Computer Fundamentals'];
    relatedTracks = ['OSSSC RI / ARI / Amin', 'OSSSC PEO / Junior Assistant', 'OSSSC Forest Guard / Forester'];
  } else if (/ssc|rrb|railway|bank|ibps|sbi|upsc/.test(low)) {
    conductingBody = /rrb|rail/.test(low) ? 'Railway Recruitment Board (RRB)' : (/bank|ibps|sbi/.test(low) ? 'IBPS / SBI' : (/upsc/.test(low) ? 'UPSC' : 'Staff Selection Commission (SSC)'));
    officialPortal = /rrb|rail/.test(low) ? 'https://www.rrbcdg.gov.in' : (/bank|ibps/.test(low) ? 'https://www.ibps.in' : (/upsc/.test(low) ? 'https://upsc.gov.in' : 'https://ssc.gov.in'));
    examPattern = 'Tier-I / Prelims CBT -> Tier-II / Mains CBT -> Skill / Typing / Document Verification.';
    negativeMarking = /rrb|upsc/.test(low) ? '1/3rd (0.33) negative marking' : '0.25 to 0.50 marks per wrong response (tier dependent)';
    coreSubjects = ['Quantitative Aptitude', 'General Intelligence & Reasoning', 'English Comprehension', 'General Awareness & Static GK', 'Computer Knowledge'];
    relatedTracks = ['SSC CGL / CHSL', 'RRB NTPC / ALP', 'IBPS PO / Clerk'];
  } else if (/neet|jee|cuet|ojee|gate|cat|clat/.test(low)) {
    conductingBody = /ojee/.test(low) ? 'OJEE Cell, Government of Odisha' : 'National Testing Agency (NTA) / Organizing Institute';
    officialPortal = /ojee/.test(low) ? 'https://ojee.nic.in' : 'https://nta.ac.in';
    examPattern = 'National / State Entrance CBT with NCERT-aligned concept questions and merit-rank counselling.';
    negativeMarking = '+4 / -1 standard NTA marking (verify official Information Bulletin)';
    coreSubjects = ['Core Domain Concepts (NCERT)', 'Problem Solving & Numericals', 'Analytical Reasoning', 'Previous 10-Year Entrance Papers'];
    relatedTracks = ['OJEE', 'CUET UG/PG', 'JEE / NEET / GATE'];
  }

  const syllabusPapers = [
    {
      paper: 'Paper I · Core Foundation & Concepts',
      units: [
        { key: `${slug}_u1`, title: coreSubjects[0] || 'Core Subject 1', weightage: 'High (30%)', topics: ['Syllabus mapping & high-yield fundamentals', 'Official PYQ pattern analysis', 'Revision flashcards & short notes'] },
        { key: `${slug}_u2`, title: coreSubjects[1] || 'Core Subject 2', weightage: 'High (25%)', topics: ['Formula & rule mastery', 'Timed speed drills', 'Error-log correction set'] }
      ]
    },
    {
      paper: 'Paper II · Applied Practice, Language & Current Affairs',
      units: [
        { key: `${slug}_u3`, title: coreSubjects[2] || 'Core Subject 3', weightage: 'Medium (25%)', topics: ['Topic-wise practice MCQs', 'Bilingual terminology & grammar', 'Sectional mock test drill'] },
        { key: `${slug}_u4`, title: coreSubjects[3] || 'Current Affairs & Revision', weightage: 'Medium (20%)', topics: ['Last 12-month Odisha & National digest', 'Full-length CBT simulation', 'Final 14-day spaced repetition'] }
      ]
    }
  ];

  const categoryCutoffs = [
    { category: 'UR', range: '68% – 76%', note: 'Historical indicative range (verify official commission cutoff PDF)' },
    { category: 'SEBC', range: '64% – 72%', note: 'Odisha State SEBC benchmark' },
    { category: 'OBC', range: '63% – 71%', note: 'Central OBC-NCL benchmark' },
    { category: 'EWS', range: '62% – 70%', note: '10% EWS indicative benchmark' },
    { category: 'Women', range: '60% – 69%', note: '33% Odisha Women horizontal reservation' },
    { category: 'SC', range: '54% – 63%', note: 'SC indicative benchmark' },
    { category: 'ST', range: '48% – 58%', note: 'ST indicative benchmark' },
    { category: 'PwBD', range: '42% – 52%', note: 'PwBD benchmark with scribe norms' }
  ];

  const d1Links = (Array.isArray(d1Matches) ? d1Matches : []).slice(0, 4).map((m) => ({
    title: m.title_en || m.title || cleanName,
    href: m.href || '/study-library/',
    kind: m.kind || 'CSOdisha Resource'
  }));

  return {
    slug,
    course_name: cleanName,
    domain: domain || 'Competitive & Govt',
    sub_domain: subDomain || (isOdisha ? 'Odisha State Track' : 'National Track'),
    state_ut: normalizeStateUt(stateUt),
    conducting_body: conductingBody,
    official_portal: officialPortal,
    exam_pattern: examPattern,
    negative_marking: negativeMarking,
    strategy_summary: `Focus 60% of daily hours on high-weightage units (${coreSubjects.slice(0, 2).join(' & ')}), pair every concept block with 20 PYQs, and run weekly CBT mocks under real negative marking.`,
    category_cutoffs: categoryCutoffs,
    highlighted_category: category || 'UR',
    related_tracks: relatedTracks,
    core_subjects: coreSubjects,
    syllabus_papers: syllabusPapers,
    pyq_pointers: [
      `Solve the last 5 years of ${cleanName} official question papers chronologically`,
      'Log every wrong answer into Concept Gap / Calculation / Misread / Time Pressure buckets',
      'Re-attempt missed PYQs after 7 days using spaced repetition'
    ],
    reference_books: [
      { title: 'NCERT ePathshala Standard Textbooks (Class 6–12)', author: 'NCERT (Free Official)', url: 'https://epathshala.nic.in' },
      { title: 'National Digital Library of India (NDLI) Exam Archive', author: 'IIT Kharagpur / MoE', url: 'https://ndl.iitkgp.ac.in' },
      { title: `${cleanName} Complete Syllabus & PYQ Compendium`, author: 'CSOdisha Study Library', url: '/study-library/syllabus/' }
    ],
    reference_websites: [
      { title: `${conductingBody} Official Portal`, url: officialPortal },
      { title: 'CSOdisha Verified Exam Updates & Official PDFs', url: '/exam-updates/' },
      { title: 'CSOdisha Odisha GK & Current Affairs Desk', url: '/study-library/current-affairs/' }
    ],
    youtube_queries: [
      { title: `${cleanName} Complete Strategy & Syllabus Breakdown`, query: `${cleanName} syllabus preparation strategy official` },
      { title: `${coreSubjects[0]} High-Yield Marathon Revision`, query: `${cleanName} ${coreSubjects[0]} marathon pyq` },
      { title: `${cleanName} Previous Year Question Paper Solution`, query: `${cleanName} previous year paper solved` }
    ],
    d1_matches: d1Links,
    sgi_badge: SGI_BADGE
  };
}

function buildEligibleCourseSuggestions({ ageYears, qualification, stream, stateUt, category, odiaProof }) {
  const age = normalizeAgeYears(ageYears) || 22;
  const qualLow = String(qualification || 'Graduation').toLowerCase();
  const isOdisha = normalizeStateUt(stateUt) === 'Odisha';
  const hasOdia = odiaProof !== false && Number(odiaProof) !== 0;
  const out = [];

  if (age >= 14 && age <= 18) {
    out.push(
      { domain: 'Academic Boards, Scholarships & Skills', sub_domain: 'School Boards & Scholarships', course_name: 'Odisha Pathani Samanta & Post-Matric Scholarship Track', fit_reason: `Age ${age} · Ideal for Class 9–12 & early merit scholarships` },
      { domain: 'Entrance Exams', sub_domain: 'Undergraduate Entrances', course_name: 'CUET UG / OJEE / ITEP 4-Year Integrated Entrance', fit_reason: 'Early foundation for central universities & 4-year B.Ed (ITEP)' },
      { domain: 'Academic Boards, Scholarships & Skills', sub_domain: 'Vocational & Digital Skills', course_name: 'ITI / Polytechnic Diploma & Digital Skill Foundation', fit_reason: 'High-employability technical foundation after 10th / +2' }
    );
  }
  if (/10th|matric/.test(qualLow)) {
    out.push(
      { domain: 'Competitive & Govt', sub_domain: 'Central SSC & Railways', course_name: 'SSC MTS & RRB Group D / RPF Constable', fit_reason: '10th pass eligible across India with age relaxation support' },
      { domain: 'Competitive & Govt', sub_domain: 'Odisha State Commissions', course_name: 'OSSSC Forest Guard / Livestock Inspector / Constable', fit_reason: isOdisha && hasOdia ? 'Odisha 10th/+2 district cadre with Odia language match' : 'Check Odisha Odia pass rule before applying' }
    );
  }
  if (/\+2|12th|iti|diploma/.test(qualLow)) {
    out.push(
      { domain: 'Competitive & Govt', sub_domain: 'Odisha State Commissions', course_name: 'OSSC CHSL & OSSSC RI / ARI / Amin / PEO', fit_reason: '+2 / Diploma eligible with strong Odisha vacancy cycles' },
      { domain: 'Competitive & Govt', sub_domain: 'Central SSC & Railways', course_name: 'SSC CHSL & RRB ALP / Technician', fit_reason: 'All-India CBT drives aligned with +2 / ITI / Diploma' }
    );
  }
  if (/b\.?ed|itep/.test(qualLow) || /educat|teach/.test(String(stream || '').toLowerCase())) {
    out.push(
      { domain: 'Teaching & Education', sub_domain: 'Odisha & Central TET', course_name: 'OTET / OSSTET / CTET & Odisha LTR Teacher', fit_reason: 'Direct match for B.Ed / D.El.Ed / ITEP teaching qualification' },
      { domain: 'Teaching & Education', sub_domain: 'Public School Cadres', course_name: 'OAVS / KVS / NVS Trained Graduate Teacher (TGT/PGT)', fit_reason: 'Permanent residential & central school teaching cadres' }
    );
  }
  if (/grad|pg|phd/.test(qualLow) || out.length < 4) {
    out.push(
      { domain: 'Competitive & Govt', sub_domain: 'Odisha State Commissions', course_name: 'OPSC OAS (Odisha Civil Services) & OPSC ASO', fit_reason: `Graduate+ eligible · ${category || 'UR'} relaxation applicable` },
      { domain: 'Competitive & Govt', sub_domain: 'Odisha State Commissions', course_name: 'OSSC CGLRE & Combined Departmental Cadres', fit_reason: isOdisha && hasOdia ? 'High-volume graduate CBT in Odisha with ₹0 exam fee' : 'Verify Odisha Odia pass eligibility clause' },
      { domain: 'Competitive & Govt', sub_domain: 'Central SSC & Railways', course_name: 'SSC CGL, RRB NTPC & IBPS PO / Clerk', fit_reason: 'Pan-India graduate recruitment with frequent annual cycles' },
      { domain: 'Qualifying & Certification', sub_domain: 'Higher Ed & Research', course_name: 'UGC NET / GATE / State SSB Lecturer', fit_reason: 'Unlocks Assistant Professor, PSU & fellowship pathways' }
    );
  }

  const seen = new Set();
  return out.filter((item) => {
    const k = item.course_name.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 6);
}

// ---------------------------------------------------------------------------
// POST /api/candidate/track-resolve
// ---------------------------------------------------------------------------
export async function handleCandidateTrackResolve(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_JSON });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const auth = await requireCandidateSession(request, env);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  await ensureOnboardingArchitectSchema(env.DB);
  await ensureCustomTrackCacheSchema(env.DB);

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || 'resolve').trim().toLowerCase();
  const prefs = await safeFirst(env.DB, 'SELECT * FROM candidate_preferences WHERE LOWER(candidate_email) = ?', [auth.email]);

  if (action === 'suggest_eligible') {
    const suggestions = buildEligibleCourseSuggestions({
      ageYears: body.age_years ?? prefs?.age_years,
      qualification: body.qualification || prefs?.qualification || 'Graduation',
      stream: body.stream || prefs?.stream || '',
      stateUt: body.state_ut || prefs?.state_ut || 'Odisha',
      category: body.category || prefs?.category || 'UR',
      odiaProof: body.odia_proof !== undefined ? body.odia_proof : prefs?.odia_proof
    });
    return json({ ok: true, suggestions, sgi_badge: SGI_BADGE });
  }

  const courseName = String(body.course_name || body.query || '').replace(/[<>]/g, '').trim().slice(0, 120);
  if (!courseName || courseName.length < 2) {
    return json({ ok: false, error: 'Please enter a course, exam, or skill name to resolve.' }, 400);
  }

  const stateUt = normalizeStateUt(body.state_ut || prefs?.state_ut || 'Odisha');
  const langMode = String(body.language_mode || prefs?.language_mode || 'bilingual');
  const qualification = String(body.qualification || prefs?.qualification || 'Graduation');
  const category = String(body.category || prefs?.category || 'UR');
  const domain = String(body.domain || '').trim().slice(0, 80);
  const subDomain = String(body.sub_domain || '').trim().slice(0, 80);
  const slug = slugifyTrack(courseName);
  const nowIso = new Date().toISOString();

  // 1. Check ai_custom_track_cache first
  const cachedRow = await safeFirst(env.DB, 'SELECT * FROM ai_custom_track_cache WHERE slug = ?', [slug]);
  if (cachedRow && cachedRow.dossier_json && !body.force_refresh) {
    await env.DB.prepare('UPDATE ai_custom_track_cache SET hit_count = COALESCE(hit_count, 1) + 1, updated_at = ? WHERE slug = ?')
      .bind(nowIso, slug).run().catch(() => {});
    const dossier = safeParseJson(cachedRow.dossier_json, null);
    if (dossier) {
      return json({
        ok: true,
        cached: true,
        ai_provider: cachedRow.ai_provider || 'cache',
        verification_card: { ...dossier, highlighted_category: category, sgi_badge: SGI_BADGE },
        sgi_badge: SGI_BADGE
      });
    }
  }

  // 2. Search CSOdisha D1 tables for grounded matches
  const likeQ = `%${courseName.split(/\s+/)[0].slice(0, 32)}%`;
  const [careerHits, jobHits, studyHits] = await Promise.all([
    safeAll(env.DB, "SELECT id, slug, title_en FROM careers_articles WHERE COALESCE(status,'published') = 'published' AND LOWER(title_en) LIKE LOWER(?) LIMIT 3", [likeQ]),
    safeAll(env.DB, 'SELECT id, slug, title_en FROM job_articles WHERE COALESCE(is_published,0) = 1 AND deleted_at IS NULL AND LOWER(title_en) LIKE LOWER(?) LIMIT 3', [likeQ]),
    safeAll(env.DB, 'SELECT id, slug, title_en FROM study_articles WHERE COALESCE(is_published,0) = 1 AND LOWER(title_en) LIKE LOWER(?) LIMIT 3', [likeQ])
  ]);
  const d1Matches = [
    ...careerHits.map((c) => ({ title_en: c.title_en, href: c.slug ? `/careers/?slug=${encodeURIComponent(c.slug)}` : '/careers/', kind: 'Career Roadmap' })),
    ...jobHits.map((j) => ({ title_en: j.title_en, href: j.slug ? `/jobs/?slug=${encodeURIComponent(j.slug)}` : '/jobs/', kind: 'Live Drive' })),
    ...studyHits.map((s) => ({ title_en: s.title_en, href: s.slug ? `/study-library/?slug=${encodeURIComponent(s.slug)}` : '/study-library/', kind: 'Study Guide' }))
  ];

  let dossier = buildDeterministicTrackDossier({ courseName, domain, subDomain, stateUt, qualification, category, d1Matches });
  const ageYears = normalizeAgeYears(body.age_years ?? prefs?.age_years);
  const isMinor = ageYears !== null && ageYears < 18;
  const aiAllowed = !isMinor && Number(prefs?.ai_personalization_consent ?? 1) === 1;
  let aiProvider = isMinor ? 'deterministic_minor_guard' : 'deterministic';

  // 3. $0 Free-Tier AI Waterfall Resolution (strictly excluding Cerebras & HuggingFace)
  if (aiAllowed) {
    const systemPrompt = [
      'You are CSOdisha Independent Academic & Exam Guidance Resolver.',
      'Resolve the requested Indian / Odisha exam, course, or certification into a factual, structured dossier.',
      'NEVER invent fake exam dates or fake URLs; use official .gov.in/.nic.in/.ac.in root domains only.',
      'Return STRICT JSON ONLY with keys:',
      '{"course_name":"...","conducting_body":"...","official_portal":"https://...","exam_pattern":"<=200 chars","negative_marking":"<=100 chars","strategy_summary":"<=220 chars","related_tracks":["..."],"core_subjects":["..."],"syllabus_papers":[{"paper":"...","units":[{"key":"u1","title":"...","weightage":"High","topics":["...","..."]}]}],"pyq_pointers":["..."],"reference_books":[{"title":"...","author":"...","url":"https://epathshala.nic.in"}],"youtube_queries":[{"title":"...","query":"..."}]}'
    ].join(' ');
    const userPrompt = JSON.stringify({
      course_name: courseName,
      domain,
      sub_domain: subDomain,
      state_ut: stateUt,
      qualification,
      category,
      language_mode: langMode
    });

    const aiRes = await callFreeAiJsonWaterfall(
      env,
      systemPrompt,
      userPrompt,
      (p) => Boolean(p && p.conducting_body && Array.isArray(p.core_subjects) && p.core_subjects.length >= 2)
    );
    if (aiRes.ok && aiRes.parsed) {
      const p = aiRes.parsed;
      const safePortal = /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(String(p.official_portal || ''))
        ? String(p.official_portal).trim().slice(0, 200)
        : dossier.official_portal;
      const cleanPapers = Array.isArray(p.syllabus_papers) && p.syllabus_papers.length
        ? p.syllabus_papers.slice(0, 4).map((pp, pi) => ({
            paper: String(pp?.paper || `Paper ${pi + 1}`).slice(0, 90),
            units: (Array.isArray(pp?.units) ? pp.units : []).slice(0, 6).map((u, ui) => ({
              key: `${slug}_p${pi + 1}_u${ui + 1}`,
              title: String(u?.title || `Unit ${ui + 1}`).slice(0, 90),
              weightage: String(u?.weightage || 'Core').slice(0, 30),
              topics: (Array.isArray(u?.topics) ? u.topics : []).slice(0, 5).map((t) => String(t).slice(0, 90))
            }))
          }))
        : dossier.syllabus_papers;

      dossier = {
        ...dossier,
        course_name: String(p.course_name || courseName).slice(0, 110),
        conducting_body: String(p.conducting_body || dossier.conducting_body).slice(0, 120),
        official_portal: safePortal,
        exam_pattern: String(p.exam_pattern || dossier.exam_pattern).slice(0, 240),
        negative_marking: String(p.negative_marking || dossier.negative_marking).slice(0, 140),
        strategy_summary: String(p.strategy_summary || dossier.strategy_summary).slice(0, 280),
        related_tracks: Array.isArray(p.related_tracks) && p.related_tracks.length
          ? p.related_tracks.slice(0, 5).map((x) => String(x).slice(0, 60))
          : dossier.related_tracks,
        core_subjects: p.core_subjects.slice(0, 8).map((x) => String(x).slice(0, 60)),
        syllabus_papers: cleanPapers,
        pyq_pointers: Array.isArray(p.pyq_pointers) && p.pyq_pointers.length
          ? p.pyq_pointers.slice(0, 4).map((x) => String(x).slice(0, 140))
          : dossier.pyq_pointers,
        reference_books: Array.isArray(p.reference_books) && p.reference_books.length
          ? p.reference_books.slice(0, 5).map((b) => ({
              title: String(b?.title || 'Standard Textbook').slice(0, 120),
              author: String(b?.author || 'Official / NCERT').slice(0, 80),
              url: /^(\/|https?:\/\/)/.test(String(b?.url || '')) ? String(b.url).slice(0, 220) : 'https://epathshala.nic.in'
            }))
          : dossier.reference_books,
        youtube_queries: Array.isArray(p.youtube_queries) && p.youtube_queries.length
          ? p.youtube_queries.slice(0, 4).map((y) => ({
              title: String(y?.title || 'Study Lecture').slice(0, 100),
              query: String(y?.query || courseName).slice(0, 100)
            }))
          : dossier.youtube_queries,
        sgi_badge: SGI_BADGE
      };
      aiProvider = aiRes.provider;
    }
  }

  await env.DB.prepare(`
    INSERT INTO ai_custom_track_cache (slug, course_name, state_ut, language_mode, dossier_json, ai_provider, hit_count, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      dossier_json = excluded.dossier_json,
      ai_provider = excluded.ai_provider,
      hit_count = ai_custom_track_cache.hit_count + 1,
      updated_at = excluded.updated_at
  `).bind(slug, dossier.course_name, stateUt, langMode, JSON.stringify(dossier), aiProvider, nowIso, nowIso).run().catch(() => {});

  return json({
    ok: true,
    cached: false,
    ai_provider: aiProvider,
    verification_card: dossier,
    sgi_badge: SGI_BADGE
  });
}

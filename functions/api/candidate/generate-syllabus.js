/**
 * Automatic Preference-Driven AI Syllabus Generator (v572)
 * Route: POST /api/candidate/generate-syllabus
 * Accepts: { trackId, customExam, stream, stage, targetDate, lang }
 *
 * Uses Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct`) when `env.AI` is
 * configured (unless DPDP Rules 2025 Minor Safe-Mode applies) with strict JSON
 * schema validation, backed by a comprehensive deterministic syllabus synthesis
 * engine for all Odisha & National exams and subject/stream combinations.
 *
 * Every response carries the compliant IT Rules 2026 SGI badge:
 *   "AI-Structured Syllabus · Verify with Official .gov.in Notification"
 */

import { requireCandidateSession } from './onboarding-design.js';

export const V572_SGI_SYLLABUS_BADGE = 'AI-Structured Syllabus · Verify with Official .gov.in Notification';

const NO_STORE_JSON = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE_JSON });
}

function cleanText(raw, maxLen = 140) {
  return String(raw || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function slugifyKey(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'unit';
}

export const STREAM_OPTIONS = [
  { key: 'general', label: 'General / All-Round' },
  { key: 'science_pcm_cbz', label: 'Science (PCM / CBZ)' },
  { key: 'arts_social', label: 'Arts & Social Studies' },
  { key: 'odia_english', label: 'Odia & English Literature' },
  { key: 'computer_reasoning', label: 'Computer & Reasoning' }
];

function normalizeStreamKey(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (/pcm|cbz|sci|math|phys|chem|bio/.test(s)) return 'science_pcm_cbz';
  if (/art|social|hist|polity|geo|econ|humanit/.test(s)) return 'arts_social';
  if (/odia|eng|lang|lit|sahitya/.test(s)) return 'odia_english';
  if (/comp|it|reason|coding|digital|cyber/.test(s)) return 'computer_reasoning';
  return 'general';
}

function streamSupplementalUnit(streamKey, slug) {
  if (streamKey === 'science_pcm_cbz') {
    return {
      key: `${slug}_stream_science`,
      title: 'Science Stream Core (PCM / CBZ — NCERT Class 9–12)',
      weightage: 'High (25%)',
      estimated_hours: 18,
      topics: [
        'Physics: Mechanics, Optics, Electricity & Magnetism',
        'Chemistry: Atomic Structure, Periodic Table, Organic & Acid-Base',
        'Mathematics / Biology: Calculus, Algebra, Cell Biology & Genetics'
      ]
    };
  }
  if (streamKey === 'arts_social') {
    return {
      key: `${slug}_stream_arts`,
      title: 'Arts & Social Studies Stream (History, Geography, Polity & Economics)',
      weightage: 'High (25%)',
      estimated_hours: 16,
      topics: [
        'Ancient, Medieval & Modern Indian History + Odisha Freedom Movement',
        'Physical & Indian Geography: Climate, Monsoon, Soils & Odisha Rivers',
        'Indian Constitution, Panchayati Raj & Odisha Economic Development'
      ]
    };
  }
  if (streamKey === 'odia_english') {
    return {
      key: `${slug}_stream_lang`,
      title: 'Odia & English Advanced Language, Grammar & Literature',
      weightage: 'High (25%)',
      estimated_hours: 14,
      topics: [
        'Odia Sahitya: Sarala Das, Panchasakha, Fakir Mohan & Modern Prose/Poetry',
        'Odia Grammar: Sandhi, Samasa, Karaka, Bibhakti, Alankara & Chhanda',
        'English Prose, Poetry, Literary Devices, Syntax & Academic Comprehension'
      ]
    };
  }
  if (streamKey === 'computer_reasoning') {
    return {
      key: `${slug}_stream_comp`,
      title: 'Computer Science, IT Tools & Analytical Reasoning',
      weightage: 'High (25%)',
      estimated_hours: 14,
      topics: [
        'Operating Systems, MS Office, Excel Formulas, DBMS & SQL Basics',
        'Computer Networks, OSI Model, Cyber Security & Odisha e-Governance',
        'Syllogisms, Seating Arrangement, Coding-Decoding & Data Sufficiency'
      ]
    };
  }
  return null;
}

/**
 * Deterministic, accurate, Odisha & National exam-aware syllabus builder.
 * Every unit has verified subject-specific sub-topics and explicit weightage %.
 */
export function buildDeterministicSyllabus({ trackId, customExam, stream, stage, targetDate, lang }) {
  const examName = cleanText(customExam || trackId || 'OSSC CGLRE', 110) || 'OSSC CGLRE';
  const slug = slugifyKey(examName);
  const low = examName.toLowerCase();
  const streamKey = normalizeStreamKey(stream);
  const stageClean = cleanText(stage || 'Prelims + Mains', 60) || 'Prelims + Mains';
  const targetClean = cleanText(targetDate || '2026–27 Cycle', 40) || '2026–27 Cycle';
  const langClean = cleanText(lang || 'en', 16) || 'en';

  let conductingBody = 'Odisha State Examination Commission';
  let officialPortal = 'https://www.odisha.gov.in';
  let papers = [];

  if (/ltr|leave\s+training\s+reserve/.test(low)) {
    conductingBody = 'Odisha Staff Selection Commission (OSSC) / DSE Odisha';
    officialPortal = 'https://www.ossc.gov.in';
    papers = [
      {
        paper: 'Paper I · Prelims CBT (General Studies, Aptitude & Pedagogy)',
        units: [
          {
            key: `${slug}_gs_odisha`,
            title: 'General Studies & Odisha GK',
            weightage: 'High (25%)',
            estimated_hours: 14,
            topics: ['Indian & Odisha History, Art & Culture', 'Odisha 30 Districts, Rivers & Welfare Schemes', 'Indian Polity, Economy & Everyday Science']
          },
          {
            key: `${slug}_arith_reason`,
            title: 'Arithmetic & Logical Reasoning',
            weightage: 'High (25%)',
            estimated_hours: 14,
            topics: ['Percentage, Ratio, Profit-Loss, SI/CI & Time-Work', 'Number Series, Analogy, Blood Relations & Syllogisms', 'Data Tables, Averages & Speed-Distance']
          },
          {
            key: `${slug}_comp_ped`,
            title: 'Computer Literacy & Current Affairs',
            weightage: 'Medium (20%)',
            estimated_hours: 10,
            topics: ['MS Word, Excel, PowerPoint & Keyboard Shortcuts', 'Internet Protocols, Cyber Safety & Digital Odisha', 'National, International & Odisha Current Events']
          }
        ]
      },
      {
        paper: 'Paper II · Mains Subject Stream & School Pedagogy',
        units: [
          {
            key: `${slug}_pedagogy`,
            title: 'Child Development, School Pedagogy & NEP 2020',
            weightage: 'High (15%)',
            estimated_hours: 12,
            topics: ['Learning Theories (Piaget, Vygotsky, Bruner)', 'Assessment for Learning, Inclusive Education & RTE 2009', 'NEP 2020 5+3+3+4 Curricular Framework']
          },
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_main_subject`,
            title: 'Core Teaching Subject (TGT Arts / PCM / CBZ / Odia)',
            weightage: 'High (15%)',
            estimated_hours: 16,
            topics: ['BSE Odisha & NCERT Class 9–12 Core Concepts', 'Subject-Specific Teaching Methodology & Lesson Planning', 'High-Yield Previous Year LTR / RHT Question Sets']
          }
        ]
      }
    ];
  } else if (/otet|osstet|oavs|b\.?ed|itep|teach/.test(low)) {
    conductingBody = /oavs/.test(low) ? 'Odisha Adarsha Vidyalaya Sangathan (OAVS)' : 'BSE Odisha / Directorate of Secondary Education';
    officialPortal = /oavs/.test(low) ? 'https://oav.edu.in' : 'https://bseodisha.ac.in';
    papers = [
      {
        paper: 'Paper I · Child Development, Pedagogy & Languages',
        units: [
          {
            key: `${slug}_cdp`,
            title: 'Child Development & Pedagogy (CDP)',
            weightage: 'High (25%)',
            estimated_hours: 14,
            topics: ['Growth, Maturation & Developmental Stages (Piaget, Kohlberg, Vygotsky)', 'Motivation, Intelligence Theories & Individual Differences', 'Inclusive Classrooms, CWSN Support & Formative Evaluation']
          },
          {
            key: `${slug}_nep_ped`,
            title: 'NEP 2020, NCF-SE & Classroom Pedagogy',
            weightage: 'High (20%)',
            estimated_hours: 10,
            topics: ['NEP 2020 5+3+3+4 Structure, FLN & NIPUN Bharat', 'Constructivist Lesson Planning & Activity-Based Learning', 'RTE Act 2009 Provisions & School Leadership']
          },
          {
            key: `${slug}_odia_lang`,
            title: 'Odia Language, Grammar & Pedagogy',
            weightage: 'Medium (18%)',
            estimated_hours: 10,
            topics: ['Sandhi, Samasa, Krudanta, Taddhita & Shuddha Banana', 'Odia Prose & Poetry Unseen Comprehension', 'First-Language Acquisition & Odia Teaching Methods']
          },
          {
            key: `${slug}_eng_comp`,
            title: 'English Comprehension & Grammar',
            weightage: 'Medium (17%)',
            estimated_hours: 10,
            topics: ['Unseen Prose/Poem Reading Comprehension & Inference', 'Tenses, Voice, Narration, Subject-Verb Agreement & Prepositions', 'Remedial English Teaching & Vocabulary in Context']
          }
        ]
      },
      {
        paper: 'Paper II · Stream Specialization & Odisha Teaching Aptitude',
        units: [
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_stream_core`,
            title: 'Stream Content (Mathematics & Science / Social Studies)',
            weightage: 'High (20%)',
            estimated_hours: 16,
            topics: ['SCERT Odisha & NCERT Class 6–10 Core Curriculum', 'Pedagogical Content Knowledge & Diagnostic Testing', 'Solved OTET / OSSTET / OAVS Previous 5-Year Papers']
          }
        ]
      }
    ];
  } else if (/ctet|kvs|nvs/.test(low)) {
    conductingBody = /ctet/.test(low) ? 'CBSE (Central Board of Secondary Education)' : (/kvs/.test(low) ? 'Kendriya Vidyalaya Sangathan (KVS)' : 'Navodaya Vidyalaya Samiti (NVS)');
    officialPortal = /ctet/.test(low) ? 'https://ctet.nic.in' : (/kvs/.test(low) ? 'https://kvsangathan.nic.in' : 'https://navodaya.gov.in');
    papers = [
      {
        paper: 'Paper I · Child Pedagogy & Dual Language Proficiency',
        units: [
          {
            key: `${slug}_cdp`,
            title: 'Child Development & Pedagogy (CDP)',
            weightage: 'High (25%)',
            estimated_hours: 14,
            topics: ['Child-Centred & Progressive Education (Piaget, Vygotsky, Kohlberg)', 'Inclusive Education, Learning Disabilities & Gender Sensitisation', 'Assessment for Learning, CCE & NEP 2020 Pedagogical Shifts']
          },
          {
            key: `${slug}_eng_comp`,
            title: 'English Comprehension & Language Pedagogy',
            weightage: 'High (20%)',
            estimated_hours: 10,
            topics: ['Unseen Literary & Discursive Passage Comprehension', 'Grammar Usage, Idioms, Error Detection & Cloze Test', 'LSRW Skills, Multilingualism & Remedial Language Teaching']
          },
          {
            key: `${slug}_lang2`,
            title: 'Language II (Odia / Hindi Grammar & Comprehension)',
            weightage: 'Medium (15%)',
            estimated_hours: 9,
            topics: ['Unseen Comprehension & Inference Questions', 'Applied Grammar, Synonyms/Antonyms & Sentence Correction', 'Second-Language Teaching Principles & TLM Usage']
          }
        ]
      },
      {
        paper: 'Paper II · Core Subject Domain & General Awareness',
        units: [
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_evs_math`,
            title: 'Mathematics, Science / EVS or Social Studies (NCERT)',
            weightage: 'High (25%)',
            estimated_hours: 16,
            topics: ['NCERT Class 3–10 Concept Mastery & Problem Solving', 'Inquiry-Based Teaching, Experiments & Map/Data Literacy', 'CBSE / KVS / NVS Official Past Shift Analysis']
          },
          {
            key: `${slug}_ga_ict`,
            title: 'General Awareness, Reasoning & ICT in Education',
            weightage: 'Medium (15%)',
            estimated_hours: 8,
            topics: ['DIKSHA, SWAYAM, Smart Classroom ICT Tools & Cyber Safety', 'Logical Reasoning, Analogies & Visual Patterns', 'National Education Initiatives & Statutory Bodies']
          }
        ]
      }
    ];
  } else if (/opsc|oas|ocs|civil/.test(low)) {
    conductingBody = 'Odisha Public Service Commission (OPSC)';
    officialPortal = 'https://www.opsc.gov.in';
    papers = [
      {
        paper: 'Prelims GS Paper I · History, Geography, Polity & Odisha Special',
        units: [
          {
            key: `${slug}_odisha_gs`,
            title: 'Odisha History, Geography, Polity & Economy',
            weightage: 'High (25%)',
            estimated_hours: 18,
            topics: ['Kalinga War, Kharavela, Paika Rebellion 1817 & Utkal Sammilani', 'Odisha Physiography, Mahanadi Basin, Minerals & Protected Areas', 'Odisha State Budget, Welfare Schemes & Panchayati Raj']
          },
          {
            key: `${slug}_polity_econ`,
            title: 'Indian Polity, Governance & Economic Development',
            weightage: 'High (22%)',
            estimated_hours: 16,
            topics: ['Fundamental Rights, DPSP, Parliament, Judiciary & Federalism', 'Fiscal Policy, RBI Monetary Tools, Poverty & Sustainable Growth', 'Constitutional Bodies, RTI & Public Policy Reforms']
          },
          {
            key: `${slug}_hist_geo_env`,
            title: 'Indian History, Geography & Environment Ecology',
            weightage: 'High (20%)',
            estimated_hours: 16,
            topics: ['Indus Valley to Modern Freedom Struggle & Social Reforms', 'Indian Monsoon, Drainage Systems, Agriculture & World Geography', 'Biodiversity, Climate Treaties, Similipal & Chilika Ecology']
          }
        ]
      },
      {
        paper: 'Prelims CSAT Paper II & Mains Writing Core',
        units: [
          {
            key: `${slug}_csat`,
            title: 'CSAT Comprehension, Logical Reasoning & Numeracy',
            weightage: 'Medium (18%)',
            estimated_hours: 12,
            topics: ['Reading Comprehension & Logical Inference (33% Qualifying)', 'Basic Numeracy, Data Interpretation & Decision Making', 'Analytical Puzzles, Syllogisms & Time Management']
          },
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_ethics_essay`,
            title: 'Mains Ethics (GS-IV), Essay & Compulsory Odia/English',
            weightage: 'Medium (15%)',
            estimated_hours: 14,
            topics: ['Public Service Integrity, Emotional Intelligence & Case Studies', 'Structured Essay Outlining on Odisha & National Themes', 'Compulsory Odia & English Precis, Translation & Grammar']
          }
        ]
      }
    ];
  } else if (/ossc|cgl/.test(low)) {
    conductingBody = 'Odisha Staff Selection Commission (OSSC)';
    officialPortal = 'https://www.ossc.gov.in';
    papers = [
      {
        paper: 'Prelims CBT · Arithmetic, DI, Reasoning & Computer',
        units: [
          {
            key: `${slug}_arith`,
            title: 'Arithmetic & Quantitative Aptitude (Class 10 Standard)',
            weightage: 'High (25%)',
            estimated_hours: 16,
            topics: ['Percentage, Ratio-Proportion, Mixtures & Partnership', 'Profit-Loss, SI/CI, Time-Work & Time-Speed-Distance', 'Number System, HCF/LCM, Simplification & Mensuration']
          },
          {
            key: `${slug}_di`,
            title: 'Data Interpretation (Tables, Charts & Graphs)',
            weightage: 'High (22%)',
            estimated_hours: 12,
            topics: ['Bar Graphs, Pie Charts, Line Charts & Tabular DI', 'Percentage Growth, Ratio Comparisons & Fast Approximation', 'Multi-Shift OSSC CGLRE DI Speed Sets']
          },
          {
            key: `${slug}_reasoning`,
            title: 'Logical Reasoning & Analytical Ability',
            weightage: 'High (20%)',
            estimated_hours: 12,
            topics: ['Coding-Decoding, Number/Letter Series & Blood Relations', 'Seating Arrangement, Direction Sense & Syllogisms', 'Venn Diagrams, Statement-Conclusion & Non-Verbal Patterns']
          }
        ]
      },
      {
        paper: 'Prelims Awareness & Mains Language / Computer Skill',
        units: [
          {
            key: `${slug}_comp`,
            title: 'Computer & Internet Awareness',
            weightage: 'Medium (18%)',
            estimated_hours: 10,
            topics: ['Computer Architecture, OS, Memory Units & File Systems', 'MS Word, Excel Formulas/Shortcuts & PowerPoint Practicals', 'Networking, Browser Security, Cyber Laws & e-Governance']
          },
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_odia_eng_ca`,
            title: 'Odia & English Grammar + Odisha Current Affairs',
            weightage: 'Medium (15%)',
            estimated_hours: 12,
            topics: ['Odia Sandhi, Samasa, Rudhi, Prabad & Precis Writing', 'English Comprehension, Error Spotting, Active/Passive & Idioms', 'Last 12-Month Odisha Budget, Awards & National Schemes']
          }
        ]
      }
    ];
  } else if (/osssc|ri\b|ari\b|amin|forest|peo|icds|sfs|livestock/.test(low)) {
    conductingBody = 'Odisha Sub-Ordinate Staff Selection Commission (OSSSC)';
    officialPortal = 'https://www.osssc.gov.in';
    papers = [
      {
        paper: 'Paper I · Mathematics, Reasoning & Odisha GK',
        units: [
          {
            key: `${slug}_math`,
            title: 'Mathematics (Class 10 Standard)',
            weightage: 'High (24%)',
            estimated_hours: 15,
            topics: ['Fractions, Decimals, Percentage, Ratio & Unitary Method', 'Profit-Loss, Simple/Compound Interest & Mensuration (2D/3D)', 'Linear Equations, Averages & Speed-Time Problems']
          },
          {
            key: `${slug}_odisha_gk`,
            title: 'Odisha GK, Geography & General Studies',
            weightage: 'High (22%)',
            estimated_hours: 14,
            topics: ['Odisha 30 Districts, 314 Blocks, Rivers, Dams & National Parks', 'Odisha History, Temples, Classical Dance & Personalities', 'Indian Constitution Basics, General Science & Odisha Schemes']
          },
          {
            key: `${slug}_reasoning`,
            title: 'Logical Reasoning & Mental Ability',
            weightage: 'Medium (14%)',
            estimated_hours: 9,
            topics: ['Analogy, Odd-One-Out, Series & Coding-Decoding', 'Direction Sense, Blood Relations & Ranking', 'Mirror Images, Embedded Figures & Cube/Dice']
          }
        ]
      },
      {
        paper: 'Paper II · Odia Language, English & Computer Fundamentals',
        units: [
          {
            key: `${slug}_odia`,
            title: 'Odia Grammar & Comprehension',
            weightage: 'High (20%)',
            estimated_hours: 11,
            topics: ['Sandhi, Samasa, Bibhakti, Karaka & Transformation of Sentences', 'Antonyms, Synonyms, Rudhi-Lokabani & Spelling Correction', 'Unseen Odia Passage Comprehension']
          },
          {
            key: `${slug}_eng`,
            title: 'English Grammar & Comprehension',
            weightage: 'Medium (12%)',
            estimated_hours: 9,
            topics: ['Tenses, Articles, Prepositions & Subject-Verb Agreement', 'Active-Passive Voice, Direct-Indirect Speech & Vocabulary', 'Short Passage Reading & Error Identification']
          },
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_comp`,
            title: 'Computer Fundamentals & Practical Skills',
            weightage: 'Medium (8%)',
            estimated_hours: 8,
            topics: ['Windows OS, MS Office (Word, Excel, PowerPoint) & Shortcuts', 'Internet, Email Etiquette & Cyber Hygiene', 'OSSSC Practical Skill Test Readiness']
          }
        ]
      }
    ];
  } else if (/ssb|lecturer|ugc\s*net|csir\s*net|net\b/.test(low)) {
    conductingBody = /ssb/.test(low) ? 'State Selection Board (SSB), Higher Education Odisha' : 'National Testing Agency (NTA / UGC NET)';
    officialPortal = /ssb/.test(low) ? 'https://ssbodisha.ac.in' : 'https://ugcnet.nta.ac.in';
    papers = [
      {
        paper: 'Paper I · Teaching, Research Aptitude & Analytical Reasoning',
        units: [
          {
            key: `${slug}_teach_res`,
            title: 'Teaching & Research Aptitude',
            weightage: 'High (25%)',
            estimated_hours: 14,
            topics: ['Learner Characteristics, Bloom Taxonomy & Evaluation Systems', 'Research Methods, Sampling, Hypothesis Testing & Ethics', 'ICT in Higher Education, SWAYAM & NEP 2020 Higher Ed Reforms']
          },
          {
            key: `${slug}_comp_di`,
            title: 'Reading Comprehension, Logical Reasoning & DI',
            weightage: 'Medium (20%)',
            estimated_hours: 11,
            topics: ['Academic Passage Inference & Critical Reasoning', 'Indian Logic (Pramanas, Hetvabhasa) & Syllogisms', 'Data Interpretation Tables, Percentages & Ratios']
          }
        ]
      },
      {
        paper: 'Paper II · Core PG Subject Discipline & PYQ Mastery',
        units: [
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_pg_core1`,
            title: 'PG Subject Foundations & Theoretical Frameworks',
            weightage: 'High (30%)',
            estimated_hours: 20,
            topics: ['Classical & Contemporary Discipline Theories', 'Core Models, Methodologies & Standard Reference Texts', 'Concept Mapping for Assertion-Reason MCQs']
          },
          {
            key: `${slug}_pg_core2`,
            title: 'Applied Subject Units & Last 10-Year PYQ Synthesis',
            weightage: 'High (25%)',
            estimated_hours: 18,
            topics: ['High-Frequency UGC NET / SSB Odisha Repeated Themes', 'Chronology, Thinkers/Authors & Match-the-Following Drills', 'Timed 100-Question Subject Mock Calibration']
          }
        ]
      }
    ];
  } else {
    conductingBody = /ssc|rrb|ibps|sbi|upsc/.test(low)
      ? (/rrb|rail/.test(low) ? 'Railway Recruitment Board (RRB)' : (/ibps|sbi|bank/.test(low) ? 'IBPS / SBI' : (/upsc/.test(low) ? 'UPSC' : 'Staff Selection Commission (SSC)')))
      : 'Official Examination Authority';
    officialPortal = /ssc/.test(low) ? 'https://ssc.gov.in' : (/rrb|rail/.test(low) ? 'https://www.rrbcdg.gov.in' : (/ibps|sbi|bank/.test(low) ? 'https://www.ibps.in' : 'https://www.odisha.gov.in'));
    papers = [
      {
        paper: `Paper I · ${examName} Core Quantitative & Reasoning Foundations`,
        units: [
          {
            key: `${slug}_quant`,
            title: 'Quantitative Aptitude & Data Analysis',
            weightage: 'High (25%)',
            estimated_hours: 15,
            topics: ['Percentage, Ratio, Profit-Loss, SI/CI & Averages', 'Time-Work, Time-Speed-Distance & Mensuration', 'Data Interpretation Charts & Speed Calculation']
          },
          {
            key: `${slug}_reasoning`,
            title: 'General Intelligence & Logical Reasoning',
            weightage: 'High (22%)',
            estimated_hours: 12,
            topics: ['Number/Alpha Series, Analogy & Classification', 'Syllogism, Blood Relations, Seating & Puzzles', 'Non-Verbal Mirror/Paper-Folding & Pattern Completion']
          }
        ]
      },
      {
        paper: `Paper II · Language, General Studies & Domain Stream (${stageClean})`,
        units: [
          {
            key: `${slug}_eng`,
            title: 'English Comprehension & Applied Grammar',
            weightage: 'Medium (18%)',
            estimated_hours: 10,
            topics: ['Reading Comprehension, Cloze Test & Para-Jumbles', 'Error Spotting, Tenses, Voice & Direct-Indirect Speech', 'Synonyms, Antonyms, Idioms & One-Word Substitutions']
          },
          {
            key: `${slug}_gs_gk`,
            title: 'General Studies, Odisha & National GK',
            weightage: 'Medium (18%)',
            estimated_hours: 12,
            topics: ['Indian Polity, History, Geography & Everyday Science', 'Odisha Static GK, Culture & Welfare Schemes', 'Union/State Budget Highlights & National Current Events']
          },
          streamSupplementalUnit(streamKey, slug) || {
            key: `${slug}_comp`,
            title: 'Computer Knowledge & Exam-Day Strategy',
            weightage: 'Medium (17%)',
            estimated_hours: 9,
            topics: ['MS Office, OS Fundamentals, Shortcuts & Networking', 'Cyber Security Basics & Digital Governance Portals', 'Previous 5-Year Solved Papers & Error-Log Revision']
          }
        ]
      }
    ];
  }

  const allUnits = [];
  papers.forEach((pp) => {
    (pp.units || []).forEach((u) => allUnits.push(u));
  });

  const roadmapTasks = allUnits.slice(0, 4).map((u, idx) => ({
    id: `ai_syl_rt_${slug}_${idx + 1}`,
    title_en: `Study ${u.title} (${u.topics[0] || 'Core Unit'})`,
    title_or: `${u.title} ଅଧ୍ୟୟନ (${u.topics[0] || 'ମୁଖ୍ୟ ଅଧ୍ୟାୟ'})`,
    duration: idx === 0 ? '45 min' : (idx === 1 ? '35 min' : '25 min'),
    tag: idx === 0 ? 'Foundation' : (idx === 1 ? 'PYQ Drill' : (idx === 2 ? 'Revision' : 'Practice')),
    href: '/study-library/',
    done: false
  }));

  return {
    slug,
    exam_name: examName,
    stream: streamKey,
    stage: stageClean,
    target_date: targetClean,
    lang: langClean,
    conducting_body: conductingBody,
    official_portal: officialPortal,
    papers,
    unit_count: allUnits.length,
    roadmap_tasks: roadmapTasks,
    sgi_badge: V572_SGI_SYLLABUS_BADGE,
    provider: 'deterministic-curated',
    generated_at: new Date().toISOString()
  };
}

/**
 * Strict schema validator for Workers AI JSON syllabus output.
 * Rejects hallucinated/empty structures or mismatched generic Current Affairs text on non-CA units.
 */
export function validateSyllabusPayload(candidate, fallback) {
  if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.papers) || !candidate.papers.length) {
    return null;
  }
  const cleanPapers = [];
  let totalUnits = 0;
  for (let pIdx = 0; pIdx < candidate.papers.length && pIdx < 4; pIdx++) {
    const rawP = candidate.papers[pIdx];
    const pName = cleanText(rawP && rawP.paper, 110);
    const rawUnits = Array.isArray(rawP && rawP.units) ? rawP.units : [];
    const cleanUnits = [];
    for (let uIdx = 0; uIdx < rawUnits.length && uIdx < 6; uIdx++) {
      const ru = rawUnits[uIdx];
      const uTitle = cleanText(ru && ru.title, 100);
      if (!uTitle || uTitle.length < 4) continue;
      const rawTopics = Array.isArray(ru && ru.topics)
        ? ru.topics.map((t) => cleanText(t, 120)).filter((t) => t.length >= 4)
        : [];
      if (rawTopics.length < 2) continue;
      // Guard against mismatched Current Affairs copy pasted on language/math/pedagogy units
      const isNonCaSubject = /english|odia|grammar|comprehension|pedagogy|cdp|quant|math|arithmetic|science|computer/i.test(uTitle);
      const hasMismatchedCa = rawTopics.some((t) => /last\s+12[\s-]?month.*digest/i.test(t));
      if (isNonCaSubject && hasMismatchedCa) continue;

      let weightage = cleanText(ru && ru.weightage, 36) || 'Medium (20%)';
      if (!/%/.test(weightage)) weightage = `${weightage} (20%)`;
      const estHrs = Math.max(4, Math.min(40, Number(ru && ru.estimated_hours) || 12));
      cleanUnits.push({
        key: slugifyKey((ru && ru.key) || `${fallback.slug}_p${pIdx + 1}_u${uIdx + 1}`),
        title: uTitle,
        weightage,
        estimated_hours: estHrs,
        topics: rawTopics.slice(0, 4)
      });
      totalUnits++;
    }
    if (pName && cleanUnits.length) {
      cleanPapers.push({ paper: pName, units: cleanUnits });
    }
  }
  if (!cleanPapers.length || totalUnits < 3) return null;

  const allUnits = cleanPapers.flatMap((p) => p.units);
  const roadmapTasks = allUnits.slice(0, 4).map((u, idx) => ({
    id: `ai_syl_rt_${fallback.slug}_${idx + 1}`,
    title_en: `Study ${u.title} (${u.topics[0] || 'Core Unit'})`,
    title_or: `${u.title} ଅଧ୍ୟୟନ (${u.topics[0] || 'ମୁଖ୍ୟ ଅଧ୍ୟାୟ'})`,
    duration: idx === 0 ? '45 min' : (idx === 1 ? '35 min' : '25 min'),
    tag: idx === 0 ? 'Foundation' : (idx === 1 ? 'PYQ Drill' : (idx === 2 ? 'Revision' : 'Practice')),
    href: '/study-library/',
    done: false
  }));

  return Object.assign({}, fallback, {
    papers: cleanPapers,
    unit_count: totalUnits,
    roadmap_tasks: roadmapTasks,
    sgi_badge: V572_SGI_SYLLABUS_BADGE,
    provider: 'cloudflare-workers-ai',
    generated_at: new Date().toISOString()
  });
}

function extractJsonObject(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) return null;
  const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : txt;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) return null;
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  }
}

async function tryWorkersAiSyllabus(env, params, fallback) {
  if (!env || !env.AI || typeof env.AI.run !== 'function') return null;
  const prompt = [
    'You are an official Indian & Odisha public examination syllabus architect.',
    `Generate a strictly accurate, exam-aligned syllabus JSON for:`,
    `- Exam: ${fallback.exam_name}`,
    `- Subject / Stream: ${fallback.stream}`,
    `- Stage: ${fallback.stage}`,
    `- Target Exam Window: ${fallback.target_date}`,
    `- Language Preference: ${fallback.lang}`,
    'Return ONLY valid JSON matching this exact schema (no markdown commentary):',
    '{"papers":[{"paper":"Paper I · ...","units":[{"key":"u1","title":"Subject Unit Name","weightage":"High (25%)","estimated_hours":14,"topics":["Accurate Subtopic 1","Accurate Subtopic 2","Accurate Subtopic 3"]}]}]}',
    'Rules: 2 papers, 4 to 6 total units, weightages sum near 100%, every unit MUST have subject-specific sub-topics (never put Current Affairs topics under English, Odia, Math, or CDP).'
  ].join('\n');

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    let aiResp = null;
    try {
      aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: 'Output strict compact JSON only. Never invent fake .gov.in URLs.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 900,
        temperature: 0.2
      });
    } finally {
      clearTimeout(timer);
    }
    const rawOut = typeof aiResp === 'string'
      ? aiResp
      : (aiResp && (aiResp.response || (aiResp.result && aiResp.result.response) || ''));
    const parsed = extractJsonObject(rawOut);
    return validateSyllabusPayload(parsed, fallback);
  } catch {
    return null;
  }
}

export async function handleCandidateGenerateSyllabus(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Cache-Control': 'no-store'
      }
    });
  }
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed. Use POST.' }, 405);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const trackId = cleanText(body && (body.trackId || body.track_id), 110);
  const customExam = cleanText(body && (body.customExam || body.custom_exam), 110);
  const stream = cleanText(body && body.stream, 60) || 'general';
  const stage = cleanText(body && body.stage, 60) || 'Prelims + Mains';
  const targetDate = cleanText(body && (body.targetDate || body.target_date), 40) || '2026–27 Cycle';
  const lang = cleanText(body && body.lang, 16) || 'en';
  const forceAi = Boolean(body && body.forceAi);

  if (!trackId && !customExam) {
    return json({ ok: false, error: 'Provide trackId or customExam to generate a syllabus.' }, 400);
  }

  // Optional DPDP Rules 2025 Minor Safe-Mode check (never blocks unauthenticated public syllabus generation)
  let minorSafeMode = false;
  try {
    if (env && env.DB && typeof requireCandidateSession === 'function') {
      const sess = await requireCandidateSession(request, env);
      if (sess && sess.ok && sess.candidateId) {
        const prefRow = await env.DB.prepare('SELECT age_years FROM candidate_preferences WHERE candidate_id = ? LIMIT 1').bind(sess.candidateId).first();
        if (prefRow && Number(prefRow.age_years) > 0 && Number(prefRow.age_years) < 18) {
          minorSafeMode = true;
        }
      }
    }
  } catch {}

  const fallback = buildDeterministicSyllabus({ trackId, customExam, stream, stage, targetDate, lang });

  // Use Cloudflare Workers AI for custom exams or explicit regenerate requests when env.AI is available & not minor-safe-mode
  let result = fallback;
  const shouldUseAi = !minorSafeMode && Boolean(env && env.AI) && (forceAi || Boolean(customExam));
  if (shouldUseAi) {
    const aiResult = await tryWorkersAiSyllabus(env, { trackId, customExam, stream, stage, targetDate, lang }, fallback);
    if (aiResult) result = aiResult;
  }

  return json({
    ok: true,
    minor_safe_mode: minorSafeMode,
    syllabus: result
  }, 200);
}

export async function onRequestPost(context) {
  return handleCandidateGenerateSyllabus(context.request, context.env);
}

export async function onRequestOptions(context) {
  return handleCandidateGenerateSyllabus(context.request, context.env);
}

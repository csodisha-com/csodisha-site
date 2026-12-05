#!/usr/bin/env node
/**
 * v466 page generator — emits the zero-build static shells for the Jobs hub, Utilities hub,
 * and the 4 Study Library sub-pages using the shared header/footer chrome templates.
 * Run: node scripts/build-v466-pages.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '20261205v590';
const header = fs.readFileSync(path.join(ROOT, 'scripts/templates/v466-chrome-header.part'), 'utf8');

function dedupeFooterHtml(rawHtml) {
  const seenGlobalHrefs = new Set();
  return String(rawHtml || '').replace(/<div class="cso-footer-col">([\s\S]*?)<\/div>/g, (block, inner) => {
    const seenColLabels = new Set();
    const cleaned = inner.replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*/gi, (tag, href, label) => {
      const hKey = String(href || '').trim().toLowerCase().replace(/\/+$/, '') || '/';
      const lKey = String(label || '').replace(/<[^>]+>/g, '').trim().toLowerCase();
      if (seenGlobalHrefs.has(hKey) || seenColLabels.has(lKey)) return '';
      seenGlobalHrefs.add(hKey);
      seenColLabels.add(lKey);
      return tag;
    });
    return `<div class="cso-footer-col">${cleaned}</div>`;
  });
}

const footer = dedupeFooterHtml(
  fs.readFileSync(path.join(ROOT, 'scripts/templates/v466-chrome-footer.part'), 'utf8')
    .replace(/cso-candidate-cache-v\d+/g, 'cso-candidate-cache-v590')
);

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function page({ title, desc, canonical, bodyAttrs, css = [], scripts = [], main, jsonLd }) {
  const cssLinks = [
    '/assets/css/cso-themes.css', '/assets/style.css', '/assets/css/portal-shell.css',
    '/assets/css/semantic-search.css', '/assets/css/cso-v466.css', ...css
  ].map((h) => `  <link rel="stylesheet" href="${h}?v=${V}">`).join('\n');
  const jsList = [
    '/assets/js/semantic-search.js', ...scripts, '/assets/cso-auth-client.js', '/assets/shared-header.js', '/assets/js/cso-nav-v466.js'
  ].map((s) => `  <script src="${s}?v=${V}" defer></script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
  <meta name="theme-color" content="#0f172a">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${canonical}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=${V}">
  <link rel="icon" href="/assets/img/favicon-32x32.png?v=${V}" type="image/png" sizes="32x32">
  <link rel="icon" href="/favicon.ico?v=${V}" sizes="any">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v=${V}">
${cssLinks}
${jsList}
${jsonLd ? `  <script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n  </script>\n` : ''}</head>
<body ${bodyAttrs}>
${header.trimEnd()}
${main}
${footer.trimEnd()}
</body>
</html>
`;
}

function write(rel, html) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, html);
  console.log('wrote', rel);
}

// ---------------- 7 Dedicated Jobs Category Routes (/jobs/ + 6 categories) ----------------
const JOB_CATEGORIES = [
  { slug: '', rel: 'jobs/index.html', path: '/jobs/', label: 'All Jobs', h1: 'Jobs & Recruitment Drives', title: 'Jobs & Recruitment Drives in Odisha | Common Sense Odisha', desc: 'Verified Odisha Govt, Central Govt, teaching, district walk-in, private and apprenticeship openings with official notification PDFs.' },
  { slug: 'teaching', rel: 'jobs/teaching/index.html', path: '/jobs/teaching/', label: 'Teaching', h1: 'Teaching Jobs in Odisha', title: 'Teaching Jobs in Odisha (OAVS, JNV, Guest Faculty, PGT/TGT) | Common Sense Odisha', desc: 'Verified Odisha and Central teaching vacancies: school teachers, college guest faculty, ITEP, OAVS, KVS, NVS and university posts.' },
  { slug: 'odisha-govt', rel: 'jobs/odisha-govt/index.html', path: '/jobs/odisha-govt/', label: 'Odisha Govt', h1: 'Odisha Govt Jobs', title: 'Odisha Govt Jobs (OPSC, OSSC, OSSSC, Police & Departments) | Common Sense Odisha', desc: 'Verified Government of Odisha recruitment notifications across OPSC, OSSC, OSSSC, Health, Higher Education and State Departments.' },
  { slug: 'central-govt', rel: 'jobs/central-govt/index.html', path: '/jobs/central-govt/', label: 'Central Govt', h1: 'Central Govt Jobs', title: 'Central Govt Jobs (UPSC, SSC, Railways, Banking, NVS/KVS) | Common Sense Odisha', desc: 'Verified Central Government recruitments for Odisha candidates across UPSC, SSC, RRB, IBPS, NVS, KVS and Central PSUs.' },
  { slug: 'district-walkin', rel: 'jobs/district-walkin/index.html', path: '/jobs/district-walkin/', label: 'District Walk-in', h1: 'District Walk-in Interviews (30 Districts)', title: 'Odisha District Walk-in Interviews & Collectorate Jobs | Common Sense Odisha', desc: 'Verified district-level walk-in interviews, NHM, Collectorate, university and block-level contractual openings across all 30 Odisha districts.' },
  { slug: 'private', rel: 'jobs/private/index.html', path: '/jobs/private/', label: 'Private', h1: 'Private Sector Jobs in Odisha', title: 'Verified Private Sector Jobs in Odisha (Direct Company Portals) | Common Sense Odisha', desc: 'Direct company career-portal openings for Odisha freshers and experienced graduates — zero placement fee advisory.' },
  { slug: 'apprenticeships', rel: 'jobs/apprenticeships/index.html', path: '/jobs/apprenticeships/', label: 'Apprenticeships', h1: 'Apprenticeships (NAPS / NATS)', title: 'Odisha & Central Apprenticeships (NAPS / NATS) | Common Sense Odisha', desc: 'Verified NAPS and NATS trade, technician and graduate apprenticeship openings with monthly stipend details.' }
];

for (const cat of JOB_CATEGORIES) {
  const navLinks = JOB_CATEGORIES.map((c) => {
    const active = c.slug === cat.slug;
    return `      <a class="jv-cat${active ? ' is-active' : ''}" href="${c.path}"${active ? ' aria-current="page"' : ''}>${esc(c.label)}</a>`;
  }).join('\n');
  const portalFallback = cat.slug ? '' : `

  <section id="cso-jobs-portal-root" class="cso-jobs-portal-root" aria-label="Live Jobs Publishing Portal" hidden>
    <div class="jp-root">
      <section class="jp-hero jp-hero--compact" aria-label="Verified Jobs &amp; Recruitment Notifications">
        <div class="jp-hero-top">
          <div class="jp-hero-copy">
            <h2 class="jp-hero-title">Verified Jobs &amp; Recruitment Notifications</h2>
            <p class="jp-hero-sub">Official Odisha State, Central, private and apprenticeship openings.</p>
          </div>
        </div>
      </section>
      <div class="cso-portal-skeleton" aria-busy="true" aria-label="Loading live recruitment data">
        <div class="cso-skel-bar"></div>
        <div class="cso-skel-grid"><div class="cso-skel-card"></div><div class="cso-skel-card"></div></div>
      </div>
    </div>
  </section>`;

  const jobsMain = `<div id="jobs-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-jobs-v466-root" class="jv-root" aria-label="${esc(cat.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(cat.h1)}</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="jv-row2" aria-label="Jobs categories">
      <div class="jv-row2-cats">
${navLinks}
      </div>
    </nav>
    <div class="jv-grid" aria-busy="true"></div>
  </section>${portalFallback}
</main>
</div>`;

  const bodyAttrs = cat.slug
    ? `class="cso-portal-page" data-cso-portal="jobs" data-cso-jobs-cat="${cat.slug}"`
    : 'class="cso-portal-page" data-cso-portal="jobs"';

  write(cat.rel, page({
    title: cat.title,
    desc: cat.desc,
    canonical: `https://csodisha.com${cat.path}`,
    bodyAttrs,
    css: cat.slug ? [] : ['/assets/css/jobs-portal.css'],
    scripts: cat.slug
      ? ['/assets/js/jobs-v466.js']
      : ['/assets/js/article-mini-quiz.js', '/assets/js/jobs-portal.js', '/assets/js/jobs-v466.js'],
    main: jobsMain,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${cat.h1} — Common Sense Odisha`, url: `https://csodisha.com${cat.path}`, isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
  }));
}

// ---------------- 5 Dedicated Exam Updates Routes (/exam-updates/ + 4 categories) ----------------
const EXAM_UPDATE_CATEGORIES = [
  { slug: '', rel: 'exam-updates/index.html', path: '/exam-updates/', label: 'All Updates', h1: 'Exam Updates, Admit Cards & Results', title: 'Exam Updates, Admit Cards, Answer Keys & Results | Common Sense Odisha', desc: 'Verified Odisha and Central exam dates, admit cards, official answer keys and results across OPSC, OSSC, OSSSC, BSE Odisha, CHSE and NTA.' },
  { slug: 'exam-dates', rel: 'exam-updates/exam-dates/index.html', path: '/exam-updates/exam-dates/', label: 'Exam Dates', h1: 'Odisha & Central Exam Dates', title: 'Odisha & Central Exam Dates & Schedules | Common Sense Odisha', desc: 'Verified exam calendars, prelims/mains timetables and revised exam dates for OPSC, OSSC, OSSSC, OTET, OSSTET and Central exams.' },
  { slug: 'admit-cards', rel: 'exam-updates/admit-cards/index.html', path: '/exam-updates/admit-cards/', label: 'Admit Cards', h1: 'Admit Cards & Hall Tickets', title: 'Admit Cards & Hall Tickets | Common Sense Odisha', desc: 'Official admit card download links, exam city slips and shift instructions for Odisha State and Central competitive exams.' },
  { slug: 'answer-keys', rel: 'exam-updates/answer-keys/index.html', path: '/exam-updates/answer-keys/', label: 'Answer Keys', h1: 'Official Answer Keys & Objections', title: 'Official Answer Keys & Objection Windows | Common Sense Odisha', desc: 'Provisional and final answer keys, response sheets and objection filing portals for Odisha and Central exams.' },
  { slug: 'results', rel: 'exam-updates/results/index.html', path: '/exam-updates/results/', label: 'Results', h1: 'Exam Results, Cut-offs & Merit Lists', title: 'Exam Results, Cut-offs & Merit Lists | Common Sense Odisha', desc: 'Verified Odisha and Central exam results, shortlist PDFs, cut-off marks and document verification schedules.' }
];

for (const ecat of EXAM_UPDATE_CATEGORIES) {
  const eNavLinks = EXAM_UPDATE_CATEGORIES.map((c) => {
    const active = c.slug === ecat.slug;
    return `      <a class="jv-cat${active ? ' is-active' : ''}" href="${c.path}"${active ? ' aria-current="page"' : ''}>${esc(c.label)}</a>`;
  }).join('\n');

  const examMain = `<div id="exam-updates-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-exam-updates-root" class="jv-root" aria-label="${esc(ecat.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(ecat.h1)}</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="jv-row2" aria-label="Exam Updates categories">
      <div class="jv-row2-cats">
${eNavLinks}
      </div>
    </nav>
    <div class="jv-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;

  const eBodyAttrs = ecat.slug
    ? `class="cso-portal-page" data-cso-portal="exam-updates" data-cso-exam-cat="${ecat.slug}"`
    : 'class="cso-portal-page" data-cso-portal="exam-updates"';

  write(ecat.rel, page({
    title: ecat.title,
    desc: ecat.desc,
    canonical: `https://csodisha.com${ecat.path}`,
    bodyAttrs: eBodyAttrs,
    css: [],
    scripts: ['/assets/js/exam-updates-v474.js'],
    main: examMain,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${ecat.h1} — Common Sense Odisha`, url: `https://csodisha.com${ecat.path}`, isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
  }));
}

// ---------------- v478 Utilities Ecosystem: utilities/index.html + 24 Standalone Flat .html Pages ----------------
const UTILITY_GROUPS = [
  {
    id: 'geo',
    anchor: 'odisha-atlas',
    title: '🗺️ Odisha Geography, Blocks & PIN',
    sub: 'All 30 Districts, 3 Revenue Divisions, 314 CD Blocks, Odisha PIN ranges & Regional Land Units.',
    js: '/assets/js/utilities-geo-v478.js',
    tools: [
      { slug: 'odisha-atlas', label: '30-District & 314-Block Atlas', icon: '🗺️', h1: 'Odisha 30-District & 314-Block Atlas (PIN & RTO OD-01..OD-35)', desc: 'Cascading Division -> District -> Block/Tehsil explorer for all 30 Odisha districts and 314 blocks with instant 6-digit PIN, city alias (Bhubaneswar, Rourkela, Berhampur) and RTO (OD-01 to OD-35) lookup.', rules: ['Odisha has 3 Revenue Divisions (Central/Cuttack, Northern/Sambalpur, Southern/Berhampur), 30 Districts, 58 Sub-Divisions, 314 CD Blocks, and RTO series OD-01 to OD-35.', 'Search by 6-digit PIN (e.g. 751001), RTO code (e.g. OD-02, OD-14), or city alias (Bhubaneswar -> Khordha, Rourkela -> Sundargarh, Berhampur -> Ganjam).'], faqQ: 'How many blocks and RTO zones are in Odisha?', faqA: 'Odisha has 314 Community Development Blocks across 30 districts, 3 revenue divisions, and vehicle registration RTO codes OD-01 through OD-35.' },
      { slug: 'pincode-finder', label: 'Odisha PIN Code Finder', icon: '📮', h1: 'Odisha PIN Code Finder (751xxx – 770xxx)', desc: 'Instant Odisha postal PIN code lookup by 6-digit PIN, city alias, RTO code, district, HQ or block with ?pin= deep linking.', rules: ['Odisha PIN codes start with 751 (Khordha/Bhubaneswar) through 770 (Sundargarh/Rourkela).', 'Always cross-check your exact post office PIN before submitting OTR, passport or scholarship forms.'], faqQ: 'What is the PIN code range for Odisha?', faqA: 'Odisha postal PIN codes span 751001 to 770076 across all 30 districts.' },
      { slug: 'odisha-land-converter', label: 'Odisha Land Unit Converter', icon: '📐', h1: 'Odisha Land Unit Converter (Decimal, Acre, Guntha, Mana, Bigha)', desc: 'Two-way Odisha Land Converter across Decimal, Acre, Guntha (40/Acre), Mana (4/Acre), Bigha, Hectare, Sq. Ft (435.6/Decimal) and Sq. Meter with Khordha settlement scale toggle.', rules: ['Standard Odisha Revenue scale uses 1 Acre = 100 Decimals = 40 Guntha = 4 Mana (1 Decimal = 435.60 sq ft; 1 Mana = 25 Decimals).', 'Khordha & Bhubaneswar settlement records historically use 1 Acre = 1,000 Decimals = 55 Guntha — verify the scale printed on your Bhulekh ROR Patta.'], faqQ: 'How many Guntha, Mana and Sq. Ft make 1 Acre in Odisha?', faqA: 'In Standard Odisha revenue scale, 1 Acre equals 100 Decimals, 40 Guntha, 4 Mana, and 43,560 Sq. Ft (435.6 Sq. Ft per Decimal).' }
    ]
  },
  {
    id: 'media',
    anchor: 'photo-resizer',
    title: '🖼️ Photo, PDF, Media & Resume Studio',
    sub: '100% on-device client-side studio — zero file uploads to any server, with seamless sessionStorage photo handoff.',
    js: '/assets/js/utilities-media-v478.js',
    tools: [
      { slug: 'photo-resizer', label: 'Exam Photo & Signature Resizer', icon: '🖼️', h1: 'Exam Photo & Signature Resizer (OSSSC / OPSC / OSSC / SSC)', desc: 'Resize passport photos & clean signatures to exact pixel and KB targets with automatic Min-KB Floor Guard (10/20 KB) and Name & Date stamp.', rules: ['OPSC, OSSC and OSSSC reject photos smaller than 20 KB or signatures smaller than 10 KB — our automatic Min-KB Floor Guard prevents under-size rejections.', 'Use plain white paper and black/blue ink for signatures, and a light neutral background for photos.'], faqQ: 'Are my photos uploaded to any server?', faqA: 'No. Every resize, signature cleanup, and stamp runs 100% inside your browser canvas with zero uploads.' },
      { slug: 'passport-photo-sheet', label: 'Passport Photo Print Sheet', icon: '🪪', h1: 'Passport Photo Print Sheet (4×6 & A4 — 6/8/12 Copies)', desc: 'Arrange 6, 8 or 12 passport photos with crisp cut-guides onto a print-ready 4×6 or A4 sheet directly on your device.', rules: ['Choose 4×6 (6 or 8 copies) for studio photo paper, or A4 (12 copies) for home/CSC color printers.', 'Photos prepared in the Exam Photo Resizer can be handed off automatically via 1-click sessionStorage transfer.'], faqQ: 'What paper size is best for passport photo printing?', faqA: 'A standard 4×6 inch glossy photo sheet holds 6 or 8 passport photos at 300 DPI with clean cutting margins.' },
      { slug: 'pdf-compressor', label: 'PDF Compressor, Split & Merge', icon: '📄', h1: 'Client-Side PDF Compressor, Split & Merge (100/200/500 KB)', desc: 'Compress scanned certificates to 100 KB, 200 KB, 500 KB or 1 MB targets locally for OPSC, OSSC, OSSSC, e-District and OSSP uploads.', rules: ['Most Odisha recruitment and scholarship portals cap individual certificate PDFs at 200 KB or 500 KB.', 'All compression happens locally on your device — never upload Aadhaar or certificates to untrusted cloud compressors.'], faqQ: 'How do I get a scanned certificate under 200 KB?', faqA: 'Select the 200 KB target and add your certificate scan images to generate a crisp, portal-ready PDF locally.' },
      { slug: 'images-to-pdf', label: 'Images to A4 PDF Maker', icon: '📑', h1: 'Images to A4 PDF Certificate Bundle Maker', desc: 'Combine and reorder multiple marksheet or certificate images into a clean A4 PDF locally with zero uploads.', rules: ['Combine front and back of Aadhaar or multi-semester marksheets into a single A4 PDF in the exact order requested by the portal.', 'Use the ↑ and ↓ buttons to reorder pages before clicking Build & Download A4 PDF.'], faqQ: 'Can I reorder pages before generating the PDF?', faqA: 'Yes. Add multiple images and use the ↑ and ↓ controls to arrange pages in exact order.' },
      { slug: 'media-converter', label: 'Image Format & DPI Converter', icon: '🔄', h1: 'Batch Image Format & Dimension Converter (JPG ↔ PNG ↔ WebP)', desc: 'Convert photos and scanned documents between JPG, PNG and WebP with optional width and quality controls 100% locally.', rules: ['Government portals almost always require .jpg (JPEG) rather than .webp or .heic phone photos.', 'White background fill is automatically applied when converting transparent PNGs to JPG.'], faqQ: 'Why do exam portals reject WebP images?', faqA: 'Most Indian recruitment portals validate strict JPEG (.jpg) MIME headers and reject modern WebP files.' },
      { slug: 'document-scanner', label: 'Document & Certificate Scanner', icon: '📷', h1: 'Browser Document & Certificate Scanner (Deskew & Grayscale)', desc: 'Convert phone photos of certificates into crisp grayscale or high-contrast B&W scans and export directly to JPG or A4 PDF.', rules: ['Crisp Grayscale mode removes shadows and yellowing from older HSC/B.Ed certificates while keeping QR codes scannable.', 'Use Rotate 90° to align landscape certificates before exporting to A4 PDF.'], faqQ: 'Does this scanner upload my documents?', faqA: 'No. All image filtering and PDF generation executes 100% locally in your browser.' },
      { slug: 'resume-maker', label: 'Odisha Resume & Biodata Maker', icon: '📝', h1: 'Odisha Resume & Teaching Biodata Maker (A4 PDF)', desc: 'Build ATS Fresher resumes, Odisha Walk-in / Guest Faculty biodata, or Experienced CVs with localStorage auto-save, photo import and A4 print export.', rules: ['Choose Odisha Govt / Teaching Biodata for college guest faculty, JNV/OAVS walk-ins and district contractual interviews.', 'Click "Clear Personal Data" anytime when using a shared cyber cafe or library computer.'], faqQ: 'How do I save my resume as a PDF?', faqA: 'Click "Export / Save A4 PDF (Print)" and choose "Save as PDF" in your browser print dialog.' }
    ]
  },
  {
    id: 'calc',
    anchor: 'age-calculator',
    title: '🧮 Age, Marks, CGPA & Pay Calculators',
    sub: 'Exact Odisha recruitment age cutoff, negative marking, BPUT/Utkal CGPA, ORSP 2017 pay, PET, Odia typing & DISCOM solar tools.',
    js: '/assets/js/utilities-calc-v478.js',
    tools: [
      { slug: 'age-calculator', label: 'Age-on-Cutoff Calculator', icon: '🎂', h1: 'Odisha Exam Age-on-Cutoff Calculator (Active Job Presets)', desc: 'Calculate exact age on active OPSC, OSSC, OSSSC, Police & OAVS job cutoff dates with ?cutoff=&dob= deep links and Odisha SEBC, SC/ST, Women & PwD relaxations.', rules: ['Odisha State Govt grants +5 years upper age relaxation for SC, ST, SEBC and all Women candidates, and +10 to +15 years for PwD (>=40%).', 'Use live active-job cutoff presets or share exact checks via ?cutoff=YYYY-MM-DD&dob=YYYY-MM-DD deep links.'], faqQ: 'Do women and SEBC candidates get age relaxation in Odisha Govt jobs?', faqA: 'Yes. Odisha State Govt rules provide 5 years upper age relaxation for SC, ST, SEBC and Women candidates (Central OBC/SEBC is +3 years), and +10/+13/+15 years for PwD.' },
      { slug: 'negative-marking-calculator', label: 'Negative Marking Simulator', icon: '🎯', h1: 'Exam Negative Marking Score Simulator (-0.25 / -0.33 / -0.50)', desc: 'Simulate exact net score, accuracy and penalty deductions for OPSC, OSSC, OSSSC, SSC, RRB, IBPS and zero-negative TET exams.', rules: ['OSSC and OSSSC typically deduct 0.25 (1/4th) marks per wrong answer; OPSC OAS Prelims deducts 1/3rd.', 'OTET, OSSTET and CTET carry zero negative marking — never leave questions blank in TET exams.'], faqQ: 'What is the negative marking in OSSC and OSSSC exams?', faqA: 'Most OSSC and OSSSC CBT exams apply a 0.25 (one-fourth) mark deduction for each incorrect answer.' },
      { slug: 'cgpa-percentage-converter', label: 'CGPA to Percentage Converter', icon: '🎓', h1: 'Odisha CGPA & Grade Converter (BSE A1–F / CHSE / CBSE / BPUT / Utkal)', desc: 'Convert CGPA, SGPA and Grades to exact percentage using official BSE Odisha (A1–F), CHSE (+2), CBSE (×9.5), and BPUT / Utkal / Sambalpur / Ravenshaw formulas.', rules: ['BPUT, Utkal, Sambalpur and Odisha State CBCS universities convert CGPA using (CGPA - 0.5) × 10; Ravenshaw / select honours norms use CGPA × 10; CBSE uses CGPA × 9.5.', 'BSE Odisha HSC grades span A1 (90–100%), A2 (80–89%), B1 (70–79%), B2 (60–69%), C (50–59%), D (40–49%), E (33–39%), and F (<33%).'], faqQ: 'What is the official BPUT, Utkal University and BSE Odisha conversion formula?', faqA: 'BPUT and Odisha CBCS universities use (CGPA - 0.5) × 10, CBSE uses CGPA × 9.5, and BSE Odisha maps HSC percentage directly to A1–F grades.' },
      { slug: 'odisha-salary-calculator', label: 'Odisha ORSP Salary Calculator', icon: '💰', h1: 'Odisha ORSP 2017 & Central Pay Calculator (63% DA + Arrears)', desc: 'Calculate Odisha ORSP 2017 & Central pay with 63% DA (eff. July 1, 2026), July–Oct 2026 4-month DA Arrears (60% -> 63%), Odisha city HRA slabs, NPS/GPF/PT and 8th CPC illustrative projection.', rules: ['Updated to 63% Dearness Allowance (effective July 1, 2026) with automatic 4-month DA Arrears calculation (July–Oct 2026: 60% -> 63%) and Odisha city HRA slabs (16% BBSR/CTC/RKL/BAM/SBP/Puri vs 12%/8%/4%).', '8th CPC fitment estimates are illustrative projections only until official Government of India and Odisha Finance Department gazette notification.'], faqQ: 'What is the current Odisha & Central DA rate and how are 4-month arrears calculated?', faqA: 'The updated DA rate is 63% (up +3% from 60% effective July 1, 2026), yielding 4 months of DA arrears (Basic × 3% × 4) for July–October 2026.' },
      { slug: 'pet-physical-checker', label: 'Police / Forest PET Checker', icon: '🏃', h1: 'Odisha Police, Forest Guard & Excise PMT / PET Checker', desc: 'Verify minimum Height, Weight, Chest and Running/Walking endurance benchmarks for Odisha Police Constable/SI, OSSSC Forest Guard and Excise.', rules: ['Standard Male UR/SEBC height benchmark is 168 cm (163 cm for SC/ST); Female UR/SEBC is 155 cm (150 cm for SC/ST).', 'OSSSC Forest Guard requires a 25 km walk (Male) or 16 km walk (Female) within 4 hours.'], faqQ: 'What is the minimum height for Odisha Police Constable?', faqA: 'UR/SEBC Male candidates need 168 cm and Female candidates need 155 cm (163 cm / 150 cm for SC/ST).' },
      { slug: 'odia-typing-counter', label: 'Odia Phonetic Typing & Counter', icon: '⌨️', h1: 'Odia Phonetic Typing Pad & Word / Character Counter', desc: 'Convert common Odisha phonetic words into Odia Unicode (ଓଡ଼ିଆ) and track live word count, characters and reading time for essays & descriptive papers.', rules: ['Useful for OPSC/OSSC Odia precis writing, translation practice and checking strict word limits.', 'Counts total words, spaces, Odia Unicode characters (U+0B00–U+0B7F) and estimated reading time in real time.'], faqQ: 'Does this counter work for both Odia and English text?', faqA: 'Yes. It counts words, total characters, and Odia Unicode characters simultaneously.' },
      { slug: 'electricity-solar-calculator', label: 'Odisha Bill & Solar Calculator', icon: '⚡', h1: 'Odisha Electricity Bill & PM Surya Ghar Solar Subsidy Calculator', desc: 'Estimate TPCODL / TPNODL / TPSODL / TPWODL domestic bills plus 1–3 kW PM Surya Ghar rooftop solar subsidy (₹30k/₹60k/₹78k), annual DISCOM savings and payback period.', rules: ['PM Surya Ghar offers ₹30,000 for 1 kW, ₹60,000 for 2 kW, and ₹78,000 max direct subsidy for 3 kW+ residential rooftop solar plants in Odisha.', 'Calculates net installation cost, monthly/annual TPCODL/TPNODL/TPSODL/TPWODL savings, and exact estimated payback period in years.'], faqQ: 'What is the PM Surya Ghar subsidy and payback period in Odisha?', faqA: 'Residential consumers receive ₹30,000 (1 kW), ₹60,000 (2 kW), or ₹78,000 (3 kW+) subsidy, with a typical Odisha DISCOM payback period of 3–4.5 years.' }
    ]
  },
  {
    id: 'portals',
    anchor: 'schemes-finder',
    title: '🏛️ Odisha .gov.in Portals & DBT Helper',
    sub: 'Verified official .gov.in / .nic.in directory, e-District certificate rules, Bank IFSC / NPCI DBT seeding & APAAR / ABC ID checker.',
    js: '/assets/js/utilities-citizen-v478.js',
    tools: [
      { slug: 'govt-portals', label: 'Verified .gov.in Portals Directory', icon: '🏛️', h1: 'Verified Odisha & Central .gov.in Portals Directory', desc: 'D1-backed directory of official Odisha One, ServicePlus, Bhulekh, e-District, SAMS, OSSP, Parivahan, OSWAS, APAAR, DigiLocker, Subhadra & CM-KISAN portals.', rules: ['Official Odisha and Central Government portals strictly end in .gov.in or .nic.in — beware of .com/.in lookalike sites.', 'Never pay unauthorized agents or share Aadhaar OTP outside official HTTPS portals.'], faqQ: 'How can I verify if an Odisha welfare website is official?', faqA: 'Check that the browser address bar uses HTTPS and ends with .odisha.gov.in, .gov.in, or .nic.in.' },
      { slug: 'edistrict-certificate-helper', label: 'e-District Certificate Helper', icon: '📜', h1: 'Odisha e-District Certificate Document & Validity Helper', desc: 'Interactive document checklist and validity rules for Odisha Resident, Income, Caste (SC/ST/OBC/SEBC) and Legal Heir certificates.', rules: ['Income certificates are valid for 1 financial year; SEBC Non-Creamy Layer certificates must be renewed every 3 years.', 'All e-District Odisha certificates carry a scannable QR verification code accepted by OPSC, OSSC, OSSSC and OSSP.'], faqQ: 'How long is an Odisha Income Certificate valid?', faqA: 'An Odisha e-District Annual Income Certificate is valid for one financial year (up to 31 March).' },
      { slug: 'dbt-ifsc-lookup', label: 'DBT, NPCI & IFSC Lookup', icon: '🏦', h1: 'Odisha Bank IFSC Lookup & Aadhaar–NPCI DBT Seeding Guide', desc: 'Search major Odisha bank IFSC/MICR codes (SBI, UCO, PNB, OGB, UGB) and verify Aadhaar–NPCI DBT seeding for Subhadra, CM-KISAN & OSSP.', rules: ['Linking Aadhaar to your bank account is NOT the same as NPCI DBT Mapper Seeding — submit the NPCI Consent Form at your branch.', 'For Subhadra Yojana and OSSP scholarships, a single-holder DBT-enabled account is mandatory.'], faqQ: 'Why did my Subhadra or OSSP DBT payment fail despite Aadhaar linking?', faqA: 'DBT requires active NPCI Mapper seeding on a single-holder account. Check Bank Seeding Status on myaadhaar.uidai.gov.in.' },
      { slug: 'apaar-abc-id-helper', label: 'APAAR / ABC ID & DigiLocker Guide', icon: '🆔', h1: 'APAAR / ABC ID & DigiLocker UDISE+ Match Checker', desc: 'Verify Name and DOB alignment between Aadhaar and School UDISE+ PEN / College records before generating your 12-digit APAAR / ABC ID.', rules: ['Even a single-letter spelling or DOB mismatch between Aadhaar and UDISE+ blocks APAAR ID generation.', 'Generate your ABC / APAAR ID free through DigiLocker or your school/college nodal officer.'], faqQ: 'What causes APAAR ID generation failure?', faqA: 'Most failures occur due to Name or Date of Birth mismatch between Aadhaar and School UDISE+ or University records.' }
    ]
  },
  {
    id: 'calendar',
    anchor: 'calendar-hub',
    title: '📅 Odisha Holiday & Exam Calendar (2026–27)',
    sub: 'D1-backed Odisha Govt Gazetted, Optional, Bank holidays & major exam windows with 1-tap .ics calendar export.',
    js: '/assets/js/utilities-citizen-v478.js',
    tools: [
      { slug: 'calendar', label: 'Odisha Holiday & Exam Calendar (2026–27)', icon: '📅', h1: 'Odisha Holiday & Exam Calendar (2026–27)', desc: 'Filter 2026–27 Odisha State Gazetted, Optional, Bank holidays and major exam windows and export directly to your phone calendar (.ics).', rules: ['Includes Utkal Divas, Pana Sankranti, Raja Sankranti, Ratha Yatra, Nuakhai, Kartika Purnima and major Odisha board/exam windows.', 'Use Export Matching Calendar (.ics) to import into Google Calendar, Apple Calendar or Outlook.'], faqQ: 'Can I import Odisha 2026-27 holidays into Google Calendar?', faqA: 'Yes. Click "Export Matching Calendar (.ics)" and open the downloaded .ics file in Google or Apple Calendar.' }
    ]
  },
  {
    id: 'helplines',
    anchor: 'helplines-hub',
    title: '☎️ Odisha Helplines & Citizen Checklists',
    sub: '1-tap copy/dial emergency & citizen helplines plus localStorage OTR document readiness checklist.',
    js: '/assets/js/utilities-citizen-v478.js',
    tools: [
      { slug: 'helplines', label: 'Odisha Emergency & Citizen Helplines', icon: '☎️', h1: 'Odisha Emergency & Citizen Helplines Directory', desc: '1-tap dial and copy directory for verified Odisha helplines: 112 Emergency, 1930 Cyber Crime, 14545 Farmer, 155333 Citizen Grievance, 104 Health, 108 Ambulance, 181 Women & 1800-345-6770.', rules: ['Dial 1930 immediately within the golden hour if you face any UPI, OTP or fake recruitment payment fraud.', 'Use 112 (Emergency), 108 (Ambulance), 104 (Health), 181 (Women), 14545 (CM-KISAN/Farmer), 155333 (Grievance), and 1800-345-6770 (State Toll-Free Support).'], faqQ: 'Which verified helplines cover emergency, cyber fraud, health and citizen grievance in Odisha?', faqA: 'Call 112 for Emergency, 1930 for Cyber/UPI Fraud, 104/108 for Health/Ambulance, 181 for Women, 14545 for Farmer/CM-KISAN, 155333 for Citizen Grievance, and 1800-345-6770 for State Toll-Free Support.' },
      { slug: 'otr-document-checklist', label: 'OPSC / OSSC / OSSSC OTR Checklist', icon: '✅', h1: 'OPSC / OSSC / OSSSC OTR Document Readiness Checklist', desc: 'Interactive localStorage document readiness tracker for One-Time Registration (OTR) and certificate verification across Odisha recruitment boards.', rules: ['Keep scanned photo (20–100 KB), signature (10–20 KB), 10th Odia pass proof and QR-verified e-District certificates ready before starting OTR.', 'Your progress is saved privately on your own browser with zero account sign-in required.'], faqQ: 'Is my checklist data uploaded anywhere?', faqA: 'No. Your checklist progress stays 100% locally in your browser localStorage.' }
    ]
  }
];

// 1. Build utilities/index.html (Unified 6-Hub Launcher + Live Search across all 24 tools)
const hubCardsHtml = UTILITY_GROUPS.map((g) => {
  const linksHtml = g.tools.map((t) => (
    `          <a class="ut-tool-link" href="/utilities/${t.slug}" data-keywords="${esc(g.title + ' ' + t.label + ' ' + t.desc)}"><span>${t.icon} ${esc(t.label)}</span><span aria-hidden="true">→</span></a>`
  )).join('\n');
  return `      <section id="${g.anchor}" class="ut-hub-card cso-util-hub-card" aria-label="${esc(g.title)}">
        <h2>${esc(g.title)}</h2>
        <p class="ut-hub-sub">${esc(g.sub)}</p>
        <div class="ut-tool-links">
${linksHtml}
        </div>
      </section>`;
}).join('\n');

const utilLauncherMain = `<div id="utilities-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-utilities-launcher" class="jv-root ut-root" aria-label="Citizen and Exam Utilities Hub">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Citizen &amp; Exam Utilities</h1><span id="csoUtilLauncherCount" class="jv-count-pill">24 / 24 tools</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <div class="ut-search-row">
      <label class="cso-sr-only" for="csoUtilLauncherSearch">Filter all 24 utilities</label>
      <input id="csoUtilLauncherSearch" class="ut-search-in" type="search" placeholder="Search all 24 tools (e.g. Photo Resizer, PDF, Age, CGPA, ORSP Salary, Atlas, Land, Solar, IFSC, Resume)…">
      <span class="ut-privacy-badge">🔒 100% On-Device · Zero Uploads</span>
    </div>
    <div class="ut-hub-grid cso-util-hub-grid">
${hubCardsHtml}
    </div>
    <section id="cso-schemes-launcher-bar" class="ut-scheme-banner" aria-label="Interactive Odisha Govt Scheme and Scholarship Eligibility Finder">
      <div class="ut-scheme-banner__info">
        <h2>Interactive Odisha Govt Scheme &amp; Scholarship Eligibility Finder</h2>
        <nav class="ut-scheme-banner__pills" aria-label="Quick scheme category jumps">
          <a class="ut-scheme-pill" href="/schemes/">All Schemes</a>
          <a class="ut-scheme-pill" href="/schemes/?domain=women-welfare">Women &amp; Girls</a>
          <a class="ut-scheme-pill" href="/schemes/scholarship-finder/">Students &amp; Scholarships</a>
          <a class="ut-scheme-pill" href="/schemes/?domain=agriculture-livelihoods">Farmers</a>
          <a class="ut-scheme-pill" href="/schemes/?domain=health-housing-protection">Senior Citizens</a>
        </nav>
      </div>
      <a class="jv-btn jv-btn--primary ut-scheme-banner__cta" href="/schemes/">Open Eligibility Finder →</a>
    </section>
  </section>
</main>
</div>`;

write('utilities/index.html', page({
  title: 'Citizen & Exam Utilities — 24 Free On-Device Tools for Odisha | Common Sense Odisha',
  desc: '24 free, zero-upload citizen and exam utilities for Odisha: 30-District Atlas, Land Converter, Exam Photo & Signature Resizer, PDF Compressor, Resume Maker, Age/CGPA/ORSP Salary Calculators, .gov.in Portals & Calendar.',
  canonical: 'https://csodisha.com/utilities/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="utilities"',
  css: ['/assets/css/utilities-v478.css'],
  scripts: ['/assets/js/utilities-shell-v478.js'],
  main: utilLauncherMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Citizen & Exam Utilities — Common Sense Odisha', url: 'https://csodisha.com/utilities/' }
}));

// 2. Build all 24 Standalone Flat utilities/<tool-slug>.html Pages
for (const g of UTILITY_GROUPS) {
  for (const t of g.tools) {
    const siblingPills = g.tools.map((sib) => {
      const act = sib.slug === t.slug;
      return `        <a class="jv-cat${act ? ' is-active' : ''}" href="/utilities/${sib.slug}"${act ? ' aria-current="page"' : ''}>${sib.icon} ${esc(sib.label)}</a>`;
    }).join('\n');
    const rulesHtml = t.rules.map((r) => `        <li>${esc(r)}</li>`).join('\n');
    const canonical = `https://csodisha.com/utilities/${t.slug}`;

    const toolMain = `<div id="util-tool-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section class="jv-root ut-root" aria-label="${esc(t.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(t.h1)}</h1><span class="ut-privacy-badge">🔒 On-Device · Free</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <div class="ut-sibling-wrap" aria-label="Related tools in this group">
      <a class="jv-cat" href="/utilities/">← All 24 Tools</a>
      <button type="button" class="ut-scroll-btn" data-ut-scroll="prev" aria-label="Scroll tools left">‹</button>
      <nav class="ut-sibling-strip">
${siblingPills}
      </nav>
      <button type="button" class="ut-scroll-btn" data-ut-scroll="next" aria-label="Scroll tools right">›</button>
    </div>
    <section id="cso-util-tool-host" class="ut-workspace" data-util-tool="${t.slug}" aria-label="${esc(t.h1)} workspace"></section>
    <section class="ut-guide-box" aria-label="Official Rules and Common Rejections">
      <h2>Official Rules &amp; Common Rejections</h2>
      <ul class="ut-guide-list">
${rulesHtml}
      </ul>
      <details class="ut-faq-item">
        <summary>${esc(t.faqQ)}</summary>
        <p>${esc(t.faqA)}</p>
      </details>
    </section>
  </section>
</main>
</div>`;

    const jsonLdDual = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: `${t.h1} — Common Sense Odisha`,
          url: canonical,
          description: t.desc,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Any',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
          dateModified: '2026-12-01'
        },
        {
          '@type': 'HowTo',
          name: `How to use ${t.h1}`,
          description: t.desc,
          step: (t.rules || []).map((r, idx) => ({
            '@type': 'HowToStep',
            position: idx + 1,
            name: `Step ${idx + 1}`,
            text: r
          }))
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: t.faqQ,
              acceptedAnswer: { '@type': 'Answer', text: t.faqA }
            }
          ]
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
            { '@type': 'ListItem', position: 2, name: 'Utilities', item: 'https://csodisha.com/utilities/' },
            { '@type': 'ListItem', position: 3, name: t.h1, item: canonical }
          ]
        }
      ]
    };

    write(`utilities/${t.slug}.html`, page({
      title: `${t.h1} | Utilities | Common Sense Odisha`,
      desc: t.desc,
      canonical,
      bodyAttrs: `class="cso-portal-page" data-cso-portal="utilities" data-cso-util-tool="${t.slug}"`,
      css: ['/assets/css/utilities-v478.css'],
      scripts: ['/assets/js/utilities-shell-v478.js', g.js],
      main: toolMain,
      jsonLd: jsonLdDual
    }));
  }
}

// ---------------- v477 Study Library Ecosystem (/study-library/ + 6 curated sections + CSO Vidya Daan) ----------------
const STUDY_V477_PAGES = [
  { key: 'all', rel: 'study-library/index.html', path: '/study-library/', label: 'All Resources', h1: 'Study Library — School & Exam Desk', title: 'Study Library — CSO School Desk (Nursery–12), Notes, GK, CA PDFs, Syllabus & PYQs | Common Sense Odisha', desc: 'Comprehensive Odisha school (Nursery–12 SCERT/BSE/CHSE/NCERT) and competitive exam study library: subject notes, Odisha GK, Current Affairs PDFs, syllabus, PYQs and CSO Vidya Daan.' },
  { key: 'school', rel: 'study-library/school/index.html', path: '/study-library/school/', label: 'School Desk (N–12)', h1: 'CSO School Desk (Nursery–12)', title: 'CSO School Desk (Nursery–12) — SCERT, BSE Odisha, CHSE +2 & NCERT PDFs | Common Sense Odisha', desc: 'NEP 5+3+3+4 school textbooks, chapter notes, bagless worksheets and board sample papers for Nursery to Class 12 across SCERT/BSE Odisha, CHSE (+2) and NCERT/CBSE.' },
  { key: 'notes', rel: 'study-library/notes/index.html', path: '/study-library/notes/', label: 'Subject Notes', h1: 'Subject-Wise Study Notes', title: 'Subject-Wise Study Notes — Odisha GK, Odia Grammar, GS, Math & Pedagogy | Common Sense Odisha', desc: 'Bilingual subject-wise notes for Odisha GK & History, Odia Language & Translation, General Studies, Arithmetic & DI, Reasoning, Computer Practical and Pedagogy.' },
  { key: 'gk', rel: 'study-library/gk/index.html', path: '/study-library/gk/', label: 'GK Bank', h1: 'Odisha & India General Knowledge (GK)', title: 'Odisha 30-District GK, Rivers, GI Tags & India Static GK Bank | Common Sense Odisha', desc: 'Static Odisha 30-district facts, rivers & dams, temples & heritage, GI tags, and India & World GK compendiums for OPSC, OSSC, OSSSC and teaching exams.' },
  { key: 'current-affairs', rel: 'study-library/current-affairs/index.html', path: '/study-library/current-affairs/', label: 'Current Affairs PDFs', h1: 'Current Affairs (PDFs & Capsules)', title: 'Odisha & National Current Affairs PDFs (Monthly, Weekly & Budget) | Common Sense Odisha', desc: 'PDF-first Odisha and National Current Affairs compilations, weekly capsules, Odisha Budget & Economic Survey notes with online reader and direct download.' },
  { key: 'syllabus', rel: 'study-library/syllabus/index.html', path: '/study-library/syllabus/', label: 'Syllabus', h1: 'Exam Syllabus & Marking Pattern', title: 'Exam Syllabus & Marking Pattern (OPSC, OSSC, OSSSC, OTET, OSSTET, CTET) | Common Sense Odisha', desc: 'Verified exam syllabi, total marks, duration, negative marking patterns and updated syllabus notices for Odisha State and Central exams.' },
  { key: 'pyqs', rel: 'study-library/pyqs/index.html', path: '/study-library/pyqs/', label: 'PYQs', h1: 'Previous Year Question Papers (PYQs)', title: 'Previous Year Question Papers (PYQs) — OPSC, OSSC, OSSSC, BSE & Central | Common Sense Odisha', desc: 'Shift-wise and year-wise official previous year question paper PDFs and solved keys for Odisha State and Central competitive exams.' },
  { key: 'pyqs', rel: 'study-library/pyq/index.html', path: '/study-library/pyqs/', label: 'PYQs', h1: 'Previous Year Question Papers (PYQs)', title: 'Previous Year Question Papers (PYQs) | Study Library | Common Sense Odisha', desc: 'Previous year question papers, answer keys and PYQ trend analysis for Odisha and national exams.' }
];

const STUDY_V535_CAT_CARDS = [
  { slug: 'odisha-history-culture', icon: '🏛️', en: 'Odisha History & Culture', or: 'ଓଡ଼ିଶା ଇତିହାସ ଓ ସଂସ୍କୃତି', subs: 4 },
  { slug: 'odisha-geography-economy', icon: '🗺️', en: 'Odisha Geography & Economy', or: 'ଓଡ଼ିଶା ଭୂଗୋଳ ଓ ଅର୍ଥନୀତି', subs: 4 },
  { slug: 'indian-polity-governance', icon: '⚖️', en: 'Indian Polity & Governance', or: 'ଭାରତୀୟ ରାଜନୀତି ଓ ଶାସନ', subs: 3 },
  { slug: 'general-science-environment', icon: '🔬', en: 'General Science & Environment', or: 'ସାଧାରଣ ବିଜ୍ଞାନ ଓ ପରିବେଶ', subs: 3 },
  { slug: 'arithmetic-reasoning', icon: '🧮', en: 'Arithmetic & Reasoning', or: 'ଗଣିତ ଓ ଯୁକ୍ତି', subs: 3 },
  { slug: 'odia-english-grammar', icon: '✍️', en: 'Odia & English Grammar', or: 'ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ବ୍ୟାକରଣ', subs: 3 },
  { slug: 'computer-digital-literacy', icon: '💻', en: 'Computer & Digital Literacy', or: 'କମ୍ପ୍ୟୁଟର ଓ ଡିଜିଟାଲ ସାକ୍ଷରତା', subs: 3 },
  { slug: 'current-affairs-notes', icon: '🗞️', en: 'Current Affairs & Notes', or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ଓ ନୋଟ୍ସ', subs: 3 }
];

const STUDY_NAV_ITEMS = STUDY_V477_PAGES.filter((p) => p.rel !== 'study-library/pyq/index.html');
for (const sp of STUDY_V477_PAGES) {
  const secLinks = STUDY_NAV_ITEMS.map((item) => {
    const active = item.key === sp.key;
    return `        <a class="jv-cat${active ? ' is-active' : ''}" href="${item.path}"${active ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`;
  }).join('\n');

  const catCardsHtml = sp.key === 'all'
    ? `\n    <section class="sl-cat-cards-host" id="csoStudyCategoryCards" aria-label="Study Library Subject Categories">
      <div class="sl-cat-cards-head">
        <h2 class="sl-cat-cards-title">📚 Browse by Subject Category &amp; Sub-Topics (EN + ଓଡ଼ିଆ)</h2>
      </div>
      <div class="sl-cat-cards-grid">
${STUDY_V535_CAT_CARDS.map((c) => `        <a class="sl-cat-card" href="/study-library/${c.slug}/" data-sl-cat-slug="${c.slug}">
          <div class="sl-cat-card-top"><span class="sl-cat-ico" aria-hidden="true">${c.icon}</span><strong class="sl-cat-en">${esc(c.en)}</strong></div>
          <span class="sl-cat-or">${esc(c.or)}</span>
          <span class="sl-cat-meta" data-sl-cat-meta="${c.slug}">${c.subs} sub-categories · Notes &amp; multi-format files</span>
        </a>`).join('\n')}
      </div>
    </section>`
    : '';

  const studyMain = `<div id="study-v477-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-study-v477-root" class="jv-root sl-root" data-study-section="${sp.key}" aria-label="${esc(sp.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(sp.h1)}</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="sl-cta-pill" href="/study-library/share/">+ Share / Request →</a>
    </div>
    <div class="sl-filter-row">
      <nav class="sl-sec-pills" aria-label="Study Library sections">
${secLinks}
      </nav>
      <div class="sl-right-tools">
        <button type="button" class="sl-pack-pill" id="csoMyStudyPackBtn">🎒 My Study Pack (0)</button>
      </div>
    </div>${catCardsHtml}
    <section class="sl-pack-panel" aria-label="My Study Pack" hidden></section>
    <div class="sl-kits-host" hidden></div>
    <div class="sl-context-host"></div>
    <div class="sl-callout-host"></div>
    <div class="sl-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;

  write(sp.rel, page({
    title: sp.title,
    desc: sp.desc,
    canonical: `https://csodisha.com${sp.path}`,
    bodyAttrs: `class="cso-portal-page" data-cso-portal="study-library" data-cso-study-sec="${sp.key}"`,
    css: ['/assets/css/study-library-v477.css'],
    scripts: ['/assets/js/study-library-v477.js'],
    main: studyMain,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${sp.h1} — Common Sense Odisha`, url: `https://csodisha.com${sp.path}`, isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
  }));
}

const vidyaDaanMain = `<div id="vidya-daan-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-vidya-daan-root" class="jv-root vd-root" aria-label="CSO Vidya Daan — Share and Request Notes">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">CSO Vidya Daan — Share &amp; Request Notes</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="sl-cta-pill sl-cta-pill--alt" href="/study-library/">← Back to Study Library</a>
    </div>
    <div class="vd-tabs" role="tablist" aria-label="CSO Vidya Daan modes"></div>
    <div class="vd-host"></div>
  </section>
</main>
</div>`;
write('study-library/share/index.html', page({
  title: 'CSO Vidya Daan — Share & Request Notes, Books & PYQs | Common Sense Odisha',
  desc: 'Community study sharing desk for Odisha students and teachers: upload verified PDFs up to 15 MB with live duplicate check, earn district credit, or request notes & PYQs on the Community Wishlist.',
  canonical: 'https://csodisha.com/study-library/share/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="study-vidya-daan"',
  css: ['/assets/css/study-library-v477.css'],
  scripts: ['/assets/js/study-vidya-daan-v477.js'],
  main: vidyaDaanMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'CSO Vidya Daan — Share & Request Notes', url: 'https://csodisha.com/study-library/share/' }
}));

// ---------------- v475 Careers hub (/careers/) + Career by Qualification (/careers/by-qualification/) ----------------
const careersHubMain = `<div id="careers-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-careers-hub-root" class="jv-root ch-root" aria-label="Career Insights — Blog and Updates">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Career Insights</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="ch-cta-pill" href="/careers/by-qualification/">Explore by Qualification (What Can I Be?) →</a>
    </div>
    <div class="ch-filter-strip">
      <div class="ch-pillars" role="group" aria-label="Pursuit and growth pillars"></div>
      <div class="ch-right">
        <div class="ch-formats" role="group" aria-label="Format"></div>
        <label class="cso-sr-only" for="chStage">Life stage</label>
        <select id="chStage" class="ch-stage"></select>
      </div>
    </div>
    <section class="ch-pinned" aria-label="Pinned and featured" hidden></section>
    <div class="jv-grid ch-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('careers/index.html', page({
  title: 'Career Insights — Updates, Trends & Lifelong Guides | Common Sense Odisha',
  desc: 'A lifelong career blog and update portal for Odisha: career updates, trends, lifelong guides and six pursuit pillars — plus Career by Qualification (What Can I Be?).',
  canonical: 'https://csodisha.com/careers/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="careers"',
  css: ['/assets/css/careers-v475.css'],
  scripts: ['/assets/js/careers-hub-v475.js'],
  main: careersHubMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Career Insights — Common Sense Odisha', url: 'https://csodisha.com/careers/', isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
}));

const careersQualMain = `<div id="careers-qual-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-career-qual-root" class="jv-root cq-root" aria-label="Career by Qualification — What Can I Be?">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">What Can I Be? <span class="cq-or">ମୁଁ କ'ଣ ହୋଇପାରିବି?</span></h1></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="ch-cta-pill" href="/careers/">Career Blogs &amp; Updates →</a>
    </div>
    <p class="cq-intro">Pick your qualification, then your stream — see direct roles, next courses, modern skills and public-service gateways in one place.</p>
    <p class="cq-step-label">Step 1 · Your qualification &amp; stream</p>
    <div class="cq-qual-pills" role="group" aria-label="Qualification level"></div>
    <div class="cq-stream-pills" role="group" aria-label="Stream" hidden></div>
    <aside class="cq-compare-tray" aria-label="Pathway comparison" hidden></aside>
    <p class="cq-step-label">Step 2 · Your pathways</p>
    <div class="cq-results" aria-live="polite"></div>
  </section>
</main>
</div>`;
write('careers/by-qualification/index.html', page({
  title: 'Career by Qualification — What Can I Be? | Common Sense Odisha',
  desc: 'Choose your qualification (10th, +2, ITI, Diploma, Graduate, Postgraduate) and stream to see direct roles, next courses, modern skills and public-service gateways in Odisha.',
  canonical: 'https://csodisha.com/careers/by-qualification/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="careers-qualification"',
  css: ['/assets/css/careers-v475.css'],
  scripts: ['/assets/js/career-qualification-v475.js'],
  main: careersQualMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Career by Qualification — What Can I Be?', url: 'https://csodisha.com/careers/by-qualification/', isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
}));

// ---------------- v476 Unstacked Schemes & Benefits Hub (/schemes/) + Dedicated Finders ----------------
const schemesHubMain = `<div id="schemes-hub-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-schemes-hub-root" class="jv-root sh-root" aria-label="Schemes and Benefits Directory">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Schemes &amp; Benefits</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <div class="sh-filter-strip">
      <div class="sh-domains" role="group" aria-label="Welfare domains"></div>
      <div class="sh-actions-right">
        <label class="cso-sr-only" for="shBeneficiary">Beneficiary group</label>
        <select id="shBeneficiary" class="sh-select" aria-label="Beneficiary group"></select>
        <a class="sh-cta-pill" href="/schemes/eligibility-checker/">Check Eligibility →</a>
        <a class="sh-cta-pill sh-cta-pill--alt" href="/schemes/scholarship-finder/">Scholarship Finder →</a>
      </div>
    </div>
    <div class="sh-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('schemes/index.html', page({
  title: 'Schemes & Benefits — Odisha State & Central Welfare Directory | Common Sense Odisha',
  desc: 'Verified Odisha State and Central Government welfare schemes, scholarships, Subhadra Yojana, CM-KISAN, GJAY health cover, eligibility checklists and direct .gov.in portals.',
  canonical: 'https://csodisha.com/schemes/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="schemes"',
  css: ['/assets/css/schemes-v476.css'],
  scripts: ['/assets/js/schemes-hub-v476.js'],
  main: schemesHubMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Schemes & Benefits — Common Sense Odisha', url: 'https://csodisha.com/schemes/', isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
}));

const schemeEligMain = `<div id="scheme-elig-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-scheme-elig-root" class="jv-root se-root" aria-label="Check Scheme Eligibility">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Check Scheme Eligibility</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="sf-cross-nav" aria-label="Schemes quick links">
      <a class="sh-cta-pill sh-cta-pill--alt" href="/schemes/">← All Schemes &amp; Benefits</a>
      <a class="sh-cta-pill" href="/schemes/scholarship-finder/">🎓 Odisha Scholarship Finder (AY 2026–27) →</a>
    </nav>
    <div class="sf-controls-panel se-controls"></div>
    <div class="se-results" aria-live="polite" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('schemes/eligibility-checker/index.html', page({
  title: 'Check Scheme Eligibility — Odisha & Central Welfare Checker | Common Sense Odisha',
  desc: 'Interactive bilingual (EN / ଓଡ଼ିଆ) eligibility checker for Odisha State & Central welfare schemes including Subhadra Yojana, CM-KISAN, GJAY, MBPY, Startup Odisha and PM Surya Ghar.',
  canonical: 'https://csodisha.com/schemes/eligibility-checker/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="schemes-eligibility"',
  css: ['/assets/css/schemes-v476.css'],
  scripts: ['/assets/js/scheme-eligibility-v476.js'],
  main: schemeEligMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Odisha Scheme Eligibility Checker — Common Sense Odisha', url: 'https://csodisha.com/schemes/eligibility-checker/', applicationCategory: 'GovernmentService', operatingSystem: 'Any' }
}));

const scholarshipFinderMain = `<div id="scholarship-finder-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-scholarship-finder-root" class="jv-root sf-root" aria-label="Odisha Scholarship Finder AY 2026-27">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Odisha Scholarship Finder (AY 2026–27)</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="sf-cross-nav" aria-label="Scholarship finder quick links">
      <a class="sh-cta-pill sh-cta-pill--alt" href="/schemes/">← All Schemes &amp; Benefits</a>
      <a class="sh-cta-pill" href="/schemes/eligibility-checker/">✅ Check Scheme Eligibility →</a>
    </nav>
    <div class="sf-controls-panel sf-controls"></div>
    <div class="sf-results" aria-live="polite" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('schemes/scholarship-finder/index.html', page({
  title: 'Odisha Scholarship Finder (AY 2026–27) — OSSP & NSP Deadlines | Common Sense Odisha',
  desc: 'Find eligible Odisha State Scholarship Portal (OSSP) and National Scholarship Portal (NSP) scholarships for AY 2026–27 with bilingual details, .ics deadline reminders and official portals.',
  canonical: 'https://csodisha.com/schemes/scholarship-finder/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="schemes-scholarship"',
  css: ['/assets/css/schemes-v476.css'],
  scripts: ['/assets/js/ics-calendar-export.js', '/assets/js/scholarship-finder-v476.js'],
  main: scholarshipFinderMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Odisha Scholarship Finder (AY 2026–27) — Common Sense Odisha', url: 'https://csodisha.com/schemes/scholarship-finder/', applicationCategory: 'EducationalApplication', operatingSystem: 'Any' }
}));

// ---------------- v480 Community & Citizen Desk (community/index.html + 6 flat .html pages) ----------------
const COMM_V480_PAGES = [
  { key: 'hub', rel: 'community/index.html', href: '/community/', label: '💬 Aspirant Forum', h1: 'Community Hub & Aspirant Forum', title: 'Community Hub & Odisha Aspirant Forum (EN / ଓଡ଼ିଆ) | Common Sense Odisha', desc: 'Verified Odisha competitive exam Q&A, CBT shift reviews, exam-center travel logistics, topper booklists and district helper answers.' },
  { key: 'join', rel: 'community/join.html', href: '/community/join', label: '🤝 Join & Alerts', h1: 'Join Community & Alert Channels', title: 'Join CSOdisha Community & Official Alert Channels | Common Sense Odisha', desc: 'Instant Telegram, WhatsApp and 30-district invite generator plus DPDP Rules 2025 itemized consent onboarding and self-service data erasure.' },
  { key: 'ask-doubt', rel: 'community/ask-doubt.html', href: '/community/ask-doubt', label: '❓ Ask a Doubt', h1: 'Ask a Doubt / Exam Q&A', title: 'Ask an Exam Doubt or Share Exam-Center Logistics | Community | Common Sense Odisha', desc: 'Submit Odisha exam doubts (OPSC, OSSC, OSSSC, OTET) or exam-center travel tips with automatic privacy scrubbing and zero-login CSO-Q ticket tracking.' },
  { key: 'exam-reviews', rel: 'community/exam-reviews.html', href: '/community/exam-reviews', label: '📊 Shift Reviews', h1: 'Exam Reviews & Multi-Shift CBT Analysis', title: 'Odisha Exam Reviews & Multi-Shift CBT Good-Attempt Poll | Common Sense Odisha', desc: 'Live multi-shift CBT difficulty ratings and UR/SEBC/SC/ST category-wise good-attempt averages for Odisha competitive exams.' },
  { key: 'success-stories', rel: 'community/success-stories.html', href: '/community/success-stories', label: '🏆 Success Stories', h1: 'Success Stories & Topper Notes', title: 'Odisha Exam Success Stories & Topper Booklists | Common Sense Odisha', desc: 'Read verified OPSC, OSSC, OSSSC and teaching qualifier journeys, self-study booklists and submit your own strategy.' },
  { key: 'report-correction', rel: 'community/report-correction.html', href: '/community/report-correction', label: '🚩 Report Correction', h1: 'Report a Correction / Dead Link', title: 'Report Outdated Exam Date, Broken Link or Eligibility Correction | Common Sense Odisha', desc: 'Help keep CSOdisha 100% accurate by flagging outdated dates, broken .gov.in PDFs or eligibility edits with zero-login CSO-R ticket tracking.' },
  { key: 'channels', rel: 'community/channels.html', href: '/community/channels', label: '📢 Official Channels', h1: 'Official Channels & Verified District Helpers', title: 'Verified CSOdisha Official Channels & 30-District Helpers | Common Sense Odisha', desc: 'Verified Telegram, WhatsApp, YouTube, X and Instagram channels plus active Verified District Helpers across Odisha.' }
];

for (const cp of COMM_V480_PAGES) {
  const navPills = COMM_V480_PAGES.map((item) => {
    const act = item.key === cp.key;
    return `      <a class="jv-cat${act ? ' is-active' : ''}" href="${item.href}"${act ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`;
  }).join('\n');

  const commMain = `<div id="comm-v480-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section class="jv-root cm-root" aria-label="${esc(cp.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(cp.h1)}</h1><span class="jv-count-pill">EN · ଓଡ଼ିଆ · Moderated</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="cm-subnav" aria-label="Community &amp; Citizen Desk sections">
${navPills}
    </nav>
    <div id="cso-comm-v480-host" class="cm-root" data-comm-page="${cp.key}" aria-live="polite"></div>
  </section>
</main>
</div>`;

  write(cp.rel, page({
    title: cp.title,
    desc: cp.desc,
    canonical: `https://csodisha.com${cp.href}`,
    bodyAttrs: `class="cso-portal-page" data-cso-portal="community" data-cso-comm-page="${cp.key}"`,
    css: ['/assets/css/community-v480.css'],
    scripts: ['/assets/js/community-v480.js'],
    main: commMain,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': cp.key === 'hub' ? 'CollectionPage' : 'WebPage',
          name: cp.title,
          url: `https://csodisha.com${cp.href}`,
          description: cp.desc,
          dateModified: '2026-11-30'
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: cp.key === 'hub'
            ? [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
                { '@type': 'ListItem', position: 2, name: 'Community & Aspirant Forum', item: 'https://csodisha.com/community/' }
              ]
            : [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
                { '@type': 'ListItem', position: 2, name: 'Community', item: 'https://csodisha.com/community/' },
                { '@type': 'ListItem', position: 3, name: cp.h1, item: `https://csodisha.com${cp.href}` }
              ]
        }
      ]
    }
  }));
}

// ---------------- v482 About, Trust, Editorial & Statutory Compliance Desk (about/index.html + 6 flat .html pages) ----------------
const ABOUT_V482_NAV = [
  { key: 'about', rel: 'about/index.html', href: '/about/', label: '🏛️ About CSO' },
  { key: 'editorial-policy', rel: 'about/editorial-policy.html', href: '/about/editorial-policy', label: '✅ Editorial Policy' },
  { key: 'disclaimer', rel: 'about/disclaimer.html', href: '/about/disclaimer', label: '🛡️ Disclaimer & URL Checker' },
  { key: 'privacy-policy', rel: 'about/privacy-policy.html', href: '/about/privacy-policy', label: '🔒 Privacy & DPDP' },
  { key: 'terms', rel: 'about/terms.html', href: '/about/terms', label: '📄 Terms & IT Rules' },
  { key: 'contact', rel: 'about/contact.html', href: '/about/contact', label: '✉️ Contact & Grievance' },
  { key: 'advertise', rel: 'about/advertise.html', href: '/about/advertise', label: '🤝 Advertise & Partnerships' }
];

function aboutShell(activeKey, h1, badge, bodyHtml) {
  const pills = ABOUT_V482_NAV.map((n) => {
    const act = n.key === activeKey;
    return `      <a class="jv-cat${act ? ' is-active' : ''}" href="${n.href}"${act ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`;
  }).join('\n');
  return `<div id="about-v482-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section class="jv-root ab-root" aria-label="${esc(h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(h1)}</h1><span class="jv-count-pill">${esc(badge)}</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="ab-subnav" aria-label="About, Trust and Statutory Compliance sections">
${pills}
    </nav>
${bodyHtml}
  </section>
</main>
</div>`;
}

// 1. about/index.html
write('about/index.html', page({
  title: 'About Common Sense Odisha — Independent Public-Interest Charter & Live Transparency | CS Odisha',
  desc: 'Common Sense Odisha (csodisha.com) is an independent, non-government bilingual (EN / ଓଡ଼ିଆ) public-interest portal for Odisha jobs, exam updates, welfare schemes, school/competitive study library and free on-device utilities.',
  canonical: 'https://csodisha.com/about/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="about" data-about-page="about"',
  css: ['/assets/css/about-v482.css'],
  scripts: ['/assets/js/about-v482.js'],
  main: aboutShell('about', 'About Common Sense Odisha', 'Independent · Bilingual EN / ଓଡ଼ିଆ', `
    <section aria-label="Live Platform Transparency Stats">
      <div id="cso-about-stats-host" class="ab-stats-grid" aria-live="polite">
        <div class="ab-stat"><span class="ab-stat__val">…</span><span class="ab-stat__lbl">Verified Live Jobs</span></div>
        <div class="ab-stat"><span class="ab-stat__val">…</span><span class="ab-stat__lbl">Welfare Scheme Guides</span></div>
        <div class="ab-stat"><span class="ab-stat__val">…</span><span class="ab-stat__lbl">Exam Updates</span></div>
        <div class="ab-stat"><span class="ab-stat__val">24</span><span class="ab-stat__lbl">On-Device Utilities</span></div>
        <div class="ab-stat"><span class="ab-stat__val">30 / 314</span><span class="ab-stat__lbl">Odisha Districts / Blocks</span></div>
        <div class="ab-stat"><span class="ab-stat__val">…</span><span class="ab-stat__lbl">Resolved Corrections</span></div>
      </div>
    </section>
    <div class="ab-grid--2">
      <article id="aim" class="ab-card ab-card--accent">
        <h2>🏛️ Independent Public-Interest Charter</h2>
        <p><strong>Common Sense Odisha (csodisha.com)</strong> is an independent, open-access public information portal serving students, job aspirants, parents, farmers and citizens across all <strong>30 districts and 314 blocks of Odisha</strong>.</p>
        <p>We simplify official government recruitment notifications, exam schedules, state &amp; central welfare schemes, SCERT/BSE/CHSE/NCERT school study resources and everyday citizen calculators in clear <strong>English and ଓଡ଼ିଆ</strong>—without paywalls, misleading download buttons, or invasive tracking.</p>
      </article>
      <article id="creator" class="ab-card">
        <h2>👤 Founder &amp; Editorial Independence</h2>
        <p>Built and maintained independently from Odisha with a strict public-first architecture: zero third-party ad-tech trackers, 100% client-side on-device PDF/photo utilities, and direct linking to primary <code>.gov.in</code> and <code>.nic.in</code> official gazettes.</p>
        <p>CSOdisha is <strong>not</strong> affiliated with the Government of Odisha, OPSC, OSSC, OSSSC, or any central ministry. All official applications and fee payments happen strictly on government portals.</p>
      </article>
    </div>
    <div class="ab-grid--3">
      <article id="editorial-policy" class="ab-card">
        <h3>✅ Editorial &amp; Verification Policy</h3>
        <p>Every job, exam notice and scheme guide undergoes 3-step primary <code>.gov.in</code> / <code>.nic.in</code> gazette verification and bilingual review.</p>
        <a class="jv-btn" href="/about/editorial-policy">Read Editorial Policy →</a>
      </article>
      <article id="privacy" class="ab-card">
        <h3>🔒 Privacy, DPDP 2025 &amp; Local Storage</h3>
        <p>Full India DPDP Act 2023 &amp; DPDP Rules 2025 disclosure, zero-upload utility guarantee, and a live browser storage inspector.</p>
        <a class="jv-btn" href="/about/privacy-policy">Open Privacy &amp; Storage Inspector →</a>
      </article>
      <article id="terms" class="ab-card">
        <h3>📄 Terms, Disclaimer &amp; Anti-Scam Check</h3>
        <p>IT Rules 2021 (amended Feb 2026) compliance, non-govt disclaimer and an instant official <code>.gov.in</code> URL authenticity checker.</p>
        <div class="ab-actions">
          <a class="jv-btn" href="/about/disclaimer">URL Checker →</a>
          <a class="jv-btn" href="/about/terms">Terms →</a>
        </div>
      </article>
    </div>
    <article id="contact" class="ab-card ab-card--accent">
      <h2>✉️ Grievance Officer, Corrections &amp; Institutional Partnerships</h2>
      <p>Report an outdated date or broken link via our Citizen Corrections Desk, file a DPDP/IT Rules grievance with guaranteed 24-hour acknowledgment &amp; 15-day resolution SLA, or explore ethical institutional partnerships.</p>
      <div class="ab-actions">
        <a class="jv-btn jv-btn--primary" href="/about/contact">Open Contact &amp; Grievance Desk →</a>
        <a class="jv-btn" href="/community/report-correction">Report Outdated Date / Broken Link</a>
        <a class="jv-btn" href="/about/advertise">Advertise &amp; Partnerships</a>
      </div>
    </article>`),
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'Common Sense Odisha',
        alternateName: 'CSOdisha',
        url: 'https://csodisha.com',
        logo: 'https://csodisha.com/assets/img/cso-logo.svg',
        email: 'contact@csodisha.com',
        publishingPrinciples: 'https://csodisha.com/about/editorial-policy',
        correctionsPolicy: 'https://csodisha.com/community/report-correction',
        verificationFactCheckingPolicy: 'https://csodisha.com/about/editorial-policy',
        contactPoint: { '@type': 'ContactPoint', contactType: 'Grievance & Privacy Officer', email: 'contact@csodisha.com', url: 'https://csodisha.com/about/contact', areaServed: 'IN-OR', availableLanguage: ['en', 'or'] },
        sameAs: ['https://t.me/csodisha', 'https://x.com/csodisha', 'https://www.youtube.com/@CSOdisha', 'https://www.instagram.com/csodisha.official/']
      },
      { '@type': 'AboutPage', name: 'About Common Sense Odisha', url: 'https://csodisha.com/about/', dateModified: '2026-11-30', description: 'Independent bilingual public-interest portal for Odisha jobs, schemes, study library and citizen utilities.' },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' }, { '@type': 'ListItem', position: 2, name: 'About & Legal', item: 'https://csodisha.com/about/' }] }
    ]
  }
}));

// 2. about/editorial-policy.html
write('about/editorial-policy.html', page({
  title: 'Editorial Policy & 3-Step Fact-Checking Workflow | About | Common Sense Odisha',
  desc: 'How Common Sense Odisha verifies Odisha government jobs, exam notices, welfare schemes and study notes against primary .gov.in and .nic.in notifications with EN / ଓଡ଼ିଆ review and rapid correction SLAs.',
  canonical: 'https://csodisha.com/about/editorial-policy',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="about" data-about-page="editorial-policy"',
  css: ['/assets/css/about-v482.css'],
  scripts: ['/assets/js/about-v482.js'],
  main: aboutShell('editorial-policy', 'Editorial Policy & Fact-Checking', '3-Step Gazette Verification', `
    <div class="ab-grid--3">
      <article class="ab-card ab-card--accent">
        <h2>Step 1 · Primary .gov.in Source</h2>
        <p>No recruitment, exam date, admit card, result, or welfare scheme is published from unverified social forwards. Editors retrieve the primary PDF or gazette directly from <code>odisha.gov.in</code>, <code>opsc.gov.in</code>, <code>ossc.gov.in</code>, <code>osssc.gov.in</code>, <code>bseodisha.ac.in</code>, <code>chseodisha.nic.in</code>, or central ministry portals.</p>
      </article>
      <article class="ab-card ab-card--accent">
        <h2>Step 2 · Structured Data Cross-Check</h2>
        <p>Advertisement numbers, vacancy tables, age cutoff dates, category relaxations (UR/SEBC/SC/ST/Women/PwBD), income ceilings and closing timestamps are checked line-by-line against the official PDF before going live.</p>
      </article>
      <article class="ab-card ab-card--accent">
        <h2>Step 3 · Bilingual EN / ଓଡ଼ିଆ Review</h2>
        <p>Key headings, eligibility rules, and citizen checklists are reviewed in both English and natural Odia (ଓଡ଼ିଆ) so rural and Odia-medium students understand exact requirements without ambiguity.</p>
      </article>
    </div>
    <article class="ab-card">
      <h2>Corrigendum &amp; Correction Turnaround SLAs</h2>
      <ul class="ab-list">
        <li><strong>Urgent Deadline / Date Extensions:</strong> Updated within <strong>6 hours</strong> of official commission corrigendum notice, with a visible Corrigendum Banner on the article page.</li>
        <li><strong>Broken PDF / Portal Links:</strong> Triaged and repaired within <strong>24 hours</strong> via the Citizen Corrections Inbox (<code>CSO-R*</code> ticket tracking).</li>
        <li><strong>Community Study Notes (CSO Vidya Daan):</strong> Every uploaded PDF is scanned for valid <code>%PDF-</code> magic bytes, checked for copyright compliance, and manually reviewed before public publication.</li>
        <li><strong>Archival Integrity:</strong> Expired recruitments remain transparently labeled <em>Closed / Archived</em> for future reference and PYQ preparation—never disguised as active openings.</li>
      </ul>
      <div class="ab-actions">
        <a class="jv-btn jv-btn--primary" href="/community/report-correction">🚩 Report a Correction / Dead Link →</a>
        <a class="jv-btn" href="/about/disclaimer">Official Sources &amp; Anti-Scam Checker</a>
      </div>
    </article>`),
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Editorial Policy & Fact-Checking — Common Sense Odisha', url: 'https://csodisha.com/about/editorial-policy' }
}));

// 3. about/disclaimer.html
write('about/disclaimer.html', page({
  title: 'Official Sources, Non-Govt Disclaimer & .gov.in URL Authenticity Checker | Common Sense Odisha',
  desc: 'Common Sense Odisha is an independent non-government portal. Use our instant client-side Official .gov.in / .nic.in URL Authenticity Checker to verify recruitment and scholarship links against lookalike scams.',
  canonical: 'https://csodisha.com/about/disclaimer',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="about" data-about-page="disclaimer"',
  css: ['/assets/css/about-v482.css'],
  scripts: ['/assets/js/about-v482.js'],
  main: aboutShell('disclaimer', 'Official Sources & Anti-Scam Disclaimer', 'Non-Government Portal', `
    <article class="ab-card ab-card--warn">
      <h2>⚠️ Non-Government Independent Portal Notice</h2>
      <p><strong>Common Sense Odisha (csodisha.com) is NOT a government website</strong> and is not affiliated with, endorsed by, or operated on behalf of the Government of Odisha, Government of India, OPSC, OSSC, OSSSC, BSE Odisha, CHSE Odisha, or any public recruitment board.</p>
      <p>All summaries, eligibility calculators, salary estimates and bilingual translations are provided strictly for public-interest informational convenience. In the event of any discrepancy, the <strong>official gazette notification published on the respective .gov.in / .nic.in portal shall prevail</strong>.</p>
    </article>
    <section class="ab-card ab-card--accent" aria-label="Official .gov.in and .nic.in URL Authenticity Checker">
      <h2>🛡️ Official .gov.in / .nic.in URL Authenticity Checker (100% On-Device)</h2>
      <p>Received a recruitment, Subhadra Yojana, scholarship, or admit-card link on WhatsApp or Telegram? Paste the URL below to verify whether the hostname belongs to a genuine Indian government domain (<code>.gov.in</code>, <code>.nic.in</code>, <code>.ac.in</code>, <code>.org.in</code>) or a risky lookalike scam site.</p>
      <div id="cso-url-checker-host" class="ab-grid"></div>
    </section>
    <article class="ab-card">
      <h2>Anti-Scam Safety Rules for Odisha Citizens &amp; Aspirants</h2>
      <ul class="ab-list">
        <li>CSOdisha <strong>never</strong> charges application fees, sells leaked question papers, asks for Aadhaar OTPs, or promises guaranteed selection.</li>
        <li>Always verify the browser address bar ends with <code>.gov.in</code> or <code>.nic.in</code> before making UPI/NetBanking exam fee payments.</li>
        <li>Report recruitment fraud or cyber impersonation immediately on India's National Cyber Crime Helpline <strong>1930</strong> or <code>cybercrime.gov.in</code>.</li>
      </ul>
    </article>`),
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Official .gov.in / .nic.in URL Authenticity Checker — Common Sense Odisha', url: 'https://csodisha.com/about/disclaimer', applicationCategory: 'SecurityApplication', operatingSystem: 'Any' }
}));

// 4. about/privacy-policy.html
write('about/privacy-policy.html', page({
  title: 'Privacy Policy, DPDP Rules 2025 & Browser Storage Inspector | Common Sense Odisha',
  desc: 'Digital Personal Data Protection Act 2023 & DPDP Rules 2025 (G.S.R. 846(E)) compliant privacy notice, zero-upload on-device utility guarantee, and live localStorage/sessionStorage inspector.',
  canonical: 'https://csodisha.com/about/privacy-policy',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="about" data-about-page="privacy-policy"',
  css: ['/assets/css/about-v482.css'],
  scripts: ['/assets/js/about-v482.js'],
  main: aboutShell('privacy-policy', 'Privacy, DPDP & Browser Storage Policy', 'DPDP Act 2023 · Rules 2025', `
    <article class="ab-card ab-card--accent">
      <h2>🔒 Digital Personal Data Protection Act, 2023 &amp; DPDP Rules, 2025 (G.S.R. 846(E))</h2>
      <p>Common Sense Odisha is engineered for <strong>data minimization by default</strong>. You can browse every job, exam update, welfare scheme, school/competitive PDF, and run all 24 citizen utilities without creating an account.</p>
      <div class="ab-table-wrap">
        <table class="ab-table">
          <thead><tr><th>DPDP Statutory Milestone</th><th>Effective Timeline</th><th>CSOdisha Compliance Posture</th></tr></thead>
          <tbody>
            <tr><td>Data Protection Board of India Constitution</td><td>November 2025</td><td>Published Grievance &amp; Privacy Contact Desk (<code>/about/contact</code>)</td></tr>
            <tr><td>Consent Manager Framework &amp; Registration</td><td>November 2026</td><td>Itemized standalone consent checkboxes (<code>DPDP-2025-v1</code>) with auditable timestamps</td></tr>
            <tr><td>Full Data Fiduciary Obligations &amp; Penalties</td><td>May 2027</td><td>Already implemented ahead of schedule: instant self-service erasure (<code>DELETE /api/public/community/erasure</code>), 365-day retention cap &amp; PII scrubbing</td></tr>
          </tbody>
        </table>
      </div>
    </article>
    <div class="ab-grid--2">
      <article class="ab-card">
        <h3>Key Statutory Protections Implemented</h3>
        <ul class="ab-list">
          <li><strong>Rule 3 (Itemized Notice):</strong> Every optional form (Community Join, Grievance Desk) displays exact fields collected, specific purpose, and retention duration before consent.</li>
          <li><strong>Rule 8 (Purpose Limitation &amp; Erasure):</strong> Optional community roster data is retained for max 365 days and can be permanently erased immediately via your browser token on <a href="/community/join">/community/join</a>.</li>
          <li><strong>Rule 9 (Privacy Contact):</strong> Reach our Privacy &amp; Grievance Officer directly via <a href="/about/contact">/about/contact</a> or <code>contact@csodisha.com</code>.</li>
          <li><strong>Rules 10–12 (Minors &amp; Guardians):</strong> CSO School Desk (Nursery–12) requires zero login, zero behavioral profiling, and zero targeted advertising for students under 18.</li>
        </ul>
      </article>
      <article class="ab-card">
        <h3>🛡️ Zero-Upload On-Device Utilities Guarantee</h3>
        <p>All 24 tools under <code>/utilities/*</code>—including the Exam Photo &amp; Signature Resizer, Passport Photo Sheet, PDF Compressor, Document Scanner, Resume Maker, Age Calculator and Salary Calculator—run <strong>100% inside your own browser memory</strong>.</p>
        <p>Your passport photos, signatures, mark sheets, certificates and resumes are <strong>never uploaded to CSOdisha servers</strong>.</p>
      </article>
    </div>
    <section class="ab-card" aria-label="Live Local Browser Storage Inspector">
      <h2>🔍 Live localStorage &amp; sessionStorage Inspector</h2>
      <p>Inspect every preference key (theme, language, Study Pack checklist, zero-login ticket IDs) currently stored on your device by <code>csodisha.com</code>, or wipe everything in one click.</p>
      <div id="cso-storage-inspector-host" class="ab-grid"></div>
    </section>`),
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Privacy, DPDP & Browser Storage Policy — Common Sense Odisha', url: 'https://csodisha.com/about/privacy-policy' }
}));

// 5. about/terms.html
write('about/terms.html', page({
  title: 'Terms of Use & IT (Intermediary Guidelines) Rules 2021 | Common Sense Odisha',
  desc: 'Terms of Use, IT Act 2000 & IT (Intermediary Guidelines and Digital Media Ethics Code) Rules 2021 (as amended Feb 2026) Rule 3(1)(b) user conduct rules, fair-usage limits and intellectual property terms.',
  canonical: 'https://csodisha.com/about/terms',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="about" data-about-page="terms"',
  css: ['/assets/css/about-v482.css'],
  scripts: ['/assets/js/about-v482.js'],
  main: aboutShell('terms', 'Terms of Use & Intermediary Rules', 'IT Act 2000 · IT Rules 2021 (Feb 2026)', `
    <article class="ab-card ab-card--accent">
      <h2>📄 Statutory Intermediary Notice (IT Act, 2000 &amp; IT Rules, 2021 as amended Feb 2026)</h2>
      <p>By accessing <strong>Common Sense Odisha (csodisha.com)</strong> or submitting content to the Community Forum (<code>/community/*</code>) or CSO Vidya Daan (<code>/study-library/share/</code>), you agree to abide by these Terms of Use and Rule 3(1)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.</p>
    </article>
    <article class="ab-card">
      <h2>Rule 3(1)(b) Prohibited User Content</h2>
      <p>Users shall not host, display, upload, modify, publish, transmit, store, update, or share any information that:</p>
      <ul class="ab-list">
        <li>Belongs to another person without authorization, or infringes copyright, trademark, or proprietary publisher textbooks/paid coaching PDFs.</li>
        <li>Is defamatory, obscene, pornographic, invasive of another's privacy (including posting phone numbers, Aadhaar, roll numbers, or admit-card PII), insulting, or promotes enmity or harassment.</li>
        <li>Is patently false, fabricated recruitment news, synthetic/deepfake exam notices, or phishing links impersonating government departments.</li>
        <li>Contains software viruses, malicious scripts, automated scraping floods, or attempts to bypass security/rate-limit controls.</li>
        <li>Threatens the unity, integrity, defence, security or sovereignty of India, or violates any applicable Indian law.</li>
      </ul>
    </article>
    <div class="ab-grid--2">
      <article class="ab-card">
        <h3>Fair-Usage &amp; Automated Access Limits</h3>
        <p>Public APIs and community submission endpoints enforce automated IP-hash rate limits to protect service availability for students on mobile networks. Commercial bulk scraping or republishing our bilingual summaries without attribution is prohibited.</p>
      </article>
      <article class="ab-card">
        <h3>Intellectual Property &amp; Attribution</h3>
        <p>Original government notifications, gazettes and official syllabi remain the public property of their respective Government departments. CSOdisha's original bilingual guides, structured calculators and UI assets are protected under Indian copyright law; non-commercial student sharing with a link back to <code>csodisha.com</code> is welcomed.</p>
      </article>
    </div>`),
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Terms of Use & Intermediary Rules — Common Sense Odisha', url: 'https://csodisha.com/about/terms' }
}));

// 6. about/contact.html
write('about/contact.html', page({
  title: 'Contact & Statutory Grievance Officer Desk (CSO-G*) | Common Sense Odisha',
  desc: 'IT Rules 2021 Rule 3(2) & DPDP Rules 2025 Rule 9/14 Grievance Officer contact desk with 24-hour acknowledgment SLA, 15-day resolution SLA, and zero-login CSO-G* ticket tracking.',
  canonical: 'https://csodisha.com/about/contact',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="about" data-about-page="contact"',
  css: ['/assets/css/about-v482.css'],
  scripts: ['/assets/js/about-v482.js'],
  main: aboutShell('contact', 'Contact & Grievance Officer Desk', '24h Ack · 15-Day Statutory SLA', `
    <article class="ab-card ab-card--accent">
      <h2>⚖️ Statutory Grievance &amp; Privacy Officer (IT Rules 2021 Rule 3(2) · DPDP Rules 2025 Rule 9/14)</h2>
      <div class="ab-kv-list">
        <div class="ab-kv-row"><strong>Designation</strong><span>Grievance &amp; Privacy Compliance Officer, Common Sense Odisha</span></div>
        <div class="ab-kv-row"><strong>Official Email</strong><span><a href="mailto:contact@csodisha.com">contact@csodisha.com</a></span></div>
        <div class="ab-kv-row"><strong>Jurisdiction</strong><span>Odisha, India (Digital Public-Interest Portal)</span></div>
        <div class="ab-kv-row"><strong>Acknowledgment SLA</strong><span>Within <strong>24 hours</strong> (instant automated <code>CSO-G*</code> ticket acknowledgment)</span></div>
        <div class="ab-kv-row"><strong>Resolution SLA</strong><span>Within <strong>15 days</strong> from receipt (expedited 24–72 hours for urgent IT Rules takedowns)</span></div>
        <div class="ab-kv-row"><strong>Statutory Escalation</strong><span>Unresolved IT Rules appeals may be escalated to the <strong>Grievance Appellate Committee (gac.gov.in)</strong>; personal data grievances may be escalated to the <strong>Data Protection Board of India</strong> under the DPDP Act, 2023.</span></div>
      </div>
    </article>
    <section class="ab-card" aria-label="Submit Contact or Grievance Ticket">
      <h2>✉️ Submit an Enquiry, Editorial Request or Statutory Grievance</h2>
      <div id="cso-grievance-form-host"></div>
    </section>
    <section class="ab-card" aria-label="Zero-Login CSO-G Ticket Status Tracker">
      <h2>🎫 Zero-Login Grievance &amp; Contact Ticket Status Tracker (<code>CSO-G*</code>)</h2>
      <p>Track acknowledgment, SLA countdown and official Grievance Officer response directly without creating an account.</p>
      <div id="cso-grievance-tracker-host" class="ab-grid"></div>
    </section>`),
  jsonLd: { '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Contact & Grievance Officer Desk — Common Sense Odisha', url: 'https://csodisha.com/about/contact' }
}));

// 7. about/advertise.html
write('about/advertise.html', page({
  title: 'Advertise & Institutional Partnerships (CCPA Dark Patterns Compliant) | Common Sense Odisha',
  desc: 'Ethical educational & institutional sponsorship policy strictly compliant with India Consumer Protection Act 2019 & CCPA Dark Patterns Guidelines 2023.',
  canonical: 'https://csodisha.com/about/advertise',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="about" data-about-page="advertise"',
  css: ['/assets/css/about-v482.css'],
  scripts: ['/assets/js/about-v482.js'],
  main: aboutShell('advertise', 'Advertise & Institutional Partnerships', 'CCPA Dark-Patterns Free', `
    <article class="ab-card ab-card--accent">
      <h2>🛡️ Consumer Protection Act, 2019 &amp; CCPA Dark Patterns Guidelines, 2023 Compliance</h2>
      <p>Every sponsorship or educational partnership on Common Sense Odisha must protect student trust. We enforce a <strong>zero dark-patterns policy</strong> under the Central Consumer Protection Authority (CCPA) Guidelines for Prevention and Regulation of Dark Patterns, 2023:</p>
      <ul class="ab-list">
        <li><strong>Zero Fake "Download / Apply Now" Buttons:</strong> Ads are strictly prohibited from mimicking government PDF download links, admit-card buttons, or official portal alerts.</li>
        <li><strong>Clear "Sponsored" Labeling:</strong> All partner placements carry an unmistakable visual <code>Sponsored</code> disclosure and never alter our editorial ranking of jobs or schemes.</li>
        <li><strong>No False Urgency or Misleading Claims:</strong> Fake countdown timers, "100% Guaranteed Govt Job" claims, predatory loan apps, betting/gaming promotions, and unverified coaching guarantees are strictly rejected.</li>
        <li><strong>Zero Behavioral Tracking Scripts:</strong> Partner banners are self-hosted and CSP-compliant—no third-party retargeting pixels or student data harvesting.</li>
      </ul>
    </article>
    <div class="ab-grid--2">
      <article class="ab-card">
        <h3>Who Can Partner With CSOdisha?</h3>
        <ul class="ab-list">
          <li>Recognized Odisha &amp; Indian universities, autonomous colleges, ITI/Polytechnic institutes and UGC/AICTE-approved scholarship programs.</li>
          <li>Public-interest civic foundations, non-profit exam mentorship collectives, Odia book publishers and verified skill-development missions.</li>
        </ul>
      </article>
      <article class="ab-card">
        <h3>Start a Partnership Conversation</h3>
        <p>Share your institution details, official registration/affiliation proof and proposed campaign dates via our transparent Partnership Desk.</p>
        <a class="jv-btn jv-btn--primary" href="/about/contact?category=partnership">🤝 Submit Partnership Proposal →</a>
      </article>
    </div>`),
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Advertise & Institutional Partnerships — Common Sense Odisha', url: 'https://csodisha.com/about/advertise' }
}));

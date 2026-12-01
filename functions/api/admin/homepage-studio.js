/**
 * Admin Studio & Public Sync — 11-Zone Live Home Page Control Center API (v540)
 * Routes:
 *   GET/POST /api/admin/homepage-studio   (also /api/admin/homepage)
 *   GET      /api/public/homepage-live    (public SWR cache, or ?preview=draft no-store for admins)
 * Guarded by requireAdmin (-> clean HTTP 401) & X-CSO-CSRF: 1 on EVERY POST.
 * Batched D1 queries, Click-Share Telemetry, Route Picker Catalog, Inline Link Verifier,
 * Drag-and-Drop Reordering, $0 Free-Tier AI Homepage Automation, Study Library Spotlight.
 * Non-destructive CREATE TABLE IF NOT EXISTS. Zero data loss.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const PUBLIC_SWR_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

const HOMEPAGE_PURGE_PATHS = ['/', '/index.html', '/api/public/homepage-live', '/api/public/homepage-blocks'];

function json(data, status = 200, headers = NO_STORE_HEADERS) {
  return new Response(JSON.stringify(data), { status, headers });
}

const DEFAULT_SECTIONS = [
  {
    section_key: 'breaking_ribbon',
    title_en: 'Breaking Alert Ribbon',
    title_or: 'ଜରୁରୀ ସୂଚନା ପଟ୍ଟିକା',
    is_enabled: 0,
    max_items: 1,
    sort_order: 5,
    config_json: JSON.stringify({
      style: 'deadline',
      message_en: '',
      message_or: '',
      cta_label: 'Check Now →',
      cta_url: '/exam-updates/',
      expire_at: ''
    })
  },
  {
    section_key: 'header_nav',
    title_en: 'Header & Nav Bar',
    title_or: 'ହେଡର୍ ଓ ନାଭିଗେସନ୍',
    is_enabled: 1,
    max_items: 9,
    sort_order: 8,
    config_json: JSON.stringify({
      brand_title: 'Common Sense Odisha',
      global_search: true,
      active_languages: ['en', 'or', 'hi'],
      theme_toggle: true,
      a11y_toggle: true
    })
  },
  {
    section_key: 'hero_command',
    title_en: 'Hero Command Center',
    title_or: 'ମୁଖ୍ୟ କମାଣ୍ଡ ସେଣ୍ଟର',
    is_enabled: 1,
    max_items: 4,
    sort_order: 10,
    config_json: JSON.stringify({
      eyebrow: 'Verified Odisha Public Portal',
      heading: 'COMMON SENSE ODISHA',
      ask_widget_enabled: true,
      placeholder_en: 'Ask CSOdisha — jobs, schemes, admit cards, tools…',
      placeholder_or: 'CSOdisha କୁ ପଚାରନ୍ତୁ — ଚାକିରି, ଯୋଜନା, ଆଡମିଟ୍ କାର୍ଡ…',
      watchlist_banner_enabled: true,
      watchlist_placement: 'below_hero'
    })
  },
  {
    section_key: 'latest_updates',
    title_en: 'Latest Updates',
    title_or: 'ସଦ୍ୟତମ ଅପଡେଟ୍',
    is_enabled: 1,
    max_items: 4,
    sort_order: 20,
    config_json: JSON.stringify({
      cta_label: 'View All →',
      cta_url: '/exam-updates/',
      tabs: ['All', 'Jobs', 'Admit Cards', 'Schemes'],
      sort_mode: 'latest',
      auto_hide_expired: true,
      show_urgency_badges: true
    })
  },
  {
    section_key: 'on_device_utilities',
    title_en: 'On-Device Utilities',
    title_or: 'ଅନ୍-ଡିଭାଇସ୍ ଉପକରଣ',
    is_enabled: 1,
    max_items: 6,
    sort_order: 30,
    config_json: JSON.stringify({
      privacy_badge_enabled: true,
      privacy_badge_en: '100% Local · Zero Uploads',
      privacy_badge_or: '୧୦୦% ଲୋକାଲ୍ · କୌଣସି ଅପଲୋଡ୍ ନାହିଁ',
      cta_label: 'All 24 Tools →',
      cta_url: '/utilities/'
    })
  },
  {
    section_key: 'flagship_schemes',
    title_en: 'Flagship Schemes & Audience Pills',
    title_or: 'ପ୍ରମୁଖ ଯୋଜନା',
    is_enabled: 1,
    max_items: 4,
    sort_order: 40,
    config_json: JSON.stringify({
      cta_label: 'All Schemes →',
      cta_url: '/schemes/',
      audiences: ['Women', 'Students', 'Farmers', 'Seniors']
    })
  },
  {
    section_key: 'latest_jobs',
    title_en: 'Latest Jobs',
    title_or: 'ସଦ୍ୟତମ ଚାକିରି',
    is_enabled: 1,
    max_items: 4,
    sort_order: 50,
    config_json: JSON.stringify({
      cta_label: 'All Jobs →',
      cta_url: '/jobs/',
      sort_mode: 'latest',
      jobs_only_filter: true,
      show_vacancy_badge: true,
      show_countdown_badge: true,
      auto_hide_expired: true
    })
  },
  {
    section_key: 'admit_keys_results',
    title_en: 'Admit, Keys & Results',
    title_or: 'ଆଡମିଟ୍ କାର୍ଡ ଓ ଫଳାଫଳ',
    is_enabled: 1,
    max_items: 4,
    sort_order: 60,
    config_json: JSON.stringify({
      cta_label: 'All Updates →',
      cta_url: '/exam-updates/',
      default_tab: 'admit',
      tab_admit: true,
      tab_keys: true,
      tab_results: true,
      show_board_badge: true
    })
  },
  {
    section_key: 'aspirant_desk',
    title_en: 'Aspirant & Citizen Desk',
    title_or: 'ଆଶାୟୀ ଓ ନାଗରିକ ଡେସ୍କ',
    is_enabled: 1,
    max_items: 4,
    sort_order: 70,
    config_json: JSON.stringify({
      cta_label: 'Community Hub →',
      cta_url: '/community/',
      sort_mode: 'upvotes',
      show_helper_badge: true,
      show_upvotes: true,
      primaryLabel: 'Ask a Doubt',
      primaryUrl: '/community/ask-doubt',
      secondaryLabel: 'Join Channels',
      secondaryUrl: '/community/join'
    })
  },
  {
    section_key: 'trust_rail',
    title_en: 'Trust & Verification Rail',
    title_or: 'ବିଶ୍ୱାସ ଓ ଯାଞ୍ଚ',
    is_enabled: 1,
    max_items: 3,
    sort_order: 80,
    config_json: '{}'
  },
  {
    section_key: 'global_footer',
    title_en: 'Global Footer & Social',
    title_or: 'ଫୁଟର୍ ଓ ସୋସିଆଲ୍ ଲିଙ୍କ୍',
    is_enabled: 1,
    max_items: 18,
    sort_order: 90,
    config_json: JSON.stringify({
      tagline: 'Be Self-Reliant · Build a Better Tomorrow',
      contact_email: 'contact@csodisha.com',
      active_languages: ['en', 'or', 'hi'],
      socials: {
        instagram: 'https://www.instagram.com/csodisha.official/',
        facebook: 'https://www.facebook.com/profile.php?id=61596187936770',
        x: 'https://x.com/csodisha',
        telegram: 'https://t.me/csodisha',
        whatsapp: 'https://whatsapp.com/channel/0029Vb9aQYZ1Hspy0nfzRe0w',
        youtube: 'https://www.youtube.com/@CSOdisha'
      }
    })
  }
];

const STUDY_LIBRARY_SPOTLIGHT_ITEM = {
  id: 'hl_aspirant_study_library',
  section_key: 'aspirant_desk',
  title_en: 'Study Library',
  title_or: 'ଅଧ୍ୟୟନ ଲାଇବ୍ରେରୀ',
  subtitle_en: '8 Categories · Notes, PDF, PPT & Quizzes',
  subtitle_or: '୮ଟି ବର୍ଗ · ନୋଟ୍ସ, PDF, PPT ଏବଂ କୁଇଜ୍',
  badge_text: '8 Hubs',
  icon: '📚',
  target_url: '/study-library/',
  sort_order: 10
};

const DEFAULT_ITEMS = [
  // Hero Stat Tiles (4)
  { id: 'hl_hero_jobs', section_key: 'hero_command', title_en: 'Jobs', title_or: 'ଚାକିରି', subtitle_en: 'Verified Odisha & Central vacancies', subtitle_or: 'ଯାଞ୍ଚ ହୋଇଥିବା ଓଡ଼ିଶା ଓ କେନ୍ଦ୍ର ଚାକିରି', badge_text: 'Live', icon: '💼', target_url: '/jobs/', sort_order: 10 },
  { id: 'hl_hero_tools', section_key: 'hero_command', title_en: '24 Tools', title_or: '୨୪ ଉପକରଣ', subtitle_en: '100% browser-side citizen utilities', subtitle_or: '୧୦୦% ବ୍ରାଉଜର୍-ସାଇଡ୍ ନାଗରିକ ଉପକରଣ', badge_text: '24', icon: '🛠️', target_url: '/utilities/', sort_order: 20 },
  { id: 'hl_hero_schemes', section_key: 'hero_command', title_en: 'Schemes', title_or: 'ଯୋଜନା', subtitle_en: 'State welfare & scholarships', subtitle_or: 'ରାଜ୍ୟ କଲ୍ୟାଣ ଯୋଜନା ଓ ବୃତ୍ତି', badge_text: '12+', icon: '🏛️', target_url: '/schemes/', sort_order: 30 },
  { id: 'hl_hero_districts', section_key: 'hero_command', title_en: '30 Districts', title_or: '୩୦ ଜିଲ୍ଲା', subtitle_en: 'District atlas & walk-ins', subtitle_or: 'ଜିଲ୍ଲା ମାନଚିତ୍ର ଓ ୱାକ୍-ଇନ୍', badge_text: '30', icon: '🗺️', target_url: '/utilities/odisha-atlas', sort_order: 40 },
  // On-Device Utilities (6)
  { id: 'hl_util_photo', section_key: 'on_device_utilities', title_en: 'Photo & Sign Resizer', title_or: 'ଫଟୋ ଓ ଦସ୍ତଖତ', subtitle_en: 'Exact KB & pixel presets for OPSC/OSSC', subtitle_or: 'OPSC/OSSC ପାଇଁ ସଠିକ୍ KB ଓ ପିକ୍ସେଲ୍', badge_text: 'Instant', icon: '🖼️', target_url: '/utilities/photo-resizer', sort_order: 10 },
  { id: 'hl_util_pdf', section_key: 'on_device_utilities', title_en: 'PDF Compress & Merge', title_or: 'ପିଡିଏଫ୍ କମ୍ପ୍ରେସ୍', subtitle_en: '100% browser-side PDF optimizer', subtitle_or: '୧୦୦% ବ୍ରାଉଜର୍-ସାଇଡ୍ PDF ଅପ୍ଟିମାଇଜର୍', badge_text: 'Private', icon: '📄', target_url: '/utilities/pdf-compressor', sort_order: 20 },
  { id: 'hl_util_age', section_key: 'on_device_utilities', title_en: 'Age-on-Cutoff Calculator', title_or: 'ବୟସ ଗଣନାକାରୀ', subtitle_en: 'Check eligibility for Odisha Govt exams', subtitle_or: 'ଓଡ଼ିଶା ସରକାରୀ ପରୀକ୍ଷା ଯୋଗ୍ୟତା ଯାଞ୍ଚ', badge_text: 'OPSC/OSSC', icon: '🎂', target_url: '/utilities/age-calculator', sort_order: 30 },
  { id: 'hl_util_land', section_key: 'on_device_utilities', title_en: 'Odisha Land Converter', title_or: 'ଜମି ମାପ ରୂପାନ୍ତର', subtitle_en: 'Guntha, Decimal, Acre & Sq.ft', subtitle_or: 'ଗୁଣ୍ଠ, ଡେସିମିଲ୍, ଏକର ଓ ବର୍ଗଫୁଟ', badge_text: 'Odisha', icon: '📐', target_url: '/utilities/odisha-land-converter', sort_order: 40 },
  { id: 'hl_util_salary', section_key: 'on_device_utilities', title_en: '7th Pay ORSP Salary', title_or: 'ଦରମା ଗଣନାକାରୀ', subtitle_en: 'Basic, DA, HRA & Net Pay calculator', subtitle_or: 'ବେସିକ୍, DA, HRA ଓ ନେଟ୍ ଦରମା ଗଣନା', badge_text: 'ORSP', icon: '💰', target_url: '/utilities/odisha-salary-calculator', sort_order: 50 },
  { id: 'hl_util_atlas', section_key: 'on_device_utilities', title_en: '30-District Atlas', title_or: 'ଜିଲ୍ଲା ମାନଚିତ୍ର', subtitle_en: '30 Districts, 314 Blocks & PIN codes', subtitle_or: '୩୦ ଜିଲ୍ଲା, ୩୧୪ ବ୍ଲକ୍ ଓ ପିନ୍ କୋଡ୍', badge_text: 'Atlas', icon: '🗺️', target_url: '/utilities/odisha-atlas', sort_order: 60 },
  // Flagship Schemes (4 cards + 4 audience pills)
  { id: 'hl_sch_subhadra', section_key: 'flagship_schemes', title_en: 'Subhadra Yojana', title_or: 'ସୁଭଦ୍ରା ଯୋଜନା', subtitle_en: '₹10,000/year DBT assistance for eligible women', subtitle_or: 'ଯୋଗ୍ୟ ମହିଳାଙ୍କ ପାଇଁ ବାର୍ଷିକ ₹୧୦,୦୦୦ ସହାୟତା', badge_text: 'Women', icon: '👩', target_url: '/schemes/?domain=women-welfare', sort_order: 10 },
  { id: 'hl_sch_cmkisan', section_key: 'flagship_schemes', title_en: 'CM-KISAN Odisha', title_or: 'ସିଏମ୍-କିଷାନ୍ ଓଡ଼ିଶା', subtitle_en: 'Direct financial support for farmers & landless households', subtitle_or: 'କୃଷକ ଓ ଭୂମିହୀନ ପରିବାର ପାଇଁ ସିଧାସଳଖ ସହାୟତା', badge_text: 'Farmers', icon: '🌾', target_url: '/schemes/?domain=agriculture-livelihoods', sort_order: 20 },
  { id: 'hl_sch_gjay', section_key: 'flagship_schemes', title_en: 'GJAY Health Assurance', title_or: 'ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ', subtitle_en: 'Cashless healthcare coverage across empanelled hospitals', subtitle_or: 'ତାଲିକାଭୁକ୍ତ ଡାକ୍ତରଖାନାରେ ନଗଦବିହୀନ ଚିକିତ୍ସା', badge_text: 'Health', icon: '🏥', target_url: '/schemes/?domain=health-housing-protection', sort_order: 30 },
  { id: 'hl_sch_ossp', section_key: 'flagship_schemes', title_en: 'Odisha State Scholarship', title_or: 'ରାଜ୍ୟ ବୃତ୍ତି ପୋର୍ଟାଲ୍', subtitle_en: 'Post-matric & merit scholarships (AY 2026–27)', subtitle_or: 'ପୋଷ୍ଟ-ମାଟ୍ରିକ୍ ଓ ମେଧା ବୃତ୍ତି (୨୦୨୬–୨୭)', badge_text: 'Students', icon: '🎓', target_url: '/schemes/scholarship-finder/', sort_order: 40 },
  { id: 'hl_aud_women', section_key: 'flagship_schemes', title_en: 'Women', title_or: 'ମହିଳା', subtitle_en: 'Audience Filter Pill', subtitle_or: 'ମହିଳା ଯୋଜନା ଫିଲ୍ଟର୍', badge_text: 'Pill', icon: '👩', target_url: '/schemes/?domain=women-welfare', sort_order: 50 },
  { id: 'hl_aud_students', section_key: 'flagship_schemes', title_en: 'Students', title_or: 'ଛାତ୍ରଛାତ୍ରୀ', subtitle_en: 'Audience Filter Pill', subtitle_or: 'ଛାତ୍ରଛାତ୍ରୀ ବୃତ୍ତି ଫିଲ୍ଟର୍', badge_text: 'Pill', icon: '🎓', target_url: '/schemes/?domain=education-scholarships', sort_order: 60 },
  { id: 'hl_aud_farmers', section_key: 'flagship_schemes', title_en: 'Farmers', title_or: 'କୃଷକ', subtitle_en: 'Audience Filter Pill', subtitle_or: 'କୃଷକ ସହାୟତା ଫିଲ୍ଟର୍', badge_text: 'Pill', icon: '🌾', target_url: '/schemes/?domain=agriculture-livelihoods', sort_order: 70 },
  { id: 'hl_aud_seniors', section_key: 'flagship_schemes', title_en: 'Seniors', title_or: 'ବରିଷ୍ଠ ନାଗରିକ', subtitle_en: 'Audience Filter Pill', subtitle_or: 'ବରିଷ୍ଠ ନାଗରିକ ପେନସନ୍ ଫିଲ୍ଟର୍', badge_text: 'Pill', icon: '🧓', target_url: '/schemes/?domain=health-housing-protection', sort_order: 80 },
  // Aspirant & Citizen Desk — Study Library Spotlight
  STUDY_LIBRARY_SPOTLIGHT_ITEM,
  // Trust Rail (3)
  { id: 'hl_trust_gov', section_key: 'trust_rail', title_en: 'Verify .gov.in Link', title_or: 'ସରକାରୀ ଲିଙ୍କ୍ ଯାଞ୍ଚ', subtitle_en: 'Every job & scheme links to official portals', subtitle_or: 'ପ୍ରତ୍ୟେକ ଚାକିରି ଓ ଯୋଜନା ସରକାରୀ ଲିଙ୍କ୍ ସହ ଯୋଡ଼ା', badge_text: 'Verified', icon: '🏛️', target_url: '/about/disclaimer', sort_order: 10 },
  { id: 'hl_trust_edit', section_key: 'trust_rail', title_en: 'Editorial Fact-Check', title_or: 'ସମ୍ପାଦକୀୟ ଯାଞ୍ଚ', subtitle_en: 'Human-reviewed dates, PDFs & eligibility', subtitle_or: 'ତାରିଖ, PDF ଓ ଯୋଗ୍ୟତା ମାନବ ଯାଞ୍ଚ ହୋଇଛି', badge_text: 'Policy', icon: '✅', target_url: '/about/editorial-policy', sort_order: 20 },
  { id: 'hl_trust_dpdp', section_key: 'trust_rail', title_en: 'DPDP Privacy & Local Data', title_or: 'ଗୋପନୀୟତା ନୀତି', subtitle_en: 'On-device utilities never upload your files', subtitle_or: 'ଅନ୍-ଡିଭାଇସ୍ ଉପକରଣ ଫାଇଲ୍ ଅପଲୋଡ୍ କରେ ନାହିଁ', badge_text: 'DPDP', icon: '🔒', target_url: '/about/privacy-policy', sort_order: 30 }
];

const STATIC_ROUTE_SUGGESTIONS = [
  { url: '/study-library/', title: 'Study Library', title_or: 'ଅଧ୍ୟୟନ ଲାଇବ୍ରେରୀ', subtitle: '8 Categories · Notes, PDF, PPT & Quizzes', hub: 'Study Library', badge: '8 Hubs', icon: '📚' },
  { url: '/study-library/notes/', title: 'Study Notes & Handouts', title_or: 'ଅଧ୍ୟୟନ ନୋଟ୍ସ', subtitle: 'Topic-wise Odisha exam notes & flashcards', hub: 'Study Library', badge: 'Notes', icon: '📝' },
  { url: '/study-library/pyqs/', title: 'Previous Year Questions (PYQs)', title_or: 'ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନପତ୍ର', subtitle: 'Solved OPSC, OSSC, OSSSC & OTET papers', hub: 'Study Library', badge: 'PYQs', icon: '📖' },
  { url: '/study-library/syllabus/', title: 'Exam Syllabus Hub', title_or: 'ପରୀକ୍ଷା ପାଠ୍ୟକ୍ରମ', subtitle: 'Official syllabus PDFs & weightage', hub: 'Study Library', badge: 'Syllabus', icon: '📋' },
  { url: '/study-library/gk/', title: 'Odisha GK & Current Affairs', title_or: 'ଓଡ଼ିଶା ସାଧାରଣ ଜ୍ଞାନ', subtitle: '30-District GK, History & Polity capsules', hub: 'Study Library', badge: 'GK', icon: '🌏' },
  { url: '/jobs/', title: 'Jobs & Latest Recruitment', title_or: 'ଚାକିରି ଓ ନିଯୁକ୍ତି', subtitle: 'Verified Odisha & Central Govt vacancies', hub: 'Jobs', badge: 'Live', icon: '💼' },
  { url: '/jobs/odisha-govt/', title: 'Odisha State Govt Jobs', title_or: 'ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି', subtitle: 'OPSC, OSSC, OSSSC & Odisha Police drives', hub: 'Jobs', badge: 'Odisha', icon: '🏛️' },
  { url: '/jobs/central-govt/', title: 'Central Govt Jobs', title_or: 'କେନ୍ଦ୍ର ସରକାରୀ ଚାକିରି', subtitle: 'SSC, RRB, UPSC & Banking vacancies', hub: 'Jobs', badge: 'Central', icon: '🇮🇳' },
  { url: '/jobs/teaching/', title: 'Teaching & Faculty Jobs', title_or: 'ଶିକ୍ଷକ ନିଯୁକ୍ତି', subtitle: 'OTET, OSSTET, SSB, Guest Faculty & JNV', hub: 'Jobs', badge: 'Teaching', icon: '👩‍🏫' },
  { url: '/exam-updates/', title: 'Exam Updates Hub', title_or: 'ପରୀକ୍ଷା ଅପଡେଟ୍', subtitle: 'Exam dates, admit cards, keys & results', hub: 'Exams', badge: 'Live', icon: '🗓️' },
  { url: '/exam-updates/admit-cards/', title: 'Admit Cards Directory', title_or: 'ଆଡମିଟ୍ କାର୍ଡ', subtitle: 'Direct official hall ticket links', hub: 'Exams', badge: 'Admit', icon: '🎫' },
  { url: '/exam-updates/answer-keys/', title: 'Answer Keys & OMR', title_or: 'ଉତ୍ତର କୁଞ୍ଜି', subtitle: 'Provisional & final answer keys', hub: 'Exams', badge: 'Keys', icon: '🔑' },
  { url: '/exam-updates/results/', title: 'Results & Cut-Offs', title_or: 'ଫଳାଫଳ ଓ କଟ୍-ଅଫ୍', subtitle: 'Merit lists, scorecards & cut-off marks', hub: 'Exams', badge: 'Results', icon: '🏆' },
  { url: '/schemes/', title: 'Schemes & Welfare Hub', title_or: 'ସରକାରୀ ଯୋଜନା', subtitle: 'Odisha & Central DBT welfare benefits', hub: 'Schemes', badge: '12+', icon: '🏛️' },
  { url: '/schemes/eligibility-checker/', title: 'Scheme Eligibility Checker', title_or: 'ଯୋଜନା ଯୋଗ୍ୟତା ଯାଞ୍ଚ', subtitle: 'Guided Self or Family scheme matcher', hub: 'Schemes', badge: 'Checker', icon: '✅' },
  { url: '/schemes/scholarship-finder/', title: 'Scholarship Finder', title_or: 'ବୃତ୍ତି ଖୋଜନ୍ତୁ', subtitle: 'Odisha State & Post-Matric scholarships', hub: 'Schemes', badge: 'Students', icon: '🎓' },
  { url: '/utilities/', title: 'On-Device Utilities (24 Tools)', title_or: 'ଅନ୍-ଡିଭାଇସ୍ ଉପକରଣ', subtitle: '100% browser-side privacy-first tools', hub: 'Utilities', badge: '24 Tools', icon: '🛠️' },
  { url: '/utilities/photo-resizer', title: 'Photo & Signature Resizer', title_or: 'ଫଟୋ ଓ ଦସ୍ତଖତ', subtitle: 'Exact KB & pixel presets for OPSC/OSSC', hub: 'Utilities', badge: 'Instant', icon: '🖼️' },
  { url: '/utilities/pdf-compressor', title: 'PDF Compress & Merge', title_or: 'ପିଡିଏଫ୍ କମ୍ପ୍ରେସ୍', subtitle: 'Browser-side PDF size optimizer', hub: 'Utilities', badge: 'Private', icon: '📄' },
  { url: '/utilities/age-calculator', title: 'Age-on-Cutoff Calculator', title_or: 'ବୟସ ଗଣନାକାରୀ', subtitle: 'Odisha Govt exam age eligibility checker', hub: 'Utilities', badge: 'OPSC/OSSC', icon: '🎂' },
  { url: '/utilities/odisha-salary-calculator', title: 'ORSP 7th Pay Salary Calculator', title_or: 'ଦରମା ଗଣନାକାରୀ', subtitle: 'Pay Matrix Level 1–17 Basic, DA, HRA', hub: 'Utilities', badge: 'ORSP', icon: '💰' },
  { url: '/utilities/odisha-land-converter', title: 'Odisha Land Converter', title_or: 'ଜମି ମାପ ରୂପାନ୍ତର', subtitle: 'Guntha, Decimal, Acre & Sq.ft', hub: 'Utilities', badge: 'Odisha', icon: '📐' },
  { url: '/utilities/odisha-atlas', title: 'Odisha 30-District Atlas', title_or: 'ଜିଲ୍ଲା ମାନଚିତ୍ର', subtitle: '30 Districts, 314 Blocks & PIN codes', hub: 'Utilities', badge: '30 Districts', icon: '🗺️' },
  { url: '/community/', title: 'Community & Aspirant Desk', title_or: 'କମ୍ୟୁନିଟି ହବ୍', subtitle: 'Peer Q&A, exam circles & study buddies', hub: 'Community', badge: 'Community', icon: '💬' },
  { url: '/about/disclaimer', title: 'Official Source Verification', title_or: 'ସରକାରୀ ଲିଙ୍କ୍ ଯାଞ୍ଚ', subtitle: 'Verified .gov.in portal directory & disclaimer', hub: 'About', badge: 'Verified', icon: '🏛️' }
];

function sanitizeSectionTitle(sec) {
  const cleanEn = String(sec.title_en || '').trim();
  if (sec.section_key === 'global_footer') {
    if (!cleanEn || cleanEn.toLowerCase().includes('global footer & social global footer')) {
      return 'Global Footer & Social';
    }
  }
  // Remove accidental immediate duplicate phrase like "Title Title"
  const half = Math.floor(cleanEn.length / 2);
  if (cleanEn.length > 8 && cleanEn.slice(0, half).trim() === cleanEn.slice(half).trim()) {
    return cleanEn.slice(0, half).trim();
  }
  return cleanEn || sec.section_key;
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res && res.results) ? res.results : [];
  } catch {
    return [];
  }
}

async function ensureLiveHomepageSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS homepage_live_sections (
      section_key TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      is_enabled INTEGER DEFAULT 1,
      max_items INTEGER DEFAULT 6,
      sort_order INTEGER DEFAULT 0,
      config_json TEXT DEFAULT '{}',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS homepage_live_items (
      id TEXT PRIMARY KEY,
      section_key TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_or TEXT DEFAULT '',
      subtitle_en TEXT DEFAULT '',
      subtitle_or TEXT DEFAULT '',
      badge_text TEXT DEFAULT '',
      icon TEXT DEFAULT '',
      target_url TEXT DEFAULT '',
      status TEXT DEFAULT 'published',
      is_enabled INTEGER DEFAULT 1,
      is_pinned INTEGER DEFAULT 0,
      expire_at TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS homepage_revisions (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`)
  ]);

  const nowIso = new Date().toISOString();
  const stmts = DEFAULT_SECTIONS.map((s) =>
    db.prepare('INSERT OR IGNORE INTO homepage_live_sections (section_key, title_en, title_or, is_enabled, max_items, sort_order, config_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(s.section_key, s.title_en, s.title_or, s.is_enabled, s.max_items, s.sort_order, s.config_json, nowIso)
  );
  const [itemCnt, studyCardExists] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS n FROM homepage_live_items').first().catch(() => ({ n: 0 })),
    db.prepare("SELECT id FROM homepage_live_items WHERE deleted_at = '' AND (target_url = '/study-library/' OR target_url = '/study-library') AND section_key IN ('aspirant_desk', 'hero_command') LIMIT 1").first().catch(() => null)
  ]);

  if (Number((itemCnt && itemCnt.n) || 0) < 15) {
    DEFAULT_ITEMS.forEach((it) => {
      stmts.push(
        db.prepare('INSERT OR IGNORE INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?)')
          .bind(it.id, it.section_key, it.title_en, it.title_or, it.subtitle_en, it.subtitle_or || '', it.badge_text, it.icon, it.target_url, 'published', '', it.sort_order, '', nowIso)
      );
    });
  } else if (!studyCardExists) {
    // Non-destructively ensure Study Library spotlight is present on homepage if not already configured
    const sl = STUDY_LIBRARY_SPOTLIGHT_ITEM;
    stmts.push(
      db.prepare('INSERT OR IGNORE INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)')
        .bind(sl.id, sl.section_key, sl.title_en, sl.title_or, sl.subtitle_en, sl.subtitle_or, sl.badge_text, sl.icon, sl.target_url, 'published', '', sl.sort_order, '', nowIso)
    );
  }
  await db.batch(stmts);
}

async function saveRevision(db, entityType, entityId, label, snapshotObj) {
  const revId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO homepage_revisions (id, entity_type, entity_id, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(revId, entityType, entityId, label, JSON.stringify(snapshotObj), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM homepage_revisions
    WHERE entity_type = ? AND entity_id = ? AND id NOT IN (
      SELECT id FROM homepage_revisions WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(entityType, entityId, entityType, entityId).run().catch(() => {});
}

async function purgeHomepageCache(request, ctx) {
  try {
    await invalidateAllPublicCaches(request, HOMEPAGE_PURGE_PATHS, ctx);
  } catch {}
}

async function fetchBatchedHomepageStudio(db) {
  const queries = [
    { key: 'sections', sql: 'SELECT * FROM homepage_live_sections ORDER BY sort_order ASC' },
    { key: 'allItems', sql: 'SELECT * FROM homepage_live_items ORDER BY is_pinned DESC, sort_order ASC, updated_at DESC' },
    { key: 'revisions', sql: 'SELECT * FROM homepage_revisions ORDER BY created_at DESC LIMIT 60' },
    { key: 'hpBlocks', sql: 'SELECT link_url, clicks_count FROM homepage_blocks LIMIT 200' },
    { key: 'jobs', sql: 'SELECT slug, title_en, title_or, summary_en, views_count, apply_clicks_count FROM job_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 35' },
    { key: 'exams', sql: "SELECT slug, title_en, title_or, summary_en, conducting_body FROM exam_updates WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 25" },
    { key: 'schemes', sql: 'SELECT slug, title_en, title_or, summary_en, views_count FROM scheme_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 25' },
    { key: 'guides', sql: "SELECT slug, title_en, title_or, summary_en, COALESCE(view_count, 0) AS view_count FROM informative_guides WHERE status = 'published' ORDER BY updated_at DESC LIMIT 35" },
    { key: 'clouds', sql: "SELECT slug, title_en, title_or, COALESCE(click_count, 0) AS click_count FROM media_cloud_links WHERE COALESCE(deleted_at, '') = '' ORDER BY updated_at DESC LIMIT 25" }
  ];

  const out = {};
  if (typeof db.batch === 'function') {
    try {
      const batchRes = await db.batch(queries.map((q) => db.prepare(q.sql)));
      queries.forEach((q, i) => {
        out[q.key] = Array.isArray(batchRes[i] && batchRes[i].results) ? batchRes[i].results : [];
      });
      return { data: out, batched: true };
    } catch {
      // Fall back to safe individual reads if an optional secondary table is absent
    }
  }
  const results = await Promise.all(queries.map((q) => safeAll(db, q.sql)));
  queries.forEach((q, i) => {
    out[q.key] = results[i] || [];
  });
  return { data: out, batched: false };
}

function normalizeUrlKey(u) {
  return String(u || '').trim().toLowerCase().replace(/\/+$/, '') || '/';
}

export async function handlePublicHomepageLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, sections: [], items: [] }, 200, NO_STORE_HEADERS);

  await ensureLiveHomepageSchema(env.DB);
  const url = new URL(request.url);
  const wantPreview = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantPreview) {
    try {
      const actor = await requireAdmin(request, env);
      if (actor) isAdminPreview = true;
    } catch {}
  }

  const nowIso = new Date().toISOString();
  const [secRes, itemRes] = await Promise.all([
    env.DB.prepare('SELECT * FROM homepage_live_sections ORDER BY sort_order ASC').all(),
    env.DB.prepare(
      isAdminPreview
        ? "SELECT * FROM homepage_live_items WHERE deleted_at = '' ORDER BY is_pinned DESC, sort_order ASC"
        : "SELECT * FROM homepage_live_items WHERE deleted_at = '' AND is_enabled = 1 AND status = 'published' AND (expire_at = '' OR expire_at > ?) ORDER BY is_pinned DESC, sort_order ASC"
    ).bind(...(isAdminPreview ? [] : [nowIso])).all()
  ]);

  const sections = (secRes.results || []).map((s) => ({ ...s, title_en: sanitizeSectionTitle(s) }));
  return json({
    ok: true,
    preview: isAdminPreview,
    sections,
    items: itemRes.results || []
  }, 200, isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS);
}

export async function handleAdminHomepageStudioApi(request, env, ctx) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: (authErr && authErr.message) || 'Admin authentication required' }, (authErr && authErr.status) || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureLiveHomepageSchema(env.DB);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const t0 = Date.now();
    const { data, batched } = await fetchBatchedHomepageStudio(env.DB);
    const d1LatencyMs = Math.max(1, Date.now() - t0);

    const allItems = data.allItems || [];
    const activeRaw = allItems.filter((i) => !i.deleted_at);
    const trashedItems = allItems.filter((i) => Boolean(i.deleted_at));
    const revisions = data.revisions || [];

    // Build URL -> click telemetry map
    const clickMap = new Map();
    const addClicks = (u, n) => {
      const k = normalizeUrlKey(u);
      clickMap.set(k, (clickMap.get(k) || 0) + Math.max(0, Number(n || 0)));
    };
    (data.hpBlocks || []).forEach((b) => addClicks(b.link_url, b.clicks_count));
    (data.jobs || []).forEach((j) => {
      const n = Number(j.views_count || 0) + Number(j.apply_clicks_count || 0);
      if (j.slug) {
        addClicks(`/jobs/${j.slug}`, n);
        addClicks(`/jobs/?slug=${j.slug}`, n);
      }
    });
    (data.schemes || []).forEach((s) => {
      if (s.slug) {
        addClicks(`/schemes/${s.slug}`, s.views_count);
        addClicks(`/schemes/?slug=${s.slug}`, s.views_count);
      }
    });
    (data.guides || []).forEach((g) => {
      if (g.slug) {
        addClicks(`/study-library/${g.slug}`, g.view_count);
        addClicks(`/guides/${g.slug}`, g.view_count);
      }
    });
    (data.clouds || []).forEach((cl) => {
      if (cl.slug) addClicks(`/go/cloud/${cl.slug}`, cl.click_count);
    });

    const totalItemClicks = activeRaw.reduce((sum, it) => sum + (clickMap.get(normalizeUrlKey(it.target_url)) || 0), 0);
    const items = activeRaw.map((it) => {
      const clicks = clickMap.get(normalizeUrlKey(it.target_url)) || 0;
      const clickSharePct = totalItemClicks > 0 ? Number(((clicks / totalItemClicks) * 100).toFixed(1)) : 0;
      const missingOdia = !String(it.title_or || '').trim() || (Boolean(String(it.subtitle_en || '').trim()) && !String(it.subtitle_or || '').trim());
      return { ...it, clicks, clickSharePct, missingOdia };
    });

    const sections = (data.sections || []).map((s) => {
      const zoneItems = items.filter((i) => i.section_key === s.section_key);
      const activeCount = zoneItems.filter((i) => Number(i.is_enabled) === 1 && i.status === 'published').length;
      return {
        ...s,
        title_en: sanitizeSectionTitle(s),
        activeCount,
        totalCount: zoneItems.length,
        maxItems: Number(s.max_items || 6)
      };
    });

    // Build searchable Route Picker suggestions catalog
    const routeMap = new Map();
    const pushRoute = (entry) => {
      if (!entry || !entry.url) return;
      if (!routeMap.has(entry.url)) routeMap.set(entry.url, entry);
    };
    STATIC_ROUTE_SUGGESTIONS.forEach(pushRoute);
    (data.jobs || []).forEach((j) => {
      if (j.slug) pushRoute({ url: `/jobs/${j.slug}`, title: j.title_en || j.slug, title_or: j.title_or || '', subtitle: String(j.summary_en || '').slice(0, 64), hub: 'Jobs', badge: 'Live', icon: '💼' });
    });
    (data.exams || []).forEach((ex) => {
      if (ex.slug) pushRoute({ url: `/exam-updates/${ex.slug}`, title: ex.title_en || ex.slug, title_or: ex.title_or || '', subtitle: String(ex.summary_en || ex.conducting_body || '').slice(0, 64), hub: 'Exams', badge: 'Exam', icon: '🗓️' });
    });
    (data.schemes || []).forEach((s) => {
      if (s.slug) pushRoute({ url: `/schemes/${s.slug}`, title: s.title_en || s.slug, title_or: s.title_or || '', subtitle: String(s.summary_en || '').slice(0, 64), hub: 'Schemes', badge: 'Scheme', icon: '🏛️' });
    });
    (data.guides || []).forEach((g) => {
      if (g.slug) pushRoute({ url: `/study-library/${g.slug}/`, title: g.title_en || g.slug, title_or: g.title_or || '', subtitle: String(g.summary_en || '').slice(0, 64), hub: 'Study Library', badge: 'Note', icon: '📚' });
    });
    (data.clouds || []).forEach((cl) => {
      if (cl.slug) pushRoute({ url: `/go/cloud/${cl.slug}`, title: cl.title_en || cl.slug, title_or: cl.title_or || '', subtitle: 'Cloud Vault Study PDF', hub: 'Cloud Vault', badge: 'PDF', icon: '☁️' });
    });

    const missingOdiaActiveCount = items.filter((i) => i.missingOdia).length;
    const draftsAndScheduledCount = items.filter((i) => i.status === 'draft' || Boolean(i.expire_at)).length;

    const kpis = {
      activeSections: sections.filter((s) => Number(s.is_enabled) === 1).length,
      totalSections: sections.length,
      liveCards: items.filter((i) => Number(i.is_enabled) === 1 && i.status === 'published').length,
      totalActiveCards: items.length,
      missingOdiaActiveCount,
      missingOdia: missingOdiaActiveCount,
      draftsAndScheduledCount,
      draftsOrScheduled: draftsAndScheduledCount,
      trashCount: trashedItems.length,
      totalClicks: totalItemClicks
    };

    return json({
      ok: true,
      version: 'v540',
      syncedAt: nowIso,
      d1LatencyMs,
      d1Batched: batched,
      kpis,
      sections,
      items,
      trashedItems,
      revisions,
      routeSuggestions: Array.from(routeMap.values())
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing required X-CSO-CSRF header' }, 403);
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    if (body.action === 'export_config') {
      const [s, i] = await Promise.all([
        env.DB.prepare('SELECT * FROM homepage_live_sections ORDER BY sort_order ASC').all(),
        env.DB.prepare("SELECT * FROM homepage_live_items WHERE deleted_at = '' ORDER BY sort_order ASC").all()
      ]);
      return json({ ok: true, exportedAt: nowIso, version: 'v540', sections: s.results || [], items: i.results || [] });
    }

    if (body.action === 'import_config' && Array.isArray(body.sections)) {
      const curS = await env.DB.prepare('SELECT * FROM homepage_live_sections').all();
      await saveRevision(env.DB, 'global', 'all', 'Pre-Import Snapshot', { sections: curS.results || [] });
      for (const s of body.sections) {
        if (!s || !s.section_key) continue;
        await env.DB.prepare(`
          INSERT INTO homepage_live_sections (section_key, title_en, title_or, is_enabled, max_items, sort_order, config_json, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(section_key) DO UPDATE SET
            title_en=excluded.title_en, title_or=excluded.title_or, is_enabled=excluded.is_enabled,
            max_items=excluded.max_items, sort_order=excluded.sort_order, config_json=excluded.config_json, updated_at=excluded.updated_at
        `).bind(s.section_key, sanitizeSectionTitle(s), s.title_or || '', Number(s.is_enabled) === 0 ? 0 : 1, Number(s.max_items || 6), Number(s.sort_order || 0), typeof s.config_json === 'string' ? s.config_json : JSON.stringify(s.config_json || {}), nowIso).run();
      }
      if (Array.isArray(body.items)) {
        for (const it of body.items) {
          if (!it || !it.id || !it.section_key) continue;
          await env.DB.prepare(`
            INSERT INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
            ON CONFLICT(id) DO UPDATE SET
              section_key=excluded.section_key, title_en=excluded.title_en, title_or=excluded.title_or,
              subtitle_en=excluded.subtitle_en, subtitle_or=excluded.subtitle_or, badge_text=excluded.badge_text,
              icon=excluded.icon, target_url=excluded.target_url, status=excluded.status, is_enabled=excluded.is_enabled,
              is_pinned=excluded.is_pinned, expire_at=excluded.expire_at, sort_order=excluded.sort_order, deleted_at='', updated_at=excluded.updated_at
          `).bind(it.id, it.section_key, it.title_en || '', it.title_or || '', it.subtitle_en || '', it.subtitle_or || '', it.badge_text || '', it.icon || '', it.target_url || '/', it.status === 'draft' ? 'draft' : 'published', Number(it.is_enabled) === 0 ? 0 : 1, Number(it.is_pinned) === 1 ? 1 : 0, it.expire_at || '', Number(it.sort_order || 50), nowIso).run();
        }
      }
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, importedSections: body.sections.length });
    }

    if (body.action === 'reorder_cards') {
      const updates = [];
      if (Array.isArray(body.items) && body.items.length) {
        body.items.slice(0, 100).forEach((entry, idx) => {
          if (!entry || !entry.id) return;
          const sortOrder = Number.isFinite(Number(entry.sort_order)) ? Number(entry.sort_order) : (idx + 1) * 10;
          const zone = String(entry.section_key || entry.zone_id || '').trim();
          if (zone) {
            updates.push(
              env.DB.prepare('UPDATE homepage_live_items SET sort_order = ?, section_key = ?, updated_at = ? WHERE id = ?')
                .bind(sortOrder, zone, nowIso, String(entry.id))
            );
          } else {
            updates.push(
              env.DB.prepare('UPDATE homepage_live_items SET sort_order = ?, updated_at = ? WHERE id = ?')
                .bind(sortOrder, nowIso, String(entry.id))
            );
          }
        });
      } else if (Array.isArray(body.orderedIds) && body.orderedIds.length) {
        const zone = String(body.section_key || body.zone_id || '').trim();
        body.orderedIds.slice(0, 100).forEach((id, idx) => {
          const sortOrder = (idx + 1) * 10;
          if (zone) {
            updates.push(
              env.DB.prepare('UPDATE homepage_live_items SET sort_order = ?, section_key = ?, updated_at = ? WHERE id = ?')
                .bind(sortOrder, zone, nowIso, String(id))
            );
          } else {
            updates.push(
              env.DB.prepare('UPDATE homepage_live_items SET sort_order = ?, updated_at = ? WHERE id = ?')
                .bind(sortOrder, nowIso, String(id))
            );
          }
        });
      }
      if (!updates.length) return json({ ok: false, error: 'No card order updates provided' }, 400);
      await env.DB.batch(updates);
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, reordered: updates.length });
    }

    if (body.action === 'duplicate_item' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_items WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Item not found' }, 404);
      const copyId = `hl_${String(cur.section_key || 'card').slice(0, 8)}_${Date.now()}`;
      await env.DB.prepare(`
        INSERT INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1, 0, ?, ?, '', ?)
      `).bind(
        copyId,
        cur.section_key,
        `${cur.title_en} (Copy)`.slice(0, 120),
        cur.title_or || '',
        cur.subtitle_en || '',
        cur.subtitle_or || '',
        cur.badge_text || '',
        cur.icon || '',
        cur.target_url || '/',
        cur.expire_at || '',
        Number(cur.sort_order || 50) + 5,
        nowIso
      ).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, id: copyId });
    }

    if (body.action === 'empty_trash') {
      const res = await env.DB.prepare("DELETE FROM homepage_live_items WHERE deleted_at != ''").run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, deleted: (res && res.meta && res.meta.changes) || 0 });
    }

    if (body.action === 'reset_zone' && body.section_key) {
      const def = DEFAULT_SECTIONS.find((s) => s.section_key === body.section_key);
      if (!def) return json({ ok: false, error: 'Unknown zone' }, 404);
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_sections WHERE section_key = ?').bind(body.section_key).first();
      if (cur) await saveRevision(env.DB, 'section', cur.section_key, `Pre-Reset ${cur.title_en}`, cur);
      await env.DB.prepare('UPDATE homepage_live_sections SET title_en=?, title_or=?, is_enabled=?, max_items=?, sort_order=?, config_json=?, updated_at=? WHERE section_key=?')
        .bind(def.title_en, def.title_or, def.is_enabled, def.max_items, def.sort_order, def.config_json, nowIso, def.section_key).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'toggle_section' && body.section_key) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_sections WHERE section_key = ?').bind(body.section_key).first();
      if (!cur) return json({ ok: false, error: 'Section not found' }, 404);
      await saveRevision(env.DB, 'section', cur.section_key, `Toggle ${cur.title_en}`, cur);
      const next = Number(cur.is_enabled) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE homepage_live_sections SET is_enabled = ?, updated_at = ? WHERE section_key = ?').bind(next, nowIso, cur.section_key).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, is_enabled: next });
    }

    if (body.action === 'save_section' && body.section_key) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_sections WHERE section_key = ?').bind(body.section_key).first();
      if (cur) await saveRevision(env.DB, 'section', cur.section_key, `Edit ${cur.title_en}`, cur);
      const cfgStr = typeof body.config_json === 'string' ? body.config_json : JSON.stringify(body.config_json || {});
      await env.DB.prepare(`
        UPDATE homepage_live_sections
        SET title_en = ?, title_or = ?, is_enabled = ?, max_items = ?, sort_order = ?, config_json = ?, updated_at = ?
        WHERE section_key = ?
      `).bind(
        sanitizeSectionTitle({ section_key: body.section_key, title_en: body.title_en || (cur && cur.title_en) || '' }),
        String(body.title_or || ''),
        Number(body.is_enabled) === 0 ? 0 : 1,
        Math.max(1, Number(body.max_items || 6)),
        Number(body.sort_order || 0),
        cfgStr,
        nowIso,
        body.section_key
      ).run();
      if (body.section_key === 'header_nav' || body.section_key === 'global_footer') {
        try {
          const parsed = JSON.parse(cfgStr);
          if (Array.isArray(parsed.active_languages)) {
            const peerKey = body.section_key === 'header_nav' ? 'global_footer' : 'header_nav';
            const peer = await env.DB.prepare('SELECT config_json FROM homepage_live_sections WHERE section_key = ?').bind(peerKey).first();
            if (peer) {
              const pCfg = JSON.parse(peer.config_json || '{}');
              pCfg.active_languages = parsed.active_languages;
              await env.DB.prepare('UPDATE homepage_live_sections SET config_json = ?, updated_at = ? WHERE section_key = ?')
                .bind(JSON.stringify(pCfg), nowIso, peerKey).run();
            }
          }
        } catch {}
      }
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'reorder_section' && body.section_key) {
      const delta = body.direction === 'up' ? -15 : 15;
      await env.DB.prepare('UPDATE homepage_live_sections SET sort_order = MAX(0, sort_order + ?), updated_at = ? WHERE section_key = ?')
        .bind(delta, nowIso, body.section_key).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'save_item') {
      const id = (body.id && String(body.id).trim()) || `hl_${String(body.section_key || 'card').slice(0, 8)}_${Date.now()}`;
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_items WHERE id = ?').bind(id).first();
      if (cur) await saveRevision(env.DB, 'item', id, `Edit ${cur.title_en}`, cur);
      const status = body.status === 'draft' ? 'draft' : 'published';
      await env.DB.prepare(`
        INSERT INTO homepage_live_items (id, section_key, title_en, title_or, subtitle_en, subtitle_or, badge_text, icon, target_url, status, is_enabled, is_pinned, expire_at, sort_order, deleted_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(id) DO UPDATE SET
          section_key = excluded.section_key, title_en = excluded.title_en, title_or = excluded.title_or,
          subtitle_en = excluded.subtitle_en, subtitle_or = excluded.subtitle_or, badge_text = excluded.badge_text,
          icon = excluded.icon, target_url = excluded.target_url, status = excluded.status,
          is_enabled = excluded.is_enabled, is_pinned = excluded.is_pinned, expire_at = excluded.expire_at,
          sort_order = excluded.sort_order, deleted_at = '', updated_at = excluded.updated_at
      `).bind(
        id, String(body.section_key || 'on_device_utilities'), String(body.title_en || '').trim(),
        String(body.title_or || '').trim(), String(body.subtitle_en || '').trim(), String(body.subtitle_or || '').trim(),
        String(body.badge_text || '').trim(), String(body.icon || '').trim(), String(body.target_url || '/').trim(),
        status, Number(body.is_enabled) === 0 ? 0 : 1, Number(body.is_pinned) === 1 ? 1 : 0,
        String(body.expire_at || ''), Number(body.sort_order || 50), nowIso
      ).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, id });
    }

    if (body.action === 'toggle_item' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_items WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Item not found' }, 404);
      const next = Number(cur.is_enabled) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE homepage_live_items SET is_enabled = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, body.id).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, is_enabled: next });
    }

    if (body.action === 'toggle_pin' && body.id) {
      const cur = await env.DB.prepare('SELECT * FROM homepage_live_items WHERE id = ?').bind(body.id).first();
      if (!cur) return json({ ok: false, error: 'Item not found' }, 404);
      const next = Number(cur.is_pinned) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE homepage_live_items SET is_pinned = ?, updated_at = ? WHERE id = ?').bind(next, nowIso, body.id).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, is_pinned: next });
    }

    if (body.action === 'reorder_item' && body.id) {
      const delta = body.direction === 'up' ? -15 : 15;
      await env.DB.prepare('UPDATE homepage_live_items SET sort_order = MAX(0, sort_order + ?), updated_at = ? WHERE id = ?').bind(delta, nowIso, body.id).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'trash_item' && body.id) {
      await env.DB.prepare('UPDATE homepage_live_items SET deleted_at = ?, is_enabled = 0, updated_at = ? WHERE id = ?').bind(nowIso, nowIso, body.id).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'restore_item' && body.id) {
      await env.DB.prepare("UPDATE homepage_live_items SET deleted_at = '', is_enabled = 1, updated_at = ? WHERE id = ?").bind(nowIso, body.id).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'delete_permanent' && body.id) {
      await env.DB.prepare('DELETE FROM homepage_live_items WHERE id = ?').bind(body.id).run();
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'bulk_action' && Array.isArray(body.ids)) {
      const ids = body.ids.slice(0, 100);
      for (const id of ids) {
        if (body.op === 'publish') await env.DB.prepare("UPDATE homepage_live_items SET status='published', is_enabled=1, updated_at=? WHERE id=?").bind(nowIso, id).run();
        else if (body.op === 'draft') await env.DB.prepare("UPDATE homepage_live_items SET status='draft', updated_at=? WHERE id=?").bind(nowIso, id).run();
        else if (body.op === 'enable') await env.DB.prepare('UPDATE homepage_live_items SET is_enabled=1, updated_at=? WHERE id=?').bind(nowIso, id).run();
        else if (body.op === 'disable') await env.DB.prepare('UPDATE homepage_live_items SET is_enabled=0, updated_at=? WHERE id=?').bind(nowIso, id).run();
        else if (body.op === 'trash') await env.DB.prepare('UPDATE homepage_live_items SET deleted_at=?, is_enabled=0, updated_at=? WHERE id=?').bind(nowIso, nowIso, id).run();
      }
      await purgeHomepageCache(request, ctx);
      return json({ ok: true, count: ids.length });
    }

    if (body.action === 'rollback_revision' && body.revision_id) {
      const rev = await env.DB.prepare('SELECT * FROM homepage_revisions WHERE id = ?').bind(body.revision_id).first();
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const snap = JSON.parse(rev.snapshot_json || '{}');
      if (rev.entity_type === 'section') {
        await env.DB.prepare('UPDATE homepage_live_sections SET title_en=?, title_or=?, is_enabled=?, max_items=?, sort_order=?, config_json=?, updated_at=? WHERE section_key=?')
          .bind(sanitizeSectionTitle({ section_key: rev.entity_id, title_en: snap.title_en || '' }), snap.title_or || '', Number(snap.is_enabled || 0), Number(snap.max_items || 6), Number(snap.sort_order || 0), snap.config_json || '{}', nowIso, rev.entity_id).run();
      } else if (rev.entity_type === 'item') {
        await env.DB.prepare('UPDATE homepage_live_items SET title_en=?, title_or=?, subtitle_en=?, subtitle_or=?, badge_text=?, icon=?, target_url=?, status=?, is_enabled=?, is_pinned=?, expire_at=?, sort_order=?, updated_at=? WHERE id=?')
          .bind(snap.title_en || '', snap.title_or || '', snap.subtitle_en || '', snap.subtitle_or || '', snap.badge_text || '', snap.icon || '', snap.target_url || '/', snap.status || 'published', Number(snap.is_enabled || 0), Number(snap.is_pinned || 0), snap.expire_at || '', Number(snap.sort_order || 0), nowIso, rev.entity_id).run();
      }
      await purgeHomepageCache(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'verify_links') {
      const origin = new URL(request.url).origin;
      const itemRes = await env.DB.prepare("SELECT id, target_url FROM homepage_live_items WHERE deleted_at = '' LIMIT 60").all();
      const results = {};
      let okCount = 0;
      let brokenCount = 0;

      await Promise.all((itemRes.results || []).map(async (it) => {
        const raw = String(it.target_url || '').trim();
        const tStart = Date.now();
        if (!raw) {
          results[it.id] = { id: it.id, ok: false, status: 400, latencyMs: 1, targetUrl: '' };
          brokenCount += 1;
          return;
        }
        const fullUrl = raw.startsWith('http') ? raw : `${origin}${raw.startsWith('/') ? raw : '/' + raw}`;
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
        try {
          let r = await fetch(fullUrl, { method: 'HEAD', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined });
          if (r.status === 405 || r.status === 501) {
            r = await fetch(fullUrl, { method: 'GET', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined });
          }
          const latencyMs = Math.max(1, Date.now() - tStart);
          const isOk = r.status >= 200 && r.status < 400;
          results[it.id] = { id: it.id, ok: isOk, status: r.status, latencyMs, targetUrl: raw };
          if (isOk) okCount += 1;
          else brokenCount += 1;
        } catch {
          const latencyMs = Math.max(1, Date.now() - tStart);
          results[it.id] = { id: it.id, ok: false, status: 0, latencyMs, targetUrl: raw };
          brokenCount += 1;
        } finally {
          if (timer) clearTimeout(timer);
        }
      }));
      return json({ ok: true, checked: okCount + brokenCount, okCount, brokenCount, results });
    }

    if (body.action === 'ai_homepage_assist') {
      const mode = String(body.mode || 'audit_homepage');

      if (mode === 'translate_missing_odia') {
        const activeItems = await safeAll(env.DB, "SELECT * FROM homepage_live_items WHERE deleted_at = '' ORDER BY sort_order ASC LIMIT 60");
        const missing = activeItems.filter((it) => !String(it.title_or || '').trim() || (Boolean(String(it.subtitle_en || '').trim()) && !String(it.subtitle_or || '').trim()));
        if (!missing.length) {
          return json({ ok: true, mode, updatedCount: 0, provider: 'none', message: 'All active homepage cards already have Odia titles and subtitles.' });
        }

        const aiRes = await invokeStudioAi(env, {
          task: 'homepage_translate_odia',
          structuredJson: true,
          maxTokens: 1800,
          systemPrompt: [
            'You are an expert Odisha government portal translator (English -> natural, accurate Odia script ଓଡ଼ିଆ).',
            'Translate each card title_en and subtitle_en into crisp Odia (title_or, subtitle_or) suitable for mobile UI cards.',
            'Return ONLY valid JSON: { "translations": [ { "id": "...", "title_or": "...", "subtitle_or": "..." } ] }.'
          ].join('\n'),
          userPrompt: JSON.stringify(missing.slice(0, 25).map((m) => ({
            id: m.id,
            title_en: m.title_en,
            title_or: m.title_or || '',
            subtitle_en: m.subtitle_en || '',
            subtitle_or: m.subtitle_or || ''
          })))
        });

        let translations = (aiRes && aiRes.ok && aiRes.data && Array.isArray(aiRes.data.translations)) ? aiRes.data.translations : [];
        let updatedCount = 0;
        const updates = [];
        const byId = new Map(missing.map((m) => [m.id, m]));

        for (const tr of translations) {
          const orig = byId.get(tr.id);
          if (!orig) continue;
          const nextTitleOr = String(tr.title_or || orig.title_or || '').trim();
          const nextSubOr = String(tr.subtitle_or || orig.subtitle_or || '').trim();
          if (!nextTitleOr && !nextSubOr) continue;
          await saveRevision(env.DB, 'item', orig.id, `Pre-AI Odia ${orig.title_en}`, orig);
          await env.DB.prepare('UPDATE homepage_live_items SET title_or = ?, subtitle_or = ?, updated_at = ? WHERE id = ?')
            .bind(nextTitleOr, nextSubOr, nowIso, orig.id).run();
          updatedCount += 1;
          updates.push({ id: orig.id, title_en: orig.title_en, title_or: nextTitleOr, subtitle_or: nextSubOr });
        }

        if (updatedCount > 0) await purgeHomepageCache(request, ctx);
        return json({
          ok: true,
          mode,
          updatedCount,
          provider: (aiRes && aiRes.provider) || 'free_tier_ai',
          model: (aiRes && aiRes.model) || '',
          updates
        });
      }

      if (mode === 'refresh_breaking_and_latest') {
        const [latestJobs, latestExams, latestNotes] = await Promise.all([
          safeAll(env.DB, 'SELECT slug, title_en, title_or, summary_en, last_date FROM job_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 5'),
          safeAll(env.DB, "SELECT slug, title_en, title_or, summary_en, exam_event_date FROM exam_updates WHERE status = 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 5"),
          safeAll(env.DB, "SELECT slug, title_en, title_or, summary_en FROM informative_guides WHERE status = 'published' ORDER BY updated_at DESC LIMIT 5")
        ]);

        const fallbackSuggestions = [];
        if (latestJobs[0]) {
          fallbackSuggestions.push({
            section_key: 'latest_jobs',
            title_en: String(latestJobs[0].title_en || '').slice(0, 28),
            title_or: String(latestJobs[0].title_or || '').slice(0, 36),
            subtitle_en: String(latestJobs[0].summary_en || 'Latest verified Odisha recruitment notice').slice(0, 52),
            subtitle_or: 'ସଦ୍ୟତମ ଯାଞ୍ଚ ହୋଇଥିବା ଓଡ଼ିଶା ନିଯୁକ୍ତି ବିଜ୍ଞପ୍ତି',
            badge_text: 'Live',
            icon: '💼',
            target_url: `/jobs/${latestJobs[0].slug}`
          });
        }
        if (latestExams[0]) {
          fallbackSuggestions.push({
            section_key: 'breaking_ribbon',
            title_en: String(latestExams[0].title_en || '').slice(0, 48),
            title_or: String(latestExams[0].title_or || '').slice(0, 56),
            subtitle_en: String(latestExams[0].summary_en || 'Check exam date & admit card now').slice(0, 52),
            subtitle_or: 'ପରୀକ୍ଷା ତାରିଖ ଓ ଆଡମିଟ୍ କାର୍ଡ ଯାଞ୍ଚ କରନ୍ତୁ',
            badge_text: 'Breaking',
            icon: '🚨',
            target_url: `/exam-updates/${latestExams[0].slug}`
          });
        }
        fallbackSuggestions.push({
          section_key: 'aspirant_desk',
          title_en: latestNotes[0] ? String(latestNotes[0].title_en || 'Study Library').slice(0, 28) : 'Study Library',
          title_or: (latestNotes[0] && latestNotes[0].title_or) ? String(latestNotes[0].title_or).slice(0, 36) : 'ଅଧ୍ୟୟନ ଲାଇବ୍ରେରୀ',
          subtitle_en: '8 Categories · Notes, PDF, PPT & Quizzes',
          subtitle_or: '୮ଟି ବର୍ଗ · ନୋଟ୍ସ, PDF, PPT ଏବଂ କୁଇଜ୍',
          badge_text: '8 Study Hubs',
          icon: '📚',
          target_url: latestNotes[0] ? `/study-library/${latestNotes[0].slug}/` : '/study-library/'
        });

        let suggestions = fallbackSuggestions;
        let provider = 'd1_live_sync';
        let model = 'rules-v540';

        try {
          const aiRes = await invokeStudioAi(env, {
            task: 'homepage_refresh_spotlight',
            structuredJson: true,
            maxTokens: 1200,
            systemPrompt: [
              'You are CSOdisha Homepage Editor. Given newest live Jobs, Exam Updates, and Study Notes, craft 3 crisp bilingual homepage card suggestions:',
              '1) breaking_ribbon alert, 2) latest_jobs card (title_en <= 28 chars, subtitle_en <= 52 chars), 3) aspirant_desk Study Library spotlight card.',
              'Return ONLY valid JSON: { "suggestions": [ { "section_key": "...", "title_en": "...", "title_or": "...", "subtitle_en": "...", "subtitle_or": "...", "badge_text": "...", "icon": "...", "target_url": "..." } ] }.'
            ].join('\n'),
            userPrompt: JSON.stringify({ latestJobs, latestExams, latestNotes })
          });
          if (aiRes && aiRes.ok && aiRes.data && Array.isArray(aiRes.data.suggestions) && aiRes.data.suggestions.length) {
            suggestions = aiRes.data.suggestions.slice(0, 4);
            provider = aiRes.provider || 'free_tier_ai';
            model = aiRes.model || '';
          }
        } catch {}

        return json({ ok: true, mode, provider, model, suggestions });
      }

      // Default mode: 'audit_homepage'
      const [sections, activeItems] = await Promise.all([
        safeAll(env.DB, 'SELECT * FROM homepage_live_sections ORDER BY sort_order ASC'),
        safeAll(env.DB, "SELECT * FROM homepage_live_items WHERE deleted_at = '' ORDER BY sort_order ASC")
      ]);

      const findings = [];
      const missingOdiaItems = activeItems.filter((i) => !String(i.title_or || '').trim() || (Boolean(String(i.subtitle_en || '').trim()) && !String(i.subtitle_or || '').trim()));
      if (missingOdiaItems.length) {
        findings.push({
          severity: 'warn',
          code: 'missing_odia',
          message: `${missingOdiaItems.length} active homepage cards are missing Odia title or subtitle translations.`,
          fixLabel: '✦ Batch Translate Missing ଓଡ଼ିଆ',
          fixPayload: { action: 'ai_homepage_assist', mode: 'translate_missing_odia' }
        });
      }

      const expiredItems = activeItems.filter((i) => i.expire_at && i.expire_at < nowIso && Number(i.is_enabled) === 1);
      if (expiredItems.length) {
        findings.push({
          severity: 'err',
          code: 'expired_cards',
          message: `${expiredItems.length} enabled cards have passed their Auto-Expire timestamp (${expiredItems.map((e) => e.title_en).join(', ')}).`,
          fixLabel: `Trash ${expiredItems.length} Expired`,
          fixPayload: { action: 'bulk_action', ids: expiredItems.map((e) => e.id), op: 'trash' }
        });
      }

      const hasStudyLib = activeItems.some((i) => String(i.target_url || '').startsWith('/study-library'));
      if (!hasStudyLib) {
        findings.push({
          severity: 'err',
          code: 'missing_study_library',
          message: 'Study Library (/study-library/) is not currently featured on any homepage zone.',
          fixLabel: 'Add Study Library Spotlight',
          fixPayload: { action: 'save_item', ...STUDY_LIBRARY_SPOTLIGHT_ITEM, status: 'published', is_enabled: 1, is_pinned: 1 }
        });
      }

      const urlCounts = new Map();
      activeItems.forEach((i) => {
        const key = `${i.section_key}::${normalizeUrlKey(i.target_url)}`;
        urlCounts.set(key, (urlCounts.get(key) || 0) + 1);
      });
      const dupKeys = Array.from(urlCounts.entries()).filter(([, c]) => c > 1);
      if (dupKeys.length) {
        findings.push({
          severity: 'warn',
          code: 'duplicate_targets',
          message: `${dupKeys.length} duplicate target URLs detected inside the same zone — consider differentiating or consolidating.`
        });
      }

      const staleEmpty = activeItems.filter((i) => !String(i.target_url || '').trim() || String(i.target_url || '').trim() === '#');
      if (staleEmpty.length) {
        findings.push({
          severity: 'err',
          code: 'empty_urls',
          message: `${staleEmpty.length} cards have empty or "#" target URLs.`
        });
      }

      sections.forEach((sec) => {
        const liveInZone = activeItems.filter((i) => i.section_key === sec.section_key && i.status === 'published' && Number(i.is_enabled) === 1).length;
        if (liveInZone > Number(sec.max_items || 6)) {
          findings.push({
            severity: 'info',
            code: 'over_capacity',
            message: `Zone "${sanitizeSectionTitle(sec)}" has ${liveInZone} live cards exceeding max capacity (${sec.max_items}).`
          });
        }
      });

      let aiSummary = '';
      let provider = 'deterministic_audit';
      try {
        const aiRes = await invokeStudioAi(env, {
          task: 'homepage_audit_summary',
          structuredJson: false,
          maxTokens: 260,
          systemPrompt: 'Summarize these CSOdisha homepage health audit findings in 2 concise actionable sentences for the editor.',
          userPrompt: JSON.stringify({ totalZones: sections.length, totalActiveCards: activeItems.length, findings: findings.map((f) => f.message) })
        });
        if (aiRes && aiRes.ok && aiRes.text) {
          aiSummary = String(aiRes.text).trim().slice(0, 360);
          provider = aiRes.provider || 'free_tier_ai';
        }
      } catch {}

      if (!findings.length) {
        findings.push({
          severity: 'ok',
          code: 'all_clear',
          message: 'All 11 homepage zones passed audit: bilingual Odia ready, zero expired cards, Study Library featured.'
        });
      }

      return json({ ok: true, mode, provider, aiSummary, findings });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

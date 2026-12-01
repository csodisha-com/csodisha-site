/**
 * Common Sense Odisha — Dynamic Google Rich Results JSON-LD Engine (v385)
 * Strictly follows Google Search Central 2026 guidelines:
 *  - Escapes `<` as `\u003c` inside <script type="application/ld+json">
 *  - Emits `JobPosting` ONLY on genuine recruitment/vacancy notices on `/jobs/<slug>`
 *  - Emits `NewsArticle` + `BreadcrumbList` on exam schedules, admit cards, results,
 *    current affairs, and `/guides/<slug>` detail pages (NEVER falsely emits `JobPosting`)
 *  - Hub list pages (`/jobs/`, `/guides/`) NEVER emit `JobPosting`
 */

import { buildSocialMetaTags, stripExistingSocialMetaTags } from './social-meta-tags.js';

const SITE_ORIGIN = 'https://csodisha.com';
const PUBLISHER_LOGO_URL = `${SITE_ORIGIN}/assets/img/cso-logo-192.png`;
const FALLBACK_COVER_URL = `${SITE_ORIGIN}/assets/img/cso-logo-400.webp`;

const NON_VACANCY_STAGES = new Set([
  'exam_update',
  'admit_card',
  'exam_date',
  'answer_key',
  'result',
  'current_affairs',
  'closed'
]);

const VALID_EMPLOYMENT_TYPES = new Set([
  'FULL_TIME',
  'PART_TIME',
  'CONTRACTOR',
  'TEMPORARY',
  'INTERN',
  'VOLUNTEER',
  'PER_DIEM',
  'OTHER'
]);

export function serializeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function cleanHeadline(raw, maxLen = 110) {
  const s = String(raw || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen - 1).trimEnd() + '…';
}

export function toAbsoluteHttpsUrl(raw, origin = SITE_ORIGIN) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('/') && !s.startsWith('//')) {
    return `${String(origin || SITE_ORIGIN).replace(/\/+$/, '')}${s}`;
  }
  return '';
}

export function toIso8601Ist(raw, endOfDay = false) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
    return s;
  }
  const dtMatch = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/);
  if (dtMatch) {
    return `${dtMatch[1]}T${dtMatch[2]}Z`;
  }
  const dMatch = s.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (dMatch) {
    return `${dMatch[1]}T${endOfDay ? '23:59:59' : '09:00:00'}+05:30`;
  }
  return '';
}

export function isVacancyJobPosting(row) {
  if (!row || typeof row !== 'object') return false;
  const stage = String(row.lifecycle_stage || '').trim().toLowerCase();
  if (NON_VACANCY_STAGES.has(stage)) return false;
  const titleBlob = `${row.title_en || ''} ${row.slug || ''}`.toLowerCase();
  if (/\b(result\b|scorecard|omr sheet|admit card|city slip|exam dates|exam schedule|22nd edition)\b/.test(titleBlob) &&
      !/\b(posts?|vacancies|recruitment|walk-?in|hiring)\b/.test(titleBlob)) {
    return false;
  }
  if (['notification', 'job_alert', 'active', 'closing_soon', ''].includes(stage)) {
    return true;
  }
  return false;
}

export function mapEmploymentType(row) {
  const explicit = String((row && row.employment_type) || '').trim().toUpperCase();
  if (VALID_EMPLOYMENT_TYPES.has(explicit)) return explicit;
  const blob = `${(row && row.title_en) || ''} ${(row && row.salary_pay_scale) || ''} ${(row && row.selection_mode) || ''} ${(row && row.summary_en) || ''}`.toLowerCase();
  if (/\bpart[\s-]?time\b/.test(blob) && !/\bfull[\s-]?time\b/.test(blob)) return 'PART_TIME';
  if (/\bcontract(?:ual)?\b|\bconsolidated\b|\bwalk[\s-]?in\b/.test(blob)) return 'CONTRACTOR';
  if (/\btemporary\b|\bguest faculty\b|\bshort[\s-]?term\b/.test(blob)) return 'TEMPORARY';
  return 'FULL_TIME';
}

function escapeHtmlAttr(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildJobHtmlDescription(row) {
  const parts = [];
  if (row.summary_en) parts.push(`<p>${escapeHtmlAttr(row.summary_en)}</p>`);
  const bullets = [];
  if (row.organisation_en) bullets.push(`<li><strong>Organization:</strong> ${escapeHtmlAttr(row.organisation_en)}</li>`);
  if (Number(row.total_vacancies || 0) > 0) bullets.push(`<li><strong>Total Vacancies:</strong> ${Number(row.total_vacancies)}</li>`);
  if (row.qualification_summary || row.qualification_level) {
    bullets.push(`<li><strong>Eligibility:</strong> ${escapeHtmlAttr(row.qualification_summary || row.qualification_level)}</li>`);
  }
  if (row.salary_pay_scale) bullets.push(`<li><strong>Remuneration / Pay:</strong> ${escapeHtmlAttr(row.salary_pay_scale)}</li>`);
  if (row.location_district) bullets.push(`<li><strong>Location:</strong> ${escapeHtmlAttr(row.location_district)}, Odisha</li>`);
  if (row.last_date) bullets.push(`<li><strong>Last / Walk-in Date:</strong> ${escapeHtmlAttr(row.last_date)}</li>`);
  if (row.advt_number) bullets.push(`<li><strong>Advertisement No.:</strong> ${escapeHtmlAttr(row.advt_number)}</li>`);
  if (bullets.length) parts.push(`<ul>${bullets.join('')}</ul>`);
  return parts.join('') || `<p>${escapeHtmlAttr(row.title_en || 'Official Odisha Recruitment Notice')}</p>`;
}

export function buildJobDetailJsonLdBlocks(row, origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String(row.slug || row.id || '').trim();
  const canonical = `${cleanOrigin}/jobs/${encodeURIComponent(slug)}`;
  const title = cleanHeadline(row.title_en || 'CS Odisha Notice', 110);
  const summary = String(row.summary_en || row.title_en || '').trim();
  const datePosted = toIso8601Ist(row.published_at || row.created_at || row.updated_at || new Date().toISOString(), false);
  const dateModified = toIso8601Ist(row.updated_at || row.published_at || row.created_at || new Date().toISOString(), false);
  const validThrough = toIso8601Ist(row.last_date || row.expires_at || row.exam_date || '', true);
  const coverUrl = toAbsoluteHttpsUrl(row.cover_image_url || row.cover_image, cleanOrigin) || FALLBACK_COVER_URL;

  const orgName = String(row.organisation_en || row.sector_badge || 'Government of Odisha').trim();
  const officialPortal = toAbsoluteHttpsUrl(row.official_website_url || row.official_apply_url || '', cleanOrigin);
  const pdfOrResultUrl = toAbsoluteHttpsUrl(
    row.notification_pdf_url || row.result_url || row.notification_url || row.official_website_url || '',
    cleanOrigin
  );

  const stage = String(row.lifecycle_stage || '').toLowerCase();
  const isResult = stage === 'result';
  const isExamNotice = ['admit_card', 'exam_date', 'answer_key', 'exam_update'].includes(stage);
  const sectionName = isResult ? 'Results' : (isExamNotice ? 'Exams & Admit Cards' : 'Jobs');
  const sectionUrl = isResult ? `${cleanOrigin}/study-library/exams-results/` : (isExamNotice ? `${cleanOrigin}/study-library/exams-results/` : `${cleanOrigin}/jobs/`);

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: sectionName, item: sectionUrl },
      { '@type': 'ListItem', position: 3, name: title, item: canonical }
    ]
  };

  const newsArticleLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: title,
    description: summary,
    image: [coverUrl],
    datePublished: datePosted,
    dateModified,
    author: {
      '@type': 'Organization',
      name: 'Common Sense Odisha Editorial Desk',
      url: `${cleanOrigin}/about/`
    },
    publisher: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      url: `${cleanOrigin}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${cleanOrigin}/assets/img/cso-logo-192.png`
      }
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical
    }
  };
  if (pdfOrResultUrl) {
    newsArticleLd.isBasedOn = pdfOrResultUrl;
    newsArticleLd.citation = pdfOrResultUrl;
  }

  // v517: Auto-strip JobPosting JSON-LD once a drive is expired or closed (Google Search Central compliance)
  const todayIso = new Date().toISOString().slice(0, 10);
  const rowLastDate = String(row.final_last_date || row.last_date || '').trim().slice(0, 10);
  const rowStage = String(row.lifecycle_stage || '').trim().toLowerCase();
  const isExpiredOrClosed = rowStage === 'closed' || (rowLastDate && /^\d{4}-\d{2}-\d{2}$/.test(rowLastDate) && rowLastDate < todayIso);

  if (!isVacancyJobPosting(row) || isExpiredOrClosed) {
    return [newsArticleLd, breadcrumbLd];
  }

  const rawLoc = String(row.location_district || '').trim();
  const locality = (!rawLoc || /^all\s+(odisha|india)$/i.test(rawLoc)) ? 'Bhubaneswar' : rawLoc;
  const hiringOrganization = {
    '@type': 'Organization',
    name: orgName
  };
  if (officialPortal && /^https:\/\//i.test(officialPortal)) {
    hiringOrganization.sameAs = officialPortal;
  }

  const jobPostingLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title,
    description: buildJobHtmlDescription(row),
    datePosted,
    hiringOrganization,
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: locality,
        addressRegion: 'Odisha',
        addressCountry: 'IN'
      }
    },
    employmentType: mapEmploymentType(row),
    identifier: {
      '@type': 'PropertyValue',
      name: orgName,
      value: String(row.advt_number || slug).trim()
    },
    directApply: Boolean(row.official_apply_url && /^https:\/\//i.test(row.official_apply_url) && !/walk[\s-]?in/i.test(String(row.selection_mode || ''))),
    url: canonical
  };
  if (validThrough) {
    jobPostingLd.validThrough = validThrough;
  }
  // v466: TELECOMMUTE strictly for 100% remote roles (never for on-site / walk-in postings)
  const remoteHay = `${row.title_en || ''} ${row.location_district || ''} ${row.selection_mode || ''}`;
  const isFullyRemote = /\b(100%\s*remote|fully\s*remote|work\s*from\s*home|wfh|remote\s*(role|job|position|work))\b/i.test(remoteHay)
    && !/walk[\s-]?in|on[\s-]?site|hybrid/i.test(remoteHay);
  if (isFullyRemote) {
    jobPostingLd.jobLocationType = 'TELECOMMUTE';
    jobPostingLd.applicantLocationRequirements = { '@type': 'Country', name: 'IN' };
    delete jobPostingLd.jobLocation;
  } else {
    const isCentral = /central|all\s*india|upsc|ssc|rrb|ibps|nta/i.test(`${row.organisation_en || ''} ${row.location_district || ''} ${row.geo_scope || ''}`);
    jobPostingLd.applicantLocationRequirements = isCentral
      ? { '@type': 'Country', name: 'IN' }
      : { '@type': 'State', name: 'Odisha' };
  }
  const qualStr = String(row.qualification_summary || row.qualification_level || '').trim();
  if (qualStr) {
    jobPostingLd.qualifications = qualStr;
  }
  const payRaw = String(row.salary_pay_scale || row.pay_level_text || '').trim();
  const minSalNum = Number(row.salary_min || 0);
  const maxSalNum = Number(row.salary_max || 0);
  if (minSalNum >= 1000) {
    jobPostingLd.baseSalary = {
      '@type': 'MonetaryAmount',
      currency: 'INR',
      value: maxSalNum > minSalNum
        ? { '@type': 'QuantitativeValue', minValue: minSalNum, maxValue: maxSalNum, unitText: 'MONTH' }
        : { '@type': 'QuantitativeValue', value: minSalNum, unitText: 'MONTH' }
    };
  } else if (payRaw) {
    const nums = payRaw.replace(/,/g, '').match(/\b(\d{4,7})\b/g);
    if (nums && nums.length) {
      const vals = nums.map(Number).filter((n) => n >= 1000 && n <= 5000000);
      if (vals.length) {
        const minV = Math.min(...vals);
        const maxV = Math.max(...vals);
        const unitText = /per\s+day|daily|per\s+class|per\s+lecture/i.test(payRaw)
          ? 'DAY'
          : (/per\s+annum|yearly|annual/i.test(payRaw) ? 'YEAR' : 'MONTH');
        jobPostingLd.baseSalary = {
          '@type': 'MonetaryAmount',
          currency: 'INR',
          value: minV === maxV
            ? { '@type': 'QuantitativeValue', value: minV, unitText }
            : { '@type': 'QuantitativeValue', minValue: minV, maxValue: maxV, unitText }
        };
      }
    }
  }

  // v545: Bilingual-ready FAQPage JSON-LD for Google Rich Results
  const faqEntities = [
    {
      '@type': 'Question',
      name: `What is the last date to apply for ${title}?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: rowLastDate
          ? `The authoritative closing date for ${title} is ${rowLastDate} (IST). Verify official updates on ${officialPortal || orgName}.`
          : `Check the official ${orgName} notification PDF for the exact application deadline.`
      }
    },
    {
      '@type': 'Question',
      name: `How many vacancies and what is the pay scale for ${title}?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${Number(row.total_vacancies || 0) > 0 ? `Total vacancies: ${row.total_vacancies}. ` : ''}${payRaw ? `Pay scale: ${payRaw}.` : 'Pay scale is as per official Government of Odisha / recruiting board norms.'}`
      }
    }
  ];
  if (row.age_cutoff_date || row.qualification_summary) {
    faqEntities.push({
      '@type': 'Question',
      name: `What is the eligibility & age cutoff for ${title}?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${row.qualification_summary ? `Qualification: ${row.qualification_summary}. ` : ''}${row.age_cutoff_date ? `Age cutoff date: ${row.age_cutoff_date} (with Odisha SEBC/SC/ST/Women/PwD relaxations as applicable).` : 'Verify age limits in the official advertisement PDF.'}`
      }
    });
  }
  const faqPageLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqEntities
  };

  return [jobPostingLd, newsArticleLd, breadcrumbLd, faqPageLd];
}

/**
 * v546: Build valid NewsArticle + Event + FAQPage + BreadcrumbList JSON-LD blocks
 * for public /exam-updates/<slug> pages.
 */
export function buildExamUpdateJsonLdBlocks(item, meta = {}, origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String((item && item.slug) || '').trim();
  const canonical = `${cleanOrigin}/exam-updates/${encodeURIComponent(slug)}`;
  const title = cleanHeadline((item && item.title_en) || 'Odisha Exam Update', 110);
  const summary = String((item && item.summary_en) || `${title} official exam notification, schedule, admit card, answer key & result details on Common Sense Odisha.`).trim();
  const board = String((meta && meta.conducting_body) || (item && item.conducting_body) || 'Government of Odisha Exam Authority').trim();
  const examDate = String((meta && meta.exam_date) || (item && item.exam_event_date) || '').trim().slice(0, 10);
  const objectionEnd = String((meta && meta.objection_end) || '').trim().slice(0, 10);
  const creds = String((meta && meta.login_credentials) || '').trim();
  const officialUrl = toAbsoluteHttpsUrl((meta && meta.direct_portal_url) || (item && item.official_url) || '', cleanOrigin);
  const pdfUrl = toAbsoluteHttpsUrl((meta && meta.official_pdf_url) || (item && item.pdf_url) || '', cleanOrigin);
  const datePublished = toIso8601Ist((item && item.created_at) || (item && item.updated_at) || new Date().toISOString()) || new Date().toISOString();
  const dateModified = toIso8601Ist((item && item.updated_at) || (item && item.created_at) || new Date().toISOString()) || datePublished;
  const cat = String((item && item.category) || 'exam-dates').trim();
  const catNames = {
    'exam-dates': 'Exam Dates',
    'admit-cards': 'Admit Cards',
    'answer-keys': 'Answer Keys',
    results: 'Results'
  };
  const catLabel = catNames[cat] || 'Exam Updates';

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: 'Exam Updates', item: `${cleanOrigin}/exam-updates/` },
      { '@type': 'ListItem', position: 3, name: catLabel, item: `${cleanOrigin}/exam-updates/${cat}/` },
      { '@type': 'ListItem', position: 4, name: title, item: canonical }
    ]
  };

  const newsArticleLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: title,
    description: summary,
    image: [FALLBACK_COVER_URL],
    datePublished,
    dateModified,
    author: {
      '@type': 'Organization',
      name: 'Common Sense Odisha Editorial Desk',
      url: `${cleanOrigin}/about/`
    },
    publisher: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      url: `${cleanOrigin}/`,
      logo: {
        '@type': 'ImageObject',
        url: PUBLISHER_LOGO_URL
      }
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical
    }
  };
  if (pdfUrl || officialUrl) {
    newsArticleLd.isBasedOn = pdfUrl || officialUrl;
    newsArticleLd.citation = officialUrl || pdfUrl;
  }

  const blocks = [newsArticleLd];

  if (examDate && /^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: title,
      description: summary,
      startDate: `${examDate}T09:00:00+05:30`,
      endDate: `${examDate}T18:00:00+05:30`,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: 'Examination Centres across Odisha',
        address: {
          '@type': 'PostalAddress',
          addressRegion: 'Odisha',
          addressCountry: 'IN'
        }
      },
      organizer: {
        '@type': 'Organization',
        name: board,
        url: officialUrl || `${cleanOrigin}/exam-updates/`
      },
      url: canonical
    });
  }

  blocks.push({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What is the official date for ${title}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: examDate
            ? `The scheduled date for ${title} by ${board} is ${examDate} (IST).${objectionEnd ? ` Answer key objection window closes on ${objectionEnd}.` : ''}`
            : `Verify the exact schedule in the official ${board} notification PDF linked on this page.`
        }
      },
      {
        '@type': 'Question',
        name: `What login credentials are required to download ${title}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: creds
            ? `Candidates need ${creds} to sign in on the official ${board} portal.`
            : `Keep your Application / Registration Number, Date of Birth, and OTR Password ready before opening the official ${board} portal.`
        }
      }
    ]
  });
  blocks.push(breadcrumbLd);
  return blocks;
}

/**
 * v547: Build valid Article + EducationalOccupationalProgram + HowTo + FAQPage + BreadcrumbList JSON-LD
 * for public /careers/<slug> detail pages.
 */
export function buildCareerDetailJsonLdBlocks(item, meta = {}, origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String((item && item.slug) || '').trim();
  const canonical = `${cleanOrigin}/careers/${encodeURIComponent(slug)}`;
  const title = cleanHeadline((item && item.title_en) || 'Odisha Career Guide', 110);
  const summary = String((item && item.summary_en) || `${title} — complete Odisha eligibility, NCrF pathway, ORSP pay scale, institutes & 2026 action checklist.`).trim();
  const datePublished = toIso8601Ist((item && item.created_at) || (item && item.updated_at) || new Date().toISOString()) || new Date().toISOString();
  const dateModified = toIso8601Ist((item && item.updated_at) || (item && item.created_at) || new Date().toISOString()) || datePublished;
  const qualTier = String((meta && meta.qualification_tier) || (item && item.qualification_tier) || '').trim();
  const ncrf = String((meta && meta.ncrf_level) || '').trim();
  const duration = String((meta && meta.duration_text) || '').trim();
  const salary = String((meta && meta.salary_range) || '').trim();
  const orsp = String((meta && meta.orsp_level) || '').trim();
  const portal = String((meta && meta.admission_portal) || '').trim();
  const officialUrl = toAbsoluteHttpsUrl((meta && meta.official_url) || '', cleanOrigin);
  let stepsEn = [];
  try {
    const parsed = JSON.parse((meta && meta.next_steps_en_json) || '[]');
    if (Array.isArray(parsed)) stepsEn = parsed.map((s) => String(s || '').trim()).filter(Boolean);
  } catch {}
  let faqs = [];
  try {
    const parsedFaq = JSON.parse((item && item.faqs_json) || '[]');
    if (Array.isArray(parsedFaq)) faqs = parsedFaq;
  } catch {}

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: summary,
    image: [FALLBACK_COVER_URL],
    datePublished,
    dateModified,
    author: {
      '@type': 'Organization',
      name: 'CSOdisha Career Desk',
      url: `${cleanOrigin}/about/`
    },
    publisher: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      url: `${cleanOrigin}/`,
      logo: {
        '@type': 'ImageObject',
        url: PUBLISHER_LOGO_URL
      }
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical
    }
  };

  const programLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOccupationalProgram',
    name: title,
    description: summary,
    url: canonical,
    provider: {
      '@type': 'Organization',
      name: portal || 'Odisha State & National Institutions',
      url: officialUrl || `${cleanOrigin}/careers/`
    },
    educationalProgramMode: 'full-time',
    occupationalCategory: title
  };
  if (ncrf) programLd.educationalCredentialAwarded = `NCrF ${ncrf}`;
  if (duration) programLd.timeToComplete = duration;
  if (qualTier) programLd.programPrerequisites = `Qualification tier: ${qualTier}`;
  if (salary || orsp) {
    programLd.salaryUponCompletion = {
      '@type': 'MonetaryAmountDistribution',
      currency: 'INR',
      name: [orsp, salary].filter(Boolean).join(' · ')
    };
  }

  const blocks = [articleLd, programLd];

  if (stepsEn.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `Odisha 2026 Action Steps for ${title}`,
      description: summary,
      step: stepsEn.slice(0, 8).map((text, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: `Step ${idx + 1}`,
        text
      }))
    });
  }

  const faqEntities = faqs.length
    ? faqs.slice(0, 6).map((f) => ({
        '@type': 'Question',
        name: String(f.q || f.question || '').trim(),
        acceptedAnswer: { '@type': 'Answer', text: String(f.a || f.answer || '').trim() }
      })).filter((x) => x.name && x.acceptedAnswer.text)
    : [
        {
          '@type': 'Question',
          name: `What is the eligibility & NCrF level for ${title} in Odisha?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${qualTier ? `Minimum qualification tier: ${qualTier}. ` : ''}${ncrf ? `Aligned with NCrF ${ncrf}. ` : ''}${portal ? `Official admissions/recruitment via ${portal}.` : 'Verify current 2026 norms on the official Odisha portal.'}`
          }
        },
        {
          '@type': 'Question',
          name: `What is the expected salary / ORSP pay scale for ${title}?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: [orsp, salary].filter(Boolean).join(' · ') || 'Compensation follows Government of Odisha ORSP 2017 pay matrix or prevailing industry bands.'
          }
        }
      ];

  if (faqEntities.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqEntities
    });
  }

  blocks.push({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: 'Careers', item: `${cleanOrigin}/careers/` },
      { '@type': 'ListItem', position: 3, name: title, item: canonical }
    ]
  });

  return blocks;
}

export function buildJobSsrFallbackArticleHtml(row, origin = SITE_ORIGIN) {
  if (!row || typeof row !== 'object') return '';
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String(row.slug || row.id || '').trim();
  const titleEn = escapeHtmlAttr(row.title_en || 'Odisha Recruitment Notification');
  const titleOr = escapeHtmlAttr(row.title_or || '');
  const org = escapeHtmlAttr(row.organisation_en || row.sector_badge || 'Government of Odisha');
  const district = escapeHtmlAttr(row.location_district || 'All Odisha');
  const advt = escapeHtmlAttr(row.advt_number || '');
  const vacancies = Number(row.total_vacancies || 0);
  const lastDate = escapeHtmlAttr(row.last_date || '');
  const qual = escapeHtmlAttr(row.qualification_summary || row.qualification_level || '');
  const salary = escapeHtmlAttr(row.salary_pay_scale || '');
  const summary = escapeHtmlAttr(row.summary_en || row.title_en || '');
  const pdfUrl = toAbsoluteHttpsUrl(row.notification_pdf_url || row.notification_url || '', cleanOrigin);
  const applyUrl = toAbsoluteHttpsUrl(row.official_apply_url || row.official_website_url || '', cleanOrigin);

  const pills = [];
  if (org) pills.push(`<span class="cso-ssr-detail-article__pill">🏛️ ${org}</span>`);
  if (district) pills.push(`<span class="cso-ssr-detail-article__pill">📍 ${district}, Odisha</span>`);
  if (vacancies > 0) pills.push(`<span class="cso-ssr-detail-article__pill">👥 ${vacancies} Posts</span>`);
  if (lastDate) pills.push(`<span class="cso-ssr-detail-article__pill">📅 Last / Walk-in Date: ${lastDate}</span>`);
  if (advt) pills.push(`<span class="cso-ssr-detail-article__pill">🔖 Ref: ${advt}</span>`);

  const details = [];
  if (qual) details.push(`<p class="cso-ssr-detail-article__summary"><strong>Eligibility / Qualification:</strong> ${qual}</p>`);
  if (salary) details.push(`<p class="cso-ssr-detail-article__summary"><strong>Pay / Remuneration:</strong> ${salary}</p>`);

  const links = [];
  if (pdfUrl) {
    links.push(`<a class="cso-ssr-detail-article__link" href="${escapeHtmlAttr(pdfUrl)}" target="_blank" rel="noopener noreferrer">📄 Official Notification PDF ↗</a>`);
  }
  if (applyUrl && applyUrl !== pdfUrl) {
    links.push(`<a class="cso-ssr-detail-article__link" href="${escapeHtmlAttr(applyUrl)}" target="_blank" rel="noopener noreferrer">🌐 Official Portal ↗</a>`);
  }

  return `<article class="cso-ssr-detail-article" data-cso-ssr-article="1" data-cso-ssr-type="job" data-slug="${escapeHtmlAttr(slug)}">
  <div class="cso-ssr-detail-article__eyebrow">OFFICIAL RECRUITMENT NOTICE · COMMON SENSE ODISHA</div>
  <h1 class="cso-ssr-detail-article__title">${titleEn}</h1>
  ${titleOr ? `<p class="cso-ssr-detail-article__title-or" lang="or">${titleOr}</p>` : ''}
  <div class="cso-ssr-detail-article__meta">${pills.join('')}</div>
  ${summary ? `<p class="cso-ssr-detail-article__summary">${summary}</p>` : ''}
  ${details.join('\n  ')}
  ${links.length ? `<div class="cso-ssr-detail-article__links">${links.join('')}</div>` : ''}
</article>`;
}

/**
 * v548: Build valid GovernmentService + Article + HowTo + FAQPage + BreadcrumbList JSON-LD blocks
 * for public /schemes/<slug> pages. Supports both (row, origin) and (item, meta, origin).
 */
export function buildSchemeDetailJsonLdBlocks(row, metaOrOrigin = SITE_ORIGIN, originArg = SITE_ORIGIN) {
  const meta = (metaOrOrigin && typeof metaOrOrigin === 'object') ? metaOrOrigin : {};
  const resolvedOrigin = typeof metaOrOrigin === 'string' ? metaOrOrigin : originArg;
  const cleanOrigin = String(resolvedOrigin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String((row && (row.slug || row.id)) || '').trim();
  const canonical = `${cleanOrigin}/schemes/${encodeURIComponent(slug)}`;
  const title = cleanHeadline((row && row.title_en) || 'Odisha Government Welfare Scheme', 110);
  const benefit = String((meta && meta.benefit_headline) || (row && (row.benefit_summary_en || row.benefit_amount_summary || row.benefit_headline)) || 'Odisha Government Welfare Scheme').trim();
  const summary = String((row && (row.summary_en || row.benefit_summary_en || row.benefit_headline)) || `${title} official eligibility, DBT benefit, documents required & application steps on Common Sense Odisha.`).trim();
  const dept = String((row && (row.department_en || row.sponsor_level)) || 'Government of Odisha').trim();
  const datePublished = toIso8601Ist((row && (row.published_at || row.created_at || row.updated_at)) || new Date().toISOString(), false);
  const dateModified = toIso8601Ist((meta && meta.updated_at) || (row && (row.updated_at || row.published_at || row.created_at)) || new Date().toISOString(), false);
  const coverUrl = toAbsoluteHttpsUrl((row && (row.cover_image_url || row.cover_image)) || '', cleanOrigin) || FALLBACK_COVER_URL;
  const officialUrl = toAbsoluteHttpsUrl((meta && meta.official_apply_url) || (row && (row.official_apply_url || row.official_portal_url)) || '', cleanOrigin);

  const govServiceLd = {
    '@context': 'https://schema.org',
    '@type': 'GovernmentService',
    name: title,
    alternateName: (row && row.title_or) || undefined,
    description: summary,
    serviceType: String((row && row.benefit_type) || benefit || 'Public Welfare Scheme').trim(),
    provider: {
      '@type': 'GovernmentOrganization',
      name: dept
    },
    areaServed: {
      '@type': 'AdministrativeArea',
      name: 'Odisha, India'
    },
    audience: {
      '@type': 'Audience',
      audienceType: String((row && (row.target_beneficiaries || row.beneficiary_group)) || 'Citizens of Odisha').trim()
    },
    url: canonical
  };
  if (officialUrl) {
    govServiceLd.serviceOperator = {
      '@type': 'GovernmentOrganization',
      name: dept,
      url: officialUrl
    };
    govServiceLd.availableChannel = {
      '@type': 'ServiceChannel',
      serviceUrl: officialUrl,
      serviceLocation: { '@type': 'Place', name: 'Odisha Online Portal & Mo Seva Kendra / CSC' }
    };
  }

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    alternativeHeadline: (row && row.title_or) || undefined,
    description: summary,
    image: [coverUrl],
    url: canonical,
    datePublished,
    dateModified,
    inLanguage: ['en', 'or'],
    author: {
      '@type': 'Organization',
      name: 'Common Sense Odisha Welfare Desk',
      url: `${cleanOrigin}/about/`
    },
    publisher: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      url: `${cleanOrigin}/`,
      logo: {
        '@type': 'ImageObject',
        url: PUBLISHER_LOGO_URL
      }
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical
    }
  };
  if (officialUrl) articleLd.isBasedOn = officialUrl;

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: 'Schemes & Benefits', item: `${cleanOrigin}/schemes/` },
      { '@type': 'ListItem', position: 3, name: title, item: canonical }
    ]
  };

  const rawSteps = Array.isArray(row && row.application_steps) && row.application_steps.length
    ? row.application_steps
    : [
        `Verify Aadhaar e-KYC and NPCI-mapped DBT bank account readiness for ${title}.`,
        'Keep required Odisha documents ready (Aadhaar, Resident/Income Certificate, Bank Passbook).',
        officialUrl
          ? `Submit the application online via the official portal (${officialUrl}) or at a Mo Seva Kendra / CSC.`
          : 'Submit the application via the official Odisha portal or nearest Mo Seva Kendra / CSC.',
        'Track beneficiary approval and DBT installment credit status using the official status-check link.'
      ];
  const howToLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to Apply for ${title}`,
    description: `Step-by-step official application & DBT readiness checklist for ${title} in Odisha.`,
    step: rawSteps.slice(0, 10).map((st, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: `Step ${idx + 1}`,
      text: typeof st === 'string' ? st : String((st && (st.step || st.title || st.text)) || '')
    })).filter((s) => s.text)
  };

  const faqs = Array.isArray(row && row.faqs)
    ? row.faqs.filter((f) => f && (f.q || f.question) && (f.a || f.answer))
    : [];
  const faqEntities = faqs.length
    ? faqs.map((f) => ({
        '@type': 'Question',
        name: String(f.q || f.question).trim(),
        acceptedAnswer: { '@type': 'Answer', text: String(f.a || f.answer).trim() }
      }))
    : [
        {
          '@type': 'Question',
          name: `What is the benefit provided under ${title}?`,
          acceptedAnswer: { '@type': 'Answer', text: benefit }
        },
        {
          '@type': 'Question',
          name: `How do I apply for ${title} in Odisha?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: officialUrl
              ? `Eligible citizens can apply online via the official government portal (${officialUrl}) or through Mo Seva Kendra / CSC with Aadhaar-seeded DBT bank details.`
              : 'Eligible Odisha residents can apply via the official Government of Odisha portal or nearest Mo Seva Kendra / CSC.'
          }
        }
      ];
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqEntities
  };

  return [govServiceLd, articleLd, howToLd, faqLd, breadcrumbLd];
}

/**
 * v549: Build valid LearningResource + Quiz + BreadcrumbList (+ FAQPage) JSON-LD blocks
 * for public /study-library/:category/:subcategory/:slug/ detail pages.
 */
export function buildStudyNoteJsonLdBlocks(note, crumbs = [], origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String((note && note.slug) || '').trim();
  const cat = String((note && note.category_slug) || '').trim();
  const sub = String((note && note.subcategory_slug) || '').trim();
  const canonical = (cat && cat !== 'general-notes')
    ? (sub
        ? `${cleanOrigin}/study-library/${encodeURIComponent(cat)}/${encodeURIComponent(sub)}/${encodeURIComponent(slug)}/`
        : `${cleanOrigin}/study-library/${encodeURIComponent(cat)}/${encodeURIComponent(slug)}/`)
    : `${cleanOrigin}/study-library/${encodeURIComponent(slug)}`;
  const title = cleanHeadline((note && note.title_en) || slug || 'Odisha Study Note', 110);
  const summary = String((note && note.summary_en) || `Bilingual Odisha exam study note on ${title} — Common Sense Odisha.`).trim();
  const mins = Math.max(1, Math.min(120, Number((note && note.reading_minutes) || 5)));

  const learningLd = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: title,
    alternateName: (note && note.title_or) || undefined,
    description: summary,
    url: canonical,
    datePublished: toIso8601Ist((note && (note.created_at || note.updated_at)) || '2026-01-01T00:00:00Z', false),
    dateModified: toIso8601Ist((note && note.updated_at) || new Date().toISOString(), false),
    inLanguage: (note && note.title_or) ? ['en', 'or'] : ['en'],
    educationalLevel: String((note && note.exam_board) || 'Odisha Competitive Exams').trim(),
    learningResourceType: 'StudyGuide',
    timeRequired: `PT${mins}M`,
    isAccessibleForFree: true,
    publisher: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      url: `${cleanOrigin}/`,
      logo: { '@type': 'ImageObject', url: PUBLISHER_LOGO_URL }
    }
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: (Array.isArray(crumbs) && crumbs.length ? crumbs : [
      { label: 'Home', href: '/' },
      { label: 'Study Library', href: '/study-library/' },
      { label: title, href: canonical }
    ]).map((c, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: String(c.label || c.name || 'Study Library'),
      item: String(c.href || c.item || '').startsWith('http') ? String(c.href || c.item) : `${cleanOrigin}${c.href || '/'}`
    }))
  };

  const blocks = [learningLd, breadcrumbLd];

  let mcqs = [];
  if (note && Array.isArray(note.mcqs)) mcqs = note.mcqs;
  else if (note && typeof note.mcqs_json === 'string') {
    try { const parsed = JSON.parse(note.mcqs_json); if (Array.isArray(parsed)) mcqs = parsed; } catch {}
  }

  if (mcqs.length) {
    const quizParts = [];
    const faqEntities = [];
    for (const q of mcqs.slice(0, 10)) {
      const qTxt = String(q?.q_en || q?.question || '').trim();
      if (!qTxt) continue;
      const opts = Array.isArray(q?.options_en) ? q.options_en : (Array.isArray(q?.options) ? q.options : []);
      const ansIdx = Math.max(0, Math.min(3, Number(q?.answer_index ?? q?.answer ?? 0)));
      const ansText = String(opts[ansIdx] || '').trim();
      const expTxt = String(q?.explanation_en || q?.explanation || '').trim();
      const combinedAns = `${ansText ? `Correct Answer: ${ansText}. ` : ''}${expTxt}`.trim();
      if (ansText) {
        quizParts.push({
          '@type': 'Question',
          eduQuestionType: 'Multiple choice',
          text: qTxt,
          acceptedAnswer: { '@type': 'Answer', text: ansText },
          suggestedAnswer: opts.filter((_, oi) => oi !== ansIdx).map((o) => ({ '@type': 'Answer', text: String(o) }))
        });
      }
      if (combinedAns) {
        faqEntities.push({
          '@type': 'Question',
          name: qTxt,
          acceptedAnswer: { '@type': 'Answer', text: combinedAns }
        });
      }
    }
    if (quizParts.length) {
      blocks.push({
        '@context': 'https://schema.org',
        '@type': 'Quiz',
        name: `${title} — Practice Quiz`,
        about: { '@type': 'Thing', name: title },
        educationalAlignment: {
          '@type': 'AlignmentObject',
          alignmentType: 'educationalSubject',
          targetName: String((note && note.subject_tag) || (note && note.exam_board) || 'Odisha Competitive Exams')
        },
        hasPart: quizParts
      });
    }
    if (faqEntities.length) {
      blocks.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqEntities
      });
    }
  }

  return blocks;
}

/**
 * v550: Build valid WebApplication + HowTo + FAQPage + BreadcrumbList JSON-LD blocks
 * for public /utilities/<slug> standalone calculator & citizen utility pages.
 */
export function buildUtilityToolJsonLdBlocks(tool, origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String((tool && (tool.slug || tool.tool_key)) || '').trim();
  const canonical = `${cleanOrigin}/utilities/${encodeURIComponent(slug)}`;
  const title = cleanHeadline((tool && (tool.h1 || tool.title_en)) || 'Odisha Citizen & Exam Utility', 110);
  const desc = String((tool && (tool.desc || tool.summary_en)) || `${title} — free 100% on-device utility for Odisha citizens and exam aspirants on Common Sense Odisha.`).trim();
  const dateModified = toIso8601Ist((tool && tool.updated_at) || '2026-12-01', false) || '2026-12-01T09:00:00+05:30';

  const webAppLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${title} — Common Sense Odisha`,
    alternateName: (tool && tool.title_or) || undefined,
    url: canonical,
    description: desc,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires HTML5-compliant modern browser',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    dateModified,
    publisher: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      url: `${cleanOrigin}/`,
      logo: { '@type': 'ImageObject', url: PUBLISHER_LOGO_URL }
    }
  };

  const rawSteps = Array.isArray(tool && tool.rules) && tool.rules.length
    ? tool.rules
    : [
        `Open ${title} on Common Sense Odisha (100% on-device — zero file uploads).`,
        'Enter your Odisha exam, pay, land, or citizen details and choose an official preset.',
        'Verify the live result and export/save or cross-check against the official Odisha .gov.in portal.'
      ];
  const howToLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use ${title}`,
    description: desc,
    step: rawSteps.slice(0, 8).map((st, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: `Step ${idx + 1}`,
      text: String(st || '').trim()
    })).filter((s) => s.text)
  };

  let faqs = [];
  if (tool && Array.isArray(tool.faqs) && tool.faqs.length) {
    faqs = tool.faqs;
  } else if (tool && typeof tool.faqs_json === 'string') {
    try { const parsed = JSON.parse(tool.faqs_json); if (Array.isArray(parsed)) faqs = parsed; } catch {}
  }
  const faqEntities = faqs.length
    ? faqs.slice(0, 6).map((f) => ({
        '@type': 'Question',
        name: String(f.q || f.question || '').trim(),
        acceptedAnswer: { '@type': 'Answer', text: String(f.a || f.answer || '').trim() }
      })).filter((x) => x.name && x.acceptedAnswer.text)
    : [
        {
          '@type': 'Question',
          name: String((tool && tool.faqQ) || `Is ${title} free and private to use?`),
          acceptedAnswer: {
            '@type': 'Answer',
            text: String((tool && tool.faqA) || 'Yes. All 24 CSOdisha utilities run 100% on-device inside your browser with zero uploads and zero login required.')
          }
        }
      ];

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqEntities
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: 'Utilities', item: `${cleanOrigin}/utilities/` },
      { '@type': 'ListItem', position: 3, name: title, item: canonical }
    ]
  };

  return [webAppLd, howToLd, faqLd, breadcrumbLd];
}

/**
 * v551: Build strict 2026 Google Rich Results JSON-LD for /community/q/<slug>/ single-thread pages:
 *  - Emits QAPage (mainEntity: Question, answerCount, acceptedAnswer / suggestedAnswer) + BreadcrumbList
 *    ONLY on single-question interactive Q&A threads (post_type === 'doubt').
 *  - Emits DiscussionForumPosting + BreadcrumbList on general review, story & logistics discussion threads.
 *  - NEVER applies QAPage to static FAQ lists.
 */
export function buildCommunityThreadJsonLdBlocks(post, replies = [], origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String((post && (post.slug || post.ticket_code || post.id)) || '').trim();
  const canonical = `${cleanOrigin}/community/q/${encodeURIComponent(slug)}/`;
  const title = cleanHeadline((post && (post.title || post.title_en)) || 'Odisha Aspirant Community Discussion', 110);
  const body = String((post && (post.body || post.body_en)) || title).trim();
  const authorName = String((post && (post.author_name || post.author_display_name)) || 'Odisha Aspirant').trim();
  const dateCreated = toIso8601Ist((post && post.created_at) || new Date().toISOString(), false) || new Date().toISOString();
  const dateModified = toIso8601Ist((post && (post.updated_at || post.created_at)) || dateCreated, false) || dateCreated;
  const upvotes = Math.max(0, Number((post && post.upvotes) || 0));
  const kind = String((post && (post.post_type || post.post_kind)) || 'doubt').toLowerCase();

  const officialText = String((post && (post.mentor_reply_en || post.admin_reply)) || '').trim();
  const officialBadge = String((post && (post.mentor_badge || post.replied_by)) || 'CSOdisha Verified Mentor').trim();
  const approvedReplies = Array.isArray(replies) ? replies.filter((r) => r && String(r.body || '').trim()) : [];

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: 'Community & Aspirant Forum', item: `${cleanOrigin}/community/` },
      { '@type': 'ListItem', position: 3, name: title, item: canonical }
    ]
  };

  if (kind === 'doubt') {
    const suggestedAnswers = approvedReplies.slice(0, 10).map((r, idx) => ({
      '@type': 'Answer',
      text: String(r.body || '').trim(),
      url: `${canonical}#reply-${r.id || idx + 1}`,
      dateCreated: toIso8601Ist(r.created_at || dateModified, false) || dateModified,
      upvoteCount: Math.max(0, Number(r.upvotes || 0)),
      author: {
        '@type': r.is_official ? 'Organization' : 'Person',
        name: String(r.author_name || 'Odisha Aspirant').trim()
      }
    }));

    const acceptedAnswer = officialText
      ? {
          '@type': 'Answer',
          text: officialText,
          url: `${canonical}#official-answer`,
          dateCreated: dateModified,
          upvoteCount: upvotes,
          author: {
            '@type': 'Organization',
            name: officialBadge,
            url: `${cleanOrigin}/about/`
          }
        }
      : undefined;

    const totalAnswers = (acceptedAnswer ? 1 : 0) + suggestedAnswers.length;
    const questionNode = {
      '@type': 'Question',
      name: title,
      text: body,
      answerCount: totalAnswers,
      upvoteCount: upvotes,
      dateCreated,
      dateModified,
      author: { '@type': 'Person', name: authorName },
      url: canonical
    };
    if (acceptedAnswer) questionNode.acceptedAnswer = acceptedAnswer;
    if (suggestedAnswers.length) questionNode.suggestedAnswer = suggestedAnswers;

    const qaPageLd = {
      '@context': 'https://schema.org',
      '@type': 'QAPage',
      mainEntity: questionNode
    };
    return [qaPageLd, breadcrumbLd];
  }

  const comments = [];
  if (officialText) {
    comments.push({
      '@type': 'Comment',
      text: officialText,
      datePublished: dateModified,
      author: { '@type': 'Organization', name: officialBadge, url: `${cleanOrigin}/about/` }
    });
  }
  approvedReplies.slice(0, 10).forEach((r) => {
    comments.push({
      '@type': 'Comment',
      text: String(r.body || '').trim(),
      datePublished: toIso8601Ist(r.created_at || dateModified, false) || dateModified,
      author: { '@type': r.is_official ? 'Organization' : 'Person', name: String(r.author_name || 'Odisha Aspirant').trim() }
    });
  });

  const forumPostLd = {
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    headline: title,
    text: body,
    url: canonical,
    datePublished: dateCreated,
    dateModified,
    author: { '@type': 'Person', name: authorName },
    interactionStatistic: {
      '@type': 'InteractionCounter',
      interactionType: 'https://schema.org/LikeAction',
      userInteractionCount: upvotes
    },
    ...(comments.length ? { comment: comments } : {})
  };

  return [forumPostLd, breadcrumbLd];
}

/**
 * v553: Build valid Course + BreadcrumbList JSON-LD blocks for /candidate-hub/ Student LMS courses.
 */
export function buildLmsCourseJsonLdBlocks(courses = [], origin = SITE_ORIGIN) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const list = Array.isArray(courses) && courses.length
    ? courses
    : [
        {
          title: 'OPSC OAS Prelims & Mains Foundation',
          summary_en: 'Complete Odisha Civil Services Prelims GS-I/CSAT and Mains Odisha Geography, History, Polity & Ethics roadmap.',
          exam_track: 'OPSC OAS'
        },
        {
          title: 'OSSC CGL & Departmental Cadres Complete Track',
          summary_en: 'Speed Arithmetic, Data Interpretation, Logical Reasoning & Computer Awareness tailored for OSSC CGLRE multi-shift CBT.',
          exam_track: 'OSSC CGLRE'
        },
        {
          title: 'OSSSC RI / ARI / Amin / Forest Guard Batch',
          summary_en: 'District-cadre OSSSC CRE syllabus coverage across Odia Grammar, English, Mathematics, Computer & Odisha GK.',
          exam_track: 'OSSSC Combined'
        },
        {
          title: 'OTET / OSSTET / CTET & ITEP Pedagogy Foundation',
          summary_en: 'Child Development, School Pedagogy, NEP 2020 and Odia/English language drills for Odisha teaching & ITEP aspirants.',
          exam_track: 'OAVS / Teaching'
        }
      ];

  const courseBlocks = list.slice(0, 8).map((c) => ({
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: cleanHeadline(c.title || c.title_en || 'Odisha Competitive Exam Cohort Course', 110),
    description: String(c.summary_en || c.module_label || 'Free bilingual Odisha exam preparation cohort on Common Sense Odisha.').trim(),
    provider: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      sameAs: `${cleanOrigin}/`
    },
    inLanguage: ['en', 'or'],
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', category: 'Free', price: '0', priceCurrency: 'INR' },
    url: `${cleanOrigin}/candidate-hub/`
  }));

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: 'Student Dashboard & Courses', item: `${cleanOrigin}/candidate-hub/` }
    ]
  };

  return [...courseBlocks, breadcrumbLd];
}

export function buildSchemeSsrFallbackArticleHtml(row, origin = SITE_ORIGIN) {
  if (!row || typeof row !== 'object') return '';
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String(row.slug || row.id || '').trim();
  const titleEn = escapeHtmlAttr(row.title_en || 'Odisha Welfare Scheme');
  const titleOr = escapeHtmlAttr(row.title_or || '');
  const dept = escapeHtmlAttr(row.department_en || 'Government of Odisha');
  const benefit = escapeHtmlAttr(row.benefit_headline || '');
  const summary = escapeHtmlAttr(row.summary_en || row.benefit_headline || row.title_en || '');
  const officialUrl = toAbsoluteHttpsUrl(row.official_apply_url || row.official_portal_url || '', cleanOrigin);

  const pills = [
    `<span class="cso-ssr-detail-article__pill">🏛️ ${dept}</span>`
  ];
  if (benefit) pills.push(`<span class="cso-ssr-detail-article__pill">💰 ${benefit}</span>`);
  if (row.application_mode) pills.push(`<span class="cso-ssr-detail-article__pill">📋 ${escapeHtmlAttr(row.application_mode)}</span>`);

  return `<article class="cso-ssr-detail-article" data-cso-ssr-article="1" data-cso-ssr-type="scheme" data-slug="${escapeHtmlAttr(slug)}">
  <div class="cso-ssr-detail-article__eyebrow">GOVERNMENT WELFARE SCHEME · COMMON SENSE ODISHA</div>
  <h1 class="cso-ssr-detail-article__title">${titleEn}</h1>
  ${titleOr ? `<p class="cso-ssr-detail-article__title-or" lang="or">${titleOr}</p>` : ''}
  <div class="cso-ssr-detail-article__meta">${pills.join('')}</div>
  ${summary ? `<p class="cso-ssr-detail-article__summary">${summary}</p>` : ''}
  ${officialUrl ? `<div class="cso-ssr-detail-article__links"><a class="cso-ssr-detail-article__link" href="${escapeHtmlAttr(officialUrl)}" target="_blank" rel="noopener noreferrer">🌐 Official Scheme Portal ↗</a></div>` : ''}
</article>`;
}

export function buildGuideDetailJsonLdBlocks(guide, origin = SITE_ORIGIN, categoryLabelEn = 'Exam Strategy', faqs = []) {
  const cleanOrigin = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const slug = String(guide.slug || guide.id || '').trim();
  const canonical = `${cleanOrigin}/guides/${encodeURIComponent(slug)}`;
  const headline = cleanHeadline(guide.title_en || 'CS Odisha Guide', 110);
  const coverUrl = toAbsoluteHttpsUrl(guide.cover_image, cleanOrigin) || FALLBACK_COVER_URL;
  const datePublished = toIso8601Ist(guide.created_at || guide.updated_at || new Date().toISOString(), false);
  const dateModified = toIso8601Ist(guide.updated_at || guide.created_at || new Date().toISOString(), false);

  const links = Array.isArray(guide.links) ? guide.links : [];
  const pdfs = Array.isArray(guide.pdfs) ? guide.pdfs : [];
  const officialSource =
    (pdfs[0] && toAbsoluteHttpsUrl(pdfs[0].url, cleanOrigin)) ||
    (links.find((l) => l && l.is_official && l.url) && toAbsoluteHttpsUrl(links.find((l) => l && l.is_official && l.url).url, cleanOrigin)) ||
    '';

  const newsArticleLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline,
    alternativeHeadline: guide.title_or || undefined,
    description: String(guide.summary_en || guide.title_en || '').trim(),
    image: [coverUrl],
    datePublished,
    dateModified,
    articleSection: categoryLabelEn,
    keywords: guide.tags || undefined,
    inLanguage: ['en', 'or'],
    author: {
      '@type': 'Organization',
      name: 'Common Sense Odisha Editorial Desk',
      url: `${cleanOrigin}/about/`
    },
    publisher: {
      '@type': 'Organization',
      name: 'Common Sense Odisha',
      url: `${cleanOrigin}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${cleanOrigin}/assets/img/cso-logo-192.png`
      }
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical
    }
  };
  if (officialSource) {
    newsArticleLd.isBasedOn = officialSource;
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanOrigin}/` },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: `${cleanOrigin}/guides/` },
      { '@type': 'ListItem', position: 3, name: headline, item: canonical }
    ]
  };

  const blocks = [newsArticleLd, breadcrumbLd];
  if (Array.isArray(faqs) && faqs.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer }
      }))
    });
  }
  return blocks;
}

export function injectJsonLdAndMetaIntoHtml(baseHtml, {
  title,
  description,
  body = '',
  canonical,
  ogImage,
  ogType = 'article',
  publishedTime = '',
  modifiedTime = '',
  origin = SITE_ORIGIN,
  jsonLdBlocks = []
}) {
  let html = stripExistingSocialMetaTags(String(baseHtml || ''));
  const safeTitle = escapeHtmlAttr(title || 'Common Sense Odisha');
  const safeDesc = escapeHtmlAttr(description || '');
  const safeCanon = escapeHtmlAttr(canonical || '');

  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle} | Common Sense Odisha</title>`);
  }
  if (safeDesc && /<meta\s+name="description"[^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${safeDesc}">`);
  }
  if (safeCanon) {
    if (/<link\s+rel="canonical"[^>]*>/i.test(html)) {
      html = html.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${safeCanon}">`);
    } else {
      html = html.replace(/<\/head>/i, `  <link rel="canonical" href="${safeCanon}">\n</head>`);
    }
  }

  const socialMeta = buildSocialMetaTags({
    origin,
    ogType,
    url: canonical,
    title,
    description,
    body,
    image: ogImage,
    imageAlt: title,
    publishedTime,
    modifiedTime
  });

  const ldScripts = (Array.isArray(jsonLdBlocks) ? jsonLdBlocks : [])
    .map((b) => `<script type="application/ld+json">${serializeJsonLd(b)}</script>`)
    .join('\n  ');

  return html.replace(/<\/head>/i, `  ${socialMeta}\n  ${ldScripts}\n</head>`);
}

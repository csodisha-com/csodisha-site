/**
 * Cloudflare Worker Entrypoint (_worker.js)
 * Strictly authenticates against Cloudflare D1 with zero simulation/mocking.
 */

import { onRequestGet as handleHealthGet, onRequestOptions as handleHealthOptions } from './functions/api/health.js';
import { onRequestPost as handleRegisterPost, onRequestOptions as handleRegisterOptions } from './functions/api/auth/register.js';
import { onRequestPost as handleVerifyOtpPost, onRequestOptions as handleVerifyOtpOptions } from './functions/api/auth/verify-otp.js';
import { onRequestGet as handleVerifyLinkGet, onRequestOptions as handleVerifyLinkOptions } from './functions/api/auth/verify-link.js';
import { onRequestGet as handleMeGet, onRequestOptions as handleMeOptions } from './functions/api/auth/me.js';
import { onRequestPost as handleLogoutPost, onRequestOptions as handleLogoutOptions } from './functions/api/auth/logout.js';
import { onRequestPost as handleForgotPasswordPost, onRequestOptions as handleForgotPasswordOptions } from './functions/api/auth/forgot-password.js';
import { onRequestPost as handleVerifyResetOtpPost, onRequestOptions as handleVerifyResetOtpOptions } from './functions/api/auth/verify-reset-otp.js';
import { onRequestPost as handleResetPasswordPost, onRequestOptions as handleResetPasswordOptions } from './functions/api/auth/reset-password.js';
import { onRequestPost as handleVerifyResetTokenPost, onRequestOptions as handleVerifyResetTokenOptions } from './functions/api/auth/verify-reset-token.js';
import { handleGoogleAuthStart, handleGoogleAuthCallback } from './functions/api/auth/google.js';
import { handleAdminEmailOtpVerify, handleAdminEmailOtpResend } from './functions/api/auth/admin-email-otp.js';
import {
  hasEmailProviderSecret,
  getEmailProviderName,
  isAdminEmailOtpEnabled,
  createAndSendAdminEmailOtp
} from './functions/_lib/admin-email-otp.js';
import {
  checkRateLimit,
  createSession,
  buildSessionCookie,
  constantTimeEqual,
  findAuthUserByIdentifier
} from './functions/api/auth/_utils.js';
import { handleAdminApi } from './functions/api/admin/_router.js';
import { isTwoFactorConfigured, canSendOtp, issueOtp, deliverOtp, verifyTwoFactor, OTP_RESEND_SECONDS } from './functions/_lib/admin-2fa.js';
import { checkReadOnlyFreezeGuard } from './functions/_lib/ops-sentinel.js';
import { runScheduledBackupPolicy } from './functions/_lib/ops-hygiene.js';
import { runLifecycleMaintenance } from './functions/api/admin/_cron.js';
import { handleContent } from './functions/api/content/_public.js';
import { handleSitemapXml, handleRssFeed, handleRobotsTxt, handleLlmsTxt, resolveDeepLinkMeta, rewriteHtmlWithMeta } from './functions/api/content/_seo.js';
import { getPublishedPage, getPageRedirect, getExpiredRedirect, renderDynamicPage, applyPageOverrides, publishDueScheduledPages, getSitewide } from './functions/_lib/site-pages.js';
import { handleUserApi } from './functions/api/user/_router.js';
import { handleMedia } from './functions/api/media/_serve.js';
import { handleAdminPage } from './functions/_lib/admin-pages.js';
import { handlePublicStudyLibraryRoute } from './functions/_lib/study-library-ssr.js';
import { handlePublicStudyItemsApi, handlePublicStudySuggestApi, handleStudyLibrarySitemapXml } from './functions/_lib/study-library-studio.js';
import { handlePublicEduResourcesApi } from './functions/_lib/edu-resources-batch1.js';
import { handlePublicEduTaxonomyApi, handlePublicEduExaminationsApi } from './functions/_lib/edu-resources-batch2.js';
import { handlePublicEduAdmitResultsApi, handlePublicEduSyllabiApi, handlePublicEduPyqsApi } from './functions/_lib/edu-resources-batch3.js';
import { handlePublicEduQuizzesApi, handlePublicEduMockTestsApi, handlePublicEduAnswerKeysApi, handlePublicEduCollectionsApi, handlePublicEduAssessmentGradeApi } from './functions/_lib/edu-resources-batch4.js';
import { handlePublicFinanceCatalogApi } from './functions/_lib/payments-finance-batch2.js';
import { handlePublicEduScholarshipsApi, handlePublicEduCareersApi } from './functions/_lib/edu-resources-batch5.js';
import { handlePublicEduStudentHubApi, handlePublicEduToolsApi } from './functions/_lib/edu-resources-batch6.js';
import { handlePublicNavConfigApi } from './functions/_lib/categories-nav-batch1.js';
import { invalidateAllPublicCaches } from './functions/_lib/edge-cache-invalidator.js';
import { getPublishedNavBatch2Config } from './functions/_lib/categories-nav-batch2.js';
import { getPublishedNavBatch3Config } from './functions/_lib/categories-nav-batch3.js';
import { handlePublicJobsRoute } from './functions/_lib/jobs-directory-ssr.js';
import {
  buildJobDetailJsonLdBlocks,
  buildJobSsrFallbackArticleHtml,
  buildSchemeDetailJsonLdBlocks,
  buildSchemeSsrFallbackArticleHtml,
  injectJsonLdAndMetaIntoHtml,
  toAbsoluteHttpsUrl
} from './functions/_lib/rich-results-jsonld.js';
import { buildArticleMiniQuizPayload, handlePublicArticleQuizApi, serializeQuizJson } from './functions/_lib/article-mini-quiz.js';
import { handleDynamicSitemapXml, handleDynamicRobotsTxt, handleExamsSitemapXml, handleCareersSitemapXml } from './functions/_lib/dynamic-sitemap.js';
import { isIndexNowKeyPath, handleIndexNowKeyTxt } from './functions/_lib/indexnow-pinger.js';
import { handlePublicRssFeedXml, handlePublicJsonFeed } from './functions/_lib/syndication-feeds.js';
import { handlePublicSearchIndexApi } from './functions/_lib/public-search-index.js';
import { handlePublicJobsOverviewApi, handlePublicJobsItemsApi, handlePublicJobsSuggestApi, handleJobsDirectorySitemapXml } from './functions/_lib/jobs-directory-studio.js';
import { LEGACY_JOBS_REDIRECTS, matchJobsCategoryPath, matchJobsDetailPath } from './functions/_lib/jobs-directory-meta.js';
import { handlePublicSchemesRoute } from './functions/_lib/schemes-directory-ssr.js';
import { handlePublicSchemesOverviewApi, handlePublicSchemesItemsApi, handlePublicSchemesSuggestApi, handleSchemesDirectorySitemapXml } from './functions/_lib/schemes-directory-studio.js';
import { handlePublicCommunityRoute } from './functions/_lib/community-directory-ssr.js';
import { hydrateExplorerIndexHtml, renderCommunityDiscussBar } from './functions/_lib/ssr-shell.js';
import { handlePublicCommunityOverviewApi, handlePublicCommunityItemsApi, handlePublicCommunitySuggestApi, handleCommunityDirectorySitemapXml } from './functions/_lib/community-directory-studio.js';
import { handlePublicCommunityPostsApi } from './functions/_lib/users-community-batch2.js';
import { handlePublicCommunityQnaApi } from './functions/_lib/users-community-batch4.js';
import { handlePublicCommunityContributeApi } from './functions/_lib/users-community-batch5.js';
import { handlePublicTelemetryBeacon, handlePublicSearchSynonymsApi } from './functions/_lib/analytics-telemetry-batch1.js';
import { handlePublicFeedbackSubmitApi } from './functions/_lib/analytics-telemetry-batch2.js';
import { handlePublicTelemetryOutboundApi } from './functions/_lib/analytics-telemetry-batch3.js';
import { handlePublicAboutOverviewApi } from './functions/api/public/about-overview.js';
import {
  handleNeuralStudioAdminApi,
  handlePublicUrgentNoticeApi,
  handlePublicReportSubmitApi,
  handlePublicSearchZeroApi,
  matchDynamicRedirect,
  renderCustomModuleStandalonePage
} from './functions/_lib/neural-studio-v471.js';
import {
  handlePublicExamUpdatesApi,
  handleAdminExamUpdatesApi,
  renderExamUpdateDetailPage,
  RESERVED_EXAM_CATEGORIES
} from './functions/_lib/exam-updates-v474.js';
import { handlePublicCurrentAffairsApi } from './functions/api/public/current-affairs.js';
import { handlePublicJobsHubApi } from './functions/api/public/jobs-hub.js';
import { handlePublicExamsHubApi } from './functions/api/public/exams-hub.js';
import { handlePublicScholarshipsHubApi } from './functions/api/public/scholarships-hub.js';
import { handlePublicStudyHubApi } from './functions/api/public/study-hub.js';
import { errorResponse as careersHubErrorResponse } from './functions/_lib/http.js';
import { handlePublicCareersHubApi } from './functions/api/public/careers-hub.js';
import {
  RESERVED_CAREER_SLUGS,
  handlePublicCareerQualificationPathsApi,
  handlePublicCareersHubListApi,
  handleAdminCareersInsightsApi,
  handleAdminCareerQualificationPathsApi,
  renderCareerDetailPage
} from './functions/_lib/careers-hub-v475.js';
import {
  RESERVED_SCHEME_SLUGS,
  handlePublicSchemesHubListApi,
  handlePublicSchemesFinderRulesApi,
  handleAdminSchemesHubGuidesApi,
  handleAdminSchemesHubCatalogApi,
  renderSchemeDetailPage
} from './functions/_lib/schemes-hub-v476.js';
import {
  RESERVED_STUDY_SLUGS,
  handlePublicStudyLibraryListApi,
  handlePublicStudyRequestsApi,
  handlePublicStudyRequestUpvoteApi,
  handlePublicStudySubmitApi,
  handleAdminStudyLibraryApi,
  renderStudyDetailPage
} from './functions/_lib/study-library-v477.js';
import {
  UTILITY_SLUGS,
  handlePublicUtilitiesApi,
  handleAdminUtilitiesApi
} from './functions/_lib/utilities-v478.js';
import {
  COMMUNITY_SLUGS,
  handlePublicCommunityV480Api,
  handleAdminCommunityV480Api
} from './functions/_lib/community-v480.js';
import {
  ABOUT_SLUGS,
  handlePublicAboutV482Api,
  handleAdminAboutGrievancesApi
} from './functions/_lib/about-v482.js';
import { handlePublicOdishaHubApi } from './functions/api/public/odisha-hub.js';
import { handlePublicHomepageBlocksApi, handlePublicHomepageBlockClick } from './functions/_lib/homepage-studio.js';
import {
  handlePublicJobsBootstrapApi,
  handlePublicJobsTreeApi,
  handlePublicJobsListApi,
  handlePublicJobsArticleApi,
  handlePublicJobsTelemetryApi
} from './functions/_lib/jobs-publishing-house.js';
import {
  handlePublicCareersBootstrap,
  handlePublicCareersList
} from './functions/_lib/careers-portal.js';
import {
  handlePublicSchemesBootstrapApi,
  handlePublicSchemesTreeApi,
  handlePublicSchemesListApi,
  handlePublicSchemesArticleApi,
  handlePublicSchemesTelemetryApi
} from './functions/_lib/schemes-publishing-house.js';
import {
  handlePublicStudyBootstrapApi,
  handlePublicStudyTreeApi,
  handlePublicStudyListApi,
  handlePublicStudyArticleApi,
  handlePublicStudyTelemetryApi,
  handlePublicStudyDoubtsApi,
  handleCandidateStudyProgressApi
} from './functions/_lib/study-publishing-house.js';
import {
  handlePublicCommunityBootstrapApi,
  handlePublicCommunityTreeApi,
  handlePublicCommunityFeedApi,
  handlePublicCommunityPostDetailApi,
  handlePublicCommunitySubmitApi,
  handleMemberCommunityJoinApi,
  handleMemberCommunityPostCreateApi,
  handleMemberCommunityReplyApi,
  handleMemberCommunityReactApi,
  handleMemberCommunityMessagesApi
} from './functions/_lib/community-platform.js';
import {
  handlePublicAboutBootstrapApi,
  handlePublicAboutTreeApi,
  handlePublicAboutPagesApi,
  handlePublicAboutArticleApi,
  handlePublicAboutSourcesApi,
  handlePublicAboutInquiriesApi,
  handlePublicAboutTelemetryApi
} from './functions/_lib/about-publishing-house.js';
import { handlePublicMarketingBannersApi } from './functions/_lib/marketing-advertising-batch1.js';
import { handlePublicMarketingRefApi } from './functions/_lib/marketing-advertising-batch2.js';
import { handlePublicMarketingLandingPagesApi } from './functions/_lib/marketing-advertising-batch3.js';
import { handlePublicSeoMetaApi, handlePublicSeoSitemapApi, handlePublicSeoFeedApi } from './functions/_lib/seo-search-discovery-batch1.js';
import { handlePublicSeoRobotsTxt } from './functions/_lib/seo-search-discovery-batch2.js';
import { handlePublicSeoAutocompleteApi } from './functions/_lib/seo-search-discovery-batch3.js';
import { handlePublicEventsUpcomingBatch2Api } from './functions/_lib/events-scheduling-batch2.js';
import { handlePublicEventsIcsFeedApi } from './functions/_lib/events-scheduling-batch3.js';
import { handlePublicInboundWebhookApi } from './functions/_lib/integrations-webhooks-edge-batch2.js';
import { handlePublicSiteConfigBatch4Api } from './functions/_lib/settings-configuration-batch4.js';
import { onRequestGet as handleBookmarksGet, onRequestPost as handleBookmarksPost, onRequestOptions as handleBookmarksOptions } from './functions/api/candidate/bookmarks.js';
import { onRequestGet as handleChecklistGet, onRequestPost as handleChecklistPost, onRequestOptions as handleChecklistOptions } from './functions/api/candidate/checklist.js';
import { onRequestPost as handleCandidateAccountPost, onRequestOptions as handleCandidateAccountOptions } from './functions/api/candidate/account.js';
import { handleAdminLmsApi } from './functions/api/admin/lms.js';
import { handleCandidateLmsFeed } from './functions/api/candidate/lms-feed.js';
import {
  handleCandidateOnboardingDesign,
  handleCandidateWorkspaceMode,
  handleCandidateRoadmapToggle,
  handleCandidatePresets,
  handleCandidateDocToggle,
  handleCandidateAssignmentToggle
} from './functions/api/candidate/onboarding-design.js';
import { handleCandidateAiCoach } from './functions/api/candidate/ai-coach.js';
import { handleCandidateTrackResolve } from './functions/api/candidate/track-resolve.js';
import { handleCandidateGenerateSyllabus } from './functions/api/candidate/generate-syllabus.js';
import {
  handleCandidateRequests,
  handleCandidateSyllabusToggle,
  handleCandidateMistakeLog,
  handleCandidateApplicationStage
} from './functions/api/candidate/requests.js';
import { handleAdminOverviewLiveApi, handleAdminOverviewProbeApi } from './functions/api/admin/overview-live.js';
import { handleAdminAnalyticsInsightsApi } from './functions/api/admin/analytics-insights.js';
import { handleAdminHomepageStudioApi, handlePublicHomepageLiveApi } from './functions/api/admin/homepage-studio.js';
import { handleAdminJobsStudioApi, handlePublicJobsLiveApi } from './functions/api/admin/jobs-studio.js';
import { handleAdminExamsStudioApi, handlePublicExamUpdatesLiveApi } from './functions/api/admin/exams-studio.js';
import { handleAdminCareersStudioApi, handlePublicCareersLiveApi } from './functions/api/admin/careers-studio.js';
import { handleAdminSchemesStudioApi, handlePublicSchemesLiveApi } from './functions/api/admin/schemes-studio.js';
import { handleAdminStudyStudioApi, handlePublicStudyLiveApi } from './functions/api/admin/study-studio.js';
import { handleAdminUtilitiesStudioApi, handlePublicUtilitiesLiveApi } from './functions/api/admin/utilities-studio.js';
import { handleAdminCommunityStudioApi, handlePublicCommunityLiveApi, renderCommunityThreadPage } from './functions/api/admin/community-studio.js';
import { handleAdminAboutStudioApi, handlePublicAboutLiveApi } from './functions/api/admin/about-studio.js';
import { handleAdminLmsStudioApi, handlePublicLmsLiveApi } from './functions/api/admin/lms-studio.js';
import { handleAdminSeoStudioApi, handlePublicSeoOverridesApi, matchEdgeSeoRedirect } from './functions/api/admin/seo-studio.js';
import { handleAdminSecurityStudioApi } from './functions/api/admin/security-studio.js';
import { runEdgeWafGuard, handleCspReportPost, recordAdminLoginEvent } from './functions/_lib/security-waf-v556.js';
import { handleCandidateAuthDpdpApi } from './functions/api/candidate/auth-dpdp-v556.js';
import { handleAdminTasksApi } from './functions/api/admin/admin-tasks.js';
import { handleAdminCandidateManagerApi } from './functions/api/admin/candidate-manager.js';
import { handleAdminGovWatcherApi, runGovWatcherScan } from './functions/api/admin/gov-watcher.js';
import { handleAdminBroadcastHubApi, handlePublicDigestUnsubscribe } from './functions/api/admin/broadcast-hub.js';
import { handleAdminVidyaDaanApi, handlePublicVidyaDaanSubmit } from './functions/api/admin/vidya-daan.js';
import {
  handleAdminMediaStudioApi,
  handlePublicCloudRedirect,
  handlePublicMediaCloudApi,
  handlePublicMediaLiteApi,
  handlePublicMediaReportApi,
  runDailyCloudLinkCron
} from './functions/api/admin/media-studio.js';
import {
  handleStudyHierarchyRoute,
  handlePublicStudyCategoriesApi,
  handlePublicStudyFeedbackApi
} from './functions/_lib/study-hierarchy-v535.js';
import { handleAdminStudioAiApi } from './functions/api/admin/studio-ai.js';
import { handleCandidateAiAssistant } from './functions/api/candidate/ai-assistant.js';
import { handlePublicSemanticSearch } from './functions/api/search/semantic.js';
import { reindexPublishedContent } from './functions/_lib/semantic-search.js';
import { handlePublicGuidesRoute, handlePublicGuidesApi } from './functions/_lib/informative-guides.js';
import {
  handleCandidateHubConfigApi,
  handleCandidateMatchesApi,
  handleCandidateWorkspaceApi,
  handleCandidateProfileApi,
  handleCandidateAssignedItemsApi,
  handleCandidateAssignedAckApi
} from './functions/_lib/candidate-hub-governance.js';
import { onRequestGet as handleSyncGet, onRequestPost as handleSyncPost, onRequestOptions as handleSyncOptions } from './functions/api/sync.js';
import {
  handlePublicInstitutionalRoute,
  applySiteSnippetsToResponse,
  handlePublicWebStudioSnippetsApi
} from './functions/_lib/web-studio-v310.js';
import { handlePublicFileDelivery } from './functions/api/admin/files.js';
import {
  getPublicFeatureFlags,
  matchActiveEdgeRedirect,
  renderMaintenancePageResponse,
  registerAdminSession,
  recordAdminAuditLog
} from './functions/api/admin/system-ops.js';
import { handlePublicStudyOfflinePackApi } from './functions/_lib/radars-v311.js';
import { hasAccountTotpEnabled, verifyAccountTotpOrRecovery } from './functions/api/admin/totp.js';
import { handlePublicMockTestsApi } from './functions/api/public/mock-tests.js';
import { handlePublicSupportSubmitApi } from './functions/api/public/support.js';
import { handlePublicAdsApi } from './functions/api/public/ads.js';
import { handlePublicHomeFeedApi } from './functions/api/public/home-feed.js';

// Convert hex string to Uint8Array
function hexToBuf(hex) {
  const bytes = new Uint8Array(Math.ceil(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

// Convert buffer to hex string
function bufToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// POST /api/admin/auth/send-otp  { email, password }
// Validates the staff password first, then pushes a one-time code via Telegram and/or email.
async function handleAdminSendOtp(request, env) {
  const J = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });
  try {
    if (!env || !env.DB) return J({ error: 'Database binding unavailable' }, 500);
    let body = {};
    try { body = await request.json(); } catch { return J({ error: 'Invalid JSON request payload' }, 400); }
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) return J({ error: 'Invalid email or password' }, 401);
    const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown-ip';
    const rate = checkRateLimit('sendotp_' + ip, 10, 15 * 60 * 1000);
    if (!rate.allowed) return J({ error: 'Too many requests. Please try again later.' }, 429, { 'Retry-After': String(rate.retryAfter) });
    const user = await env.DB.prepare('SELECT id, email, password_hash, salt, lockout_until, role FROM users WHERE email = ?').bind(email).first();
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), { name: 'PBKDF2' }, false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: user ? hexToBuf(user.salt) : new Uint8Array(16), iterations: 100000, hash: 'SHA-256' }, key, 256);
    const now = Math.floor(Date.now() / 1000);
    if (!user || bufToHex(bits) !== user.password_hash || (user.role !== 'admin' && user.role !== 'editor')) {
      return J({ error: 'Invalid email or password' }, 401);
    }
    if (user.lockout_until && user.lockout_until > now) return J({ error: 'Account temporarily locked. Please try again later.' }, 429);
    if (hasEmailProviderSecret(env)) {
      const challenge = await createAndSendAdminEmailOtp(env, user, request);
      recordAdminAuditLog(env, request, { userId: user.id, email: user.email, role: user.role }, 'admin.email_otp.sent', 'admin_email_otps', { challenge_id: challenge.challenge_id, via: 'send-otp' });
      return J({
        ok: true,
        requires_email_otp: true,
        challenge_id: challenge.challenge_id,
        masked_email: challenge.masked_email,
        expires_in: challenge.expires_in,
        resend_after: challenge.resend_after,
        channels: [getEmailProviderName(env) === 'brevo' ? 'Brevo Email' : 'Resend Email'],
        cooldown: challenge.resend_after
      });
    }
    if (!canSendOtp(env)) return J({ error: 'No OTP delivery channel (Telegram/Email) is configured.' }, 400);
    const issued = await issueOtp(env, user.id, now);
    if (!issued.ok) return J({ error: 'Please wait ' + issued.retryAfter + 's before requesting another code.', retry_after: issued.retryAfter }, 429, { 'Retry-After': String(issued.retryAfter) });
    const channels = await deliverOtp(env, issued.code);
    if (!channels.length) return J({ error: 'Could not deliver the OTP. Check the Telegram/Email configuration.' }, 502);
    return J({ ok: true, channels, cooldown: OTP_RESEND_SECONDS, expires_in: 600 });
  } catch (e) {
    console.error('send-otp error:', e);
    return J({ error: 'Could not send OTP.' }, 500);
  }
}

// Strict D1-backed login handler
async function handleStrictD1Login(request, env, ctx = null) {
  const noStoreHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, private, max-age=0',
    'Pragma': 'no-cache'
  };
  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ success: false, error: 'Invalid JSON request payload' }), {
        status: 400,
        headers: noStoreHeaders
      });
    }

    const rawIdentifier = body.identifier || body.userId || body.username || body.email;
    const password = body.password;
    if (!rawIdentifier || !password) {
      return new Response(JSON.stringify({ success: false, error: 'Please enter your Email / User ID and password.' }), {
        status: 400,
        headers: noStoreHeaders
      });
    }

    // 1. Rate limiting: 10 login attempts per IP per 15 minutes
    const clientIP = request.headers.get('cf-connecting-ip') ||
                     request.headers.get('x-forwarded-for') ||
                     'unknown-ip';
    const rateCheck = checkRateLimit(`login_${clientIP}`, 10, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return new Response(JSON.stringify({ success: false, error: 'Too many authentication attempts. Please try again later.' }), {
        status: 429,
        headers: { ...noStoreHeaders, 'Retry-After': String(rateCheck.retryAfter) }
      });
    }

    // 2. Query D1 strictly (supports Email, User ID, or Username across users & candidates)
    if (!env || !env.DB) {
      return new Response(JSON.stringify({ success: false, error: 'Database binding unavailable' }), {
        status: 500,
        headers: noStoreHeaders
      });
    }

    const { userRecord: user, candidateMeta } = await findAuthUserByIdentifier(env, rawIdentifier);

    // 3. If user does not exist: Execute dummy PBKDF2 derivation with static salt to prevent timing leaks
    // Cloudflare Workers Web Crypto caps PBKDF2 iterations at 100,000
    if (!user) {
      const dummyKey = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(String(password)),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
      );
      await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: new Uint8Array(16),
          iterations: 100000,
          hash: 'SHA-256'
        },
        dummyKey,
        256
      );
      return new Response(JSON.stringify({ success: false, error: 'Invalid User ID / email or password.' }), {
        status: 401,
        headers: noStoreHeaders
      });
    }

    // 3b. Account status check
    const acctStatus = String(user.status || 'active').toLowerCase();
    if (acctStatus === 'blocked' || acctStatus === 'suspended' || acctStatus === 'banned') {
      return new Response(JSON.stringify({
        success: false,
        error: `Your account is currently ${acctStatus}. Please contact support.`
      }), {
        status: 403,
        headers: noStoreHeaders
      });
    }

    // 4. Check lockout
    const now = Math.floor(Date.now() / 1000);
    if (user.lockout_until && user.lockout_until > now) {
      return new Response(JSON.stringify({ success: false, error: 'Account temporarily locked due to multiple failed attempts. Please try again later.' }), {
        status: 429,
        headers: noStoreHeaders
      });
    }

    // 4b. Guard Google-only accounts or missing salt/hash before calling hexToBuf
    if (!user.salt || !user.password_hash || String(user.password_hash).startsWith('oauth_disabled_')) {
      return new Response(JSON.stringify({
        success: false,
        error: 'This account uses Google Sign-In. Please click "Continue with Google" or use Forgot Password to set a password.'
      }), {
        status: 401,
        headers: noStoreHeaders
      });
    }

    // 5. Hash incoming password with user.salt using 100,000 PBKDF2 iterations (Workers runtime limit)
    const passKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(String(password)),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBuf(user.salt),
        iterations: 100000,
        hash: 'SHA-256'
      },
      passKey,
      256
    );

    const derivedHex = bufToHex(derivedBits);

    // 6. Compare derived hash with user.password_hash (constant-time)
    if (!constantTimeEqual(derivedHex, user.password_hash)) {
      const nextAttempts = (user.failed_attempts || 0) + 1;
      const lockUntil = nextAttempts >= 5 ? now + 900 : 0;
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET failed_attempts = ?, lockout_until = ?, updated_at = ? WHERE id = ?')
          .bind(nextAttempts, lockUntil, now, user.id),
        env.DB.prepare('UPDATE candidates SET failed_attempts = ?, lockout_until = ? WHERE id = ?')
          .bind(nextAttempts, lockUntil, user.id)
      ]).catch(() => {});

      const reqPath = new URL(request.url).pathname;
      if (user.role === 'admin' || user.role === 'superadmin' || user.role === 'editor' || reqPath.startsWith('/api/admin/')) {
        await recordAdminLoginEvent(env, request, ctx, {
          eventType: lockUntil ? 'BRUTE_FORCE_LOCKOUT' : 'LOGIN_FAILED',
          actor: user.email || rawIdentifier,
          targetPath: reqPath,
          detail: lockUntil ? `Admin account locked after ${nextAttempts} failed password attempts.` : `Failed admin password attempt (${nextAttempts}/5).`
        });
      }

      return new Response(JSON.stringify({ success: false, error: 'Invalid User ID / email or password.' }), {
        status: 401,
        headers: noStoreHeaders
      });
    }

    // Staff Email OTP + Multi-factor gate (v315):
    if (user.role === 'admin' || user.role === 'editor') {
      if (await isAdminEmailOtpEnabled(env)) {
        const challenge = await createAndSendAdminEmailOtp(env, user, request);
        recordAdminAuditLog(env, request, { userId: user.id, email: user.email, role: user.role }, 'admin.email_otp.sent', 'admin_email_otps', { challenge_id: challenge.challenge_id }, ctx);
        return new Response(JSON.stringify({
          ok: true,
          success: true,
          requires_email_otp: true,
          challenge_id: challenge.challenge_id,
          masked_email: challenge.masked_email,
          expires_in: challenge.expires_in,
          resend_after: challenge.resend_after
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
        });
      }

      const accountTotpEnabled = await hasAccountTotpEnabled(env, user.id);
      const envTwoFaConfigured = isTwoFactorConfigured(env);
      if (accountTotpEnabled || envTwoFaConfigured) {
        const submitted = String(body.twofa_code || body.totp_code || '').trim().slice(0, 24);
        if (!submitted) {
          recordAdminAuditLog(env, request, { userId: user.id, email: user.email, role: user.role }, 'admin.2fa.challenge_required', 'admin_totp_credentials', { totp_enabled: accountTotpEnabled }, ctx);
          return new Response(JSON.stringify({
            error: 'Enter your 6-digit Authenticator (TOTP) code or an 8-character recovery code.',
            requires_2fa: true,
            totp_enabled: accountTotpEnabled,
            can_send_otp: canSendOtp(env)
          }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        let verified = null;
        if (accountTotpEnabled) {
          const accRes = await verifyAccountTotpOrRecovery(env, user.id, submitted);
          if (accRes.ok) verified = accRes;
        }
        if (!verified && envTwoFaConfigured) {
          const okEnv = await verifyTwoFactor(env, user.id, submitted);
          if (okEnv) verified = { ok: true, method: 'env_2fa' };
        }
        if (!verified) {
          recordAdminAuditLog(env, request, { userId: user.id, email: user.email, role: user.role }, 'admin.2fa.failed', 'admin_totp_credentials', { email: user.email }, ctx);
          await recordAdminLoginEvent(env, request, ctx, {
            eventType: '2FA_FAILED',
            actor: user.email,
            targetPath: new URL(request.url).pathname,
            detail: 'Invalid or expired Admin 2FA / TOTP code during sign-in.'
          });
          return new Response(JSON.stringify({
            error: 'Invalid or expired 2FA / recovery code.',
            requires_2fa: true,
            totp_enabled: accountTotpEnabled,
            can_send_otp: canSendOtp(env)
          }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        recordAdminAuditLog(env, request, { userId: user.id, email: user.email, role: user.role }, 'admin.2fa.verified', 'admin_totp_credentials', { email: user.email, method: verified.method }, ctx);
      }
    }

    // On match: reset attempts, lockout, and update last_login_at
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET failed_attempts = 0, lockout_until = 0, updated_at = ?, last_login_at = CURRENT_TIMESTAMP WHERE id = ?')
        .bind(now, user.id),
      env.DB.prepare('UPDATE candidates SET failed_attempts = 0, lockout_until = 0, last_login_at = CURRENT_TIMESTAMP WHERE id = ?')
        .bind(user.id)
    ]).catch(() => {});

    if (user.role === 'admin' || user.role === 'superadmin' || user.role === 'editor') {
      await recordAdminLoginEvent(env, request, ctx, {
        eventType: 'LOGIN_SUCCESS',
        actor: user.email,
        sessionId: user.id,
        targetPath: new URL(request.url).pathname,
        detail: `Admin (${user.role}) signed in successfully.`
      });
    }

    // Create an active server session (opaque 256-bit token, 30-day TTL)
    // instead of exposing the raw user id as the session token.
    const { token: sessionToken, expiresAt } = await createSession(env, {
      userId: user.id,
      email: user.email,
      role: user.role || 'candidate'
    });

    // v310: Track real staff sessions & record real admin logins asynchronously via ctx.waitUntil()
    if (user.role === 'admin' || user.role === 'editor') {
      registerAdminSession(env, request, {
        token: sessionToken,
        userId: user.id,
        email: user.email,
        role: user.role,
        expiresAt
      }, ctx);
      recordAdminAuditLog(env, request, { userId: user.id, email: user.email, role: user.role }, 'admin.login', 'admin_sessions', { role: user.role }, ctx);
    }

    // Fetch candidate profile from candidates table for the response payload
    const candidate = candidateMeta || await env.DB.prepare(
      'SELECT id, full_name, email, username, phone, district, target_streams FROM candidates WHERE id = ? OR LOWER(email) = ?'
    ).bind(user.id, String(user.email || '').toLowerCase()).first();

    let targetStreams = ['opsc', 'ossc'];
    if (candidate && candidate.target_streams) {
      try { targetStreams = JSON.parse(candidate.target_streams); } catch(e) {}
    }

    const candidatePayload = candidate ? {
      id: candidate.id,
      fullName: candidate.full_name,
      name: candidate.full_name,
      email: candidate.email,
      username: candidate.username || user.username || null,
      phone: candidate.phone || '',
      district: candidate.district,
      targetStreams,
      role: user.role || 'candidate'
    } : {
      id: user.id,
      email: user.email,
      username: user.username || null,
      role: user.role || 'candidate'
    };

    return new Response(JSON.stringify({
      ok: true,
      success: true,
      authenticated: true,
      user: candidatePayload,
      candidate: candidatePayload,
      token: sessionToken
    }), {
      status: 200,
      headers: {
        ...noStoreHeaders,
        'Set-Cookie': buildSessionCookie(sessionToken)
      }
    });

  } catch (err) {
    console.error('Strict D1 Login Error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Authentication service error. Please try again.' }), {
      status: 500,
      headers: noStoreHeaders
    });
  }
}

// Track anonymous GET cache URLs (including query strings) for immediate invalidation on admin mutations
const TRACKED_PUBLIC_CACHE_URLS = new Set();
const PUBLIC_EDGE_CACHE_CONTROL = 'public, max-age=15, s-maxage=300, stale-while-revalidate=60';
const PUBLIC_LIST_EDGE_CACHE_CONTROL = 'public, max-age=120, stale-while-revalidate=300';
const EDGE_CACHE_KEY_VERSION = 'v260';
// v466: reserved /jobs/<category>/ slugs (job article slugs may never collide with these)
const JOBS_V466_CATEGORIES = ['teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships'];

const SECURITY_TXT_BODY = [
  'Contact: mailto:contact@csodisha.com',
  'Expires: 2027-11-29T00:00:00.000Z',
  'Preferred-Languages: en, or',
  'Canonical: https://csodisha.com/.well-known/security.txt',
  ''
].join('\n');

function buildEdgeCacheKey(request) {
  const u = new URL(request.url);
  u.searchParams.set('_ecv', EDGE_CACHE_KEY_VERSION);
  return new Request(u.toString(), { method: 'GET' });
}

function recordPublicCachePut(edgeCache, request, response, ctx) {
  if (!edgeCache || !response || response.status !== 200) return;
  try {
    if (TRACKED_PUBLIC_CACHE_URLS.size > 500) TRACKED_PUBLIC_CACHE_URLS.clear();
    TRACKED_PUBLIC_CACHE_URLS.add(request.url);
    const putPromise = edgeCache.put(request, response.clone()).catch(() => {});
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(putPromise);
  } catch {}
}

async function serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, handler, cacheControl = PUBLIC_EDGE_CACHE_CONTROL) {
  const u = new URL(request.url);
  const bypass = u.searchParams.has('preview_token') || u.searchParams.has('preview_id') || u.searchParams.has('refresh') || u.searchParams.has('_cb');
  const cacheReq = buildEdgeCacheKey(request);
  if (edgeCache && isAnonGet && !bypass) {
    const hit = await edgeCache.match(cacheReq);
    if (hit) return hit;
  }
  const res = await handler();
  if (isAnonGet && !bypass && res && res.status === 200) {
    const headers = new Headers(res.headers);
    headers.set('Cache-Control', cacheControl);
    headers.set('Vary', 'Accept-Encoding');
    const cacheable = new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    recordPublicCachePut(edgeCache, cacheReq, cacheable, ctx);
    return cacheable;
  }
  return res;
}

async function invalidatePublicEdgeCache(edgeCache, origin) {
  if (!edgeCache) return;
  const basePaths = [
    '/sitemap.xml', '/sitemap-study-library.xml', '/sitemap-study.xml', '/sitemap-jobs.xml', '/sitemap-exams.xml', '/sitemap-careers.xml', '/sitemap-schemes.xml', '/sitemap-community.xml', '/feed.xml', '/rss.xml', '/feed.json', '/robots.txt', '/llms.txt',
    '/api/content/jobs', '/api/content/current-affairs', '/api/content/jobs-directory',
    '/api/content/about-directory', '/api/content/schemes-directory', '/api/content/study-library-directory', '/api/public/study-library/items', '/api/edu/resources', '/api/edu/taxonomy', '/api/edu/examinations', '/api/edu/admit-results', '/api/edu/syllabi', '/api/edu/pyqs', '/api/edu/quizzes', '/api/edu/mock-tests', '/api/edu/answer-keys', '/api/edu/collections', '/api/edu/scholarships', '/api/edu/careers', '/api/edu/student-hub', '/api/edu/tools', '/api/finance/catalog', '/api/nav/config', '/api/public/jobs-directory/overview', '/api/public/jobs-directory/items', '/api/public/schemes-directory/overview', '/api/public/schemes-directory/items', '/api/public/community-directory/overview', '/api/public/community-directory/items', '/api/community/posts', '/api/community/qna', '/api/search/synonyms', '/api/public/about-overview', '/api/public/current-affairs', '/api/content/platform-stats', '/api/content/changelog',
    '/api/content/schemes', '/api/content/mock-tests', '/api/content/resources', '/api/marketing/banners', '/api/marketing/landing-pages', '/api/seo/meta', '/api/seo/robots.txt', '/api/seo/autocomplete',
    '/api/events/upcoming', '/api/config/public', '/api/events/calendar/odisha-all-exams.ics', '/api/events/calendar/opsc-ossc-osssc-deadlines.ics', '/api/events/calendar/admit-cards-results.ics', '/api/events/calendar/workshops-webinars.ics',
    '/api/public/jobs', '/api/public/jobs/list', '/api/public/jobs/tree', '/api/public/jobs/bootstrap', '/api/public/jobs/article', '/api/public/jobs-live', '/api/public/jobs-hub', '/api/public/exams-hub', '/api/public/scholarships-hub', '/api/public/study-hub', '/api/public/careers-hub', '/api/public/odisha-hub', '/api/public/search-index',
    '/api/public/careers/bootstrap', '/api/public/careers/list', '/api/public/careers/qualification-paths', '/api/public/careers-live', '/careers/', '/jobs/', '/exams/', '/results/', '/scholarships/', '/study-materials/', '/career-paths/', '/odisha-special/', '/updates/',
    '/api/public/schemes', '/api/public/schemes/list', '/api/public/schemes/tree', '/api/public/schemes/bootstrap', '/api/public/schemes/article', '/api/public/schemes-hub/list', '/api/public/schemes-hub/finder-rules', '/api/public/schemes-live', '/schemes/', '/schemes/eligibility-checker/', '/schemes/scholarship-finder/',
    '/api/public/study', '/api/public/study/tree', '/api/public/study/bootstrap', '/api/public/study/article', '/api/public/study-library/bootstrap', '/api/public/study-library/list', '/api/public/study-library/requests', '/api/public/study-live', '/study-library/', '/study-library/school/', '/study-library/notes/', '/study-library/gk/', '/study-library/current-affairs/', '/study-library/syllabus/', '/study-library/pyqs/', '/study-library/share/',
    '/api/public/utilities/districts', '/api/public/utilities/portals', '/api/public/utilities/holidays', '/api/public/utilities-live', '/utilities/',
    '/api/public/community/tree', '/api/public/community/posts', '/api/public/community/list', '/api/public/community/bootstrap', '/api/public/community/post', '/api/public/community/channels', '/api/public/community/tickets', '/api/public/community-live', '/community/', '/student-dashboard/',
    '/api/public/guides', '/guides/',
    '/api/public/about/tree', '/api/public/about/pages', '/api/public/about/bootstrap', '/api/public/about/article', '/api/public/about/sources', '/api/public/about/stats', '/api/public/about-live', '/about/',
    '/api/public/lms-live', '/api/candidate/lms-feed', '/candidate-hub/', '/api/public/seo-overrides',
    '/api/public/mock-tests', '/mock-tests/', '/api/public/ads',
    '/api/public/home-feed', '/api/home/feed', '/api/public/homepage-blocks', '/api/homepage/blocks', '/', '/index.html', '/api/content/exam-taxonomy', '/api/content/banner', '/api/content/search', '/api/content/leaderboard'
  ];
  const allUrls = new Set();
  for (const p of basePaths) {
    const full = `${origin}${p}`;
    allUrls.add(full);
    const verUrl = new URL(full);
    verUrl.searchParams.set('_ecv', EDGE_CACHE_KEY_VERSION);
    allUrls.add(verUrl.toString());
  }
  for (const cachedUrl of TRACKED_PUBLIC_CACHE_URLS) {
    allUrls.add(cachedUrl);
  }
  TRACKED_PUBLIC_CACHE_URLS.clear();
  await Promise.all([...allUrls].map(u => edgeCache.delete(new Request(u)).catch(() => false)));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    const pathname = url.pathname;

    // 0a-sec. RFC 9116 /.well-known/security.txt served directly from edge worker (v462)
    if (pathname === '/.well-known/security.txt' && (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(request.method === 'HEAD' ? null : SECURITY_TXT_BODY, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=86400',
          'X-Content-Type-Options': 'nosniff'
        }
      });
    }

    // 0a-waf. v556: Edge Anti-Hack WAF (scanner/SQLi/XSS shield, blocked IPs, sliding rate limits, India geo-gate & lockdown)
    const wafBlocked = await runEdgeWafGuard(request, env, ctx);
    if (wafBlocked) return wafBlocked;

    // 0a-csp. v556: Browser CSP violation report ingestion
    if (pathname === '/api/security/csp-report' || pathname === '/api/security/csp-report/') {
      return handleCspReportPost(request, env, ctx);
    }
    // 0a-oauth. v558: Candidate Google OAuth 2.0 early routing (never stripped by trailing-slash redirects)
    if (pathname === '/api/auth/google' || pathname === '/api/auth/google/') {
      if (request.method === 'GET' || request.method === 'HEAD') return handleGoogleAuthStart({ request, env, ctx });
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
    }
    if (pathname === '/api/auth/google/callback' || pathname === '/api/auth/google/callback/') {
      if (request.method === 'GET' || request.method === 'HEAD') return handleGoogleAuthCallback({ request, env, ctx });
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
    }
    // 0a-v557. Public DPDP Digest Unsubscribe & CSO Vidya Daan Notes Donation Intake
    if (pathname === '/api/public/digest/unsubscribe' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicDigestUnsubscribe(request, env);
    }
    if (pathname === '/api/public/vidya-daan/submit' && (request.method === 'POST' || request.method === 'OPTIONS')) {
      return handlePublicVidyaDaanSubmit(request, env);
    }

    // 0a. Never serve server source / schema / config files from the static asset bucket
    //     (the assets directory is the repo root).
    if (/^\/(functions|migrations|scripts|docs|\.wrangler|\.git)(\/|$)/i.test(pathname) ||
        /^\/(_worker\.js|schema\.sql|wrangler\.(json|toml|jsonc)|package(-lock)?\.json)$/i.test(pathname)) {
      return new Response('Not Found', { status: 404 });
    }

    // 0b. CMS: server-enforced admin pages (role from D1; noindex + CSP + strict no-store headers)
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      const adminPageRes = await handleAdminPage(request, env);
      const adminHeaders = new Headers(adminPageRes.headers);
      adminHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      adminHeaders.set('Pragma', 'no-cache');
      return new Response(adminPageRes.body, {
        status: adminPageRes.status,
        statusText: adminPageRes.statusText,
        headers: adminHeaders
      });
    }

    // 0b-freeze. Emergency Read-Only Freeze guard (Module #12): blocks mutating requests
    // with 503 READ_ONLY_FREEZE except allowlisted admin login/auth/ops/session routes.
    const freezeBlocked = await checkReadOnlyFreezeGuard(request, env);
    if (freezeBlocked) return freezeBlocked;

    // 0c-login. Alias /api/admin/login to strict D1 login handler
    if (pathname === '/api/admin/login') {
      if (request.method === 'POST') return handleStrictD1Login(request, env, ctx);
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { 'Content-Type': 'application/json', Allow: 'POST' } });
    }

    // 0c-pre. Pre-auth: staff password check + push OTP (must precede the role-gated admin router)
    if (pathname === '/api/admin/auth/send-otp') {
      if (request.method === 'POST') return handleAdminSendOtp(request, env);
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { 'Content-Type': 'application/json', Allow: 'POST' } });
    }

    // 0c. CMS: admin JSON API (requireRole + CSRF + rate limits live in the router)
    if (pathname === '/api/admin' || pathname.startsWith('/api/admin/')) {
      let adminRes;
      if (pathname === '/api/admin/overview-live' || pathname === '/api/admin/overview-live/') {
        adminRes = await handleAdminOverviewLiveApi(request, env);
      } else if (pathname === '/api/admin/overview-probe' || pathname === '/api/admin/overview-probe/') {
        adminRes = await handleAdminOverviewProbeApi(request, env);
      } else if (
        pathname === '/api/admin/lms' ||
        pathname === '/api/admin/lms/' ||
        pathname === '/api/admin/student-lms' ||
        pathname === '/api/admin/student-lms/' ||
        pathname === '/api/admin/lms-studio' ||
        pathname === '/api/admin/lms-studio/'
      ) {
        adminRes = await handleAdminLmsStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/analytics-insights' ||
        pathname === '/api/admin/analytics-insights/' ||
        pathname === '/api/admin/analytics' ||
        pathname === '/api/admin/analytics/'
      ) {
        adminRes = await handleAdminAnalyticsInsightsApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/homepage-studio' ||
        pathname === '/api/admin/homepage-studio/' ||
        pathname === '/api/admin/homepage' ||
        pathname === '/api/admin/homepage/'
      ) {
        adminRes = await handleAdminHomepageStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/jobs-studio' ||
        pathname === '/api/admin/jobs-studio/' ||
        pathname === '/api/admin/jobs' ||
        pathname === '/api/admin/jobs/'
      ) {
        adminRes = await handleAdminJobsStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/exams-studio' ||
        pathname === '/api/admin/exams-studio/' ||
        pathname === '/api/admin/exam-updates-studio' ||
        pathname === '/api/admin/exam-updates-studio/' ||
        pathname === '/api/admin/exam-updates' ||
        pathname === '/api/admin/exam-updates/'
      ) {
        adminRes = await handleAdminExamsStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/careers-studio' ||
        pathname === '/api/admin/careers-studio/' ||
        pathname === '/api/admin/careers' ||
        pathname === '/api/admin/careers/'
      ) {
        adminRes = await handleAdminCareersStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/schemes-studio' ||
        pathname === '/api/admin/schemes-studio/' ||
        pathname === '/api/admin/schemes' ||
        pathname === '/api/admin/schemes/'
      ) {
        adminRes = await handleAdminSchemesStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/study-studio' ||
        pathname === '/api/admin/study-studio/' ||
        pathname === '/api/admin/study-library' ||
        pathname === '/api/admin/study-library/'
      ) {
        adminRes = await handleAdminStudyStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/utilities-studio' ||
        pathname === '/api/admin/utilities-studio/' ||
        pathname === '/api/admin/utilities' ||
        pathname === '/api/admin/utilities/'
      ) {
        adminRes = await handleAdminUtilitiesStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/community-studio' ||
        pathname === '/api/admin/community-studio/' ||
        pathname === '/api/admin/community' ||
        pathname === '/api/admin/community/'
      ) {
        adminRes = await handleAdminCommunityStudioApi(request, env, ctx);
      } else if (pathname === '/api/admin/about-studio' || pathname === '/api/admin/about-studio/') {
        adminRes = await handleAdminAboutStudioApi(request, env);
      } else if (
        pathname === '/api/admin/seo-studio' ||
        pathname === '/api/admin/seo-studio/' ||
        pathname === '/api/admin/seo' ||
        pathname === '/api/admin/seo/'
      ) {
        adminRes = await handleAdminSeoStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/security-studio' ||
        pathname === '/api/admin/security-studio/' ||
        pathname === '/api/admin/security' ||
        pathname === '/api/admin/security/'
      ) {
        adminRes = await handleAdminSecurityStudioApi(request, env, ctx);
      } else if (
        pathname === '/api/admin/tasks' ||
        pathname === '/api/admin/tasks/' ||
        pathname === '/api/admin/admin-tasks' ||
        pathname === '/api/admin/admin-tasks/'
      ) {
        adminRes = await handleAdminTasksApi(request, env);
      } else if (
        pathname === '/api/admin/candidates' ||
        pathname === '/api/admin/candidates/' ||
        pathname === '/api/admin/candidate-manager' ||
        pathname === '/api/admin/candidate-manager/'
      ) {
        adminRes = await handleAdminCandidateManagerApi(request, env);
      } else if (pathname === '/api/admin/gov-watcher' || pathname === '/api/admin/gov-watcher/') {
        adminRes = await handleAdminGovWatcherApi(request, env);
      } else if (pathname === '/api/admin/broadcast-hub' || pathname === '/api/admin/broadcast-hub/') {
        adminRes = await handleAdminBroadcastHubApi(request, env);
      } else if (pathname === '/api/admin/vidya-daan' || pathname === '/api/admin/vidya-daan/') {
        adminRes = await handleAdminVidyaDaanApi(request, env);
      } else if (
        pathname === '/api/admin/media-studio' ||
        pathname === '/api/admin/media-studio/' ||
        pathname === '/api/admin/media' ||
        pathname === '/api/admin/media/' ||
        pathname === '/api/admin/media-vault' ||
        pathname === '/api/admin/media-vault/'
      ) {
        adminRes = await handleAdminMediaStudioApi(request, env, ctx);
      } else if (pathname === '/api/admin/studio-ai' || pathname === '/api/admin/studio-ai/') {
        adminRes = await handleAdminStudioAiApi(request, env);
      } else if (pathname === '/api/admin/neural' || pathname.startsWith('/api/admin/neural/')) {
        adminRes = await handleNeuralStudioAdminApi(request, env, ctx);
      } else if (pathname === '/api/admin/careers-hub' || pathname.startsWith('/api/admin/careers-hub/')) {
        try {
          const chSub = pathname.replace(/^\/api\/admin\/careers-hub\/?/, '');
          adminRes = /^qualification-paths(?:\/|$)/.test(chSub)
            ? await handleAdminCareerQualificationPathsApi(request, env, ctx, chSub.replace(/^qualification-paths\/?/, ''))
            : await handleAdminCareersInsightsApi(request, env, ctx, chSub);
        } catch (err) {
          adminRes = careersHubErrorResponse(err);
        }
      } else if (pathname === '/api/admin/schemes-hub' || pathname.startsWith('/api/admin/schemes-hub/')) {
        try {
          const shSub = pathname.replace(/^\/api\/admin\/schemes-hub\/?/, '');
          adminRes = /^catalog(?:\/|$)/.test(shSub)
            ? await handleAdminSchemesHubCatalogApi(request, env, ctx, shSub.replace(/^catalog\/?/, ''))
            : await handleAdminSchemesHubGuidesApi(request, env, ctx, shSub.replace(/^guides\/?/, ''));
        } catch (err) {
          adminRes = careersHubErrorResponse(err);
        }
      } else if (pathname === '/api/admin/study-library' || pathname.startsWith('/api/admin/study-library/')) {
        try {
          const slSub = pathname.replace(/^\/api\/admin\/study-library\/?/, '');
          adminRes = await handleAdminStudyLibraryApi(request, env, ctx, slSub);
        } catch (err) {
          adminRes = careersHubErrorResponse(err);
        }
      } else if (pathname === '/api/admin/utilities' || pathname.startsWith('/api/admin/utilities/')) {
        try {
          const utSub = pathname.replace(/^\/api\/admin\/utilities\/?/, '');
          adminRes = await handleAdminUtilitiesApi(request, env, ctx, utSub);
        } catch (err) {
          adminRes = careersHubErrorResponse(err);
        }
      } else if (/^\/api\/admin\/community\/(posts|reviews|corrections|members|channels)(?:\/|$)/.test(pathname) || pathname.startsWith('/api/admin/community-v480/')) {
        try {
          const cmSub = pathname.replace(/^\/api\/admin\/community(?:-v480)?\/?/, '');
          adminRes = await handleAdminCommunityV480Api(request, env, ctx, cmSub);
        } catch (err) {
          adminRes = careersHubErrorResponse(err);
        }
      } else if (pathname === '/api/admin/about/grievances' || pathname.startsWith('/api/admin/about/grievances/')) {
        try {
          const grSub = pathname.replace(/^\/api\/admin\/about\/grievances\/?/, '');
          adminRes = await handleAdminAboutGrievancesApi(request, env, ctx, grSub);
        } catch (err) {
          adminRes = careersHubErrorResponse(err);
        }
      } else if (pathname === '/api/admin/exam-updates' || pathname.startsWith('/api/admin/exam-updates/')) {
        const sub = pathname.replace(/^\/api\/admin\/exam-updates\/?/, '');
        adminRes = await handleAdminExamUpdatesApi(request, env, ctx, sub);
      } else {
        adminRes = await handleAdminApi(request, env, ctx);
      }
      if (adminRes.status === 401 && request.headers.get('X-CSO-Security-Probe') !== '1') {
        recordAdminLoginEvent(env, request, ctx, {
          eventType: 'UNAUTH_API_PROBE',
          actor: 'anonymous',
          targetPath: pathname,
          detail: `Unauthenticated ${request.method} probe to ${pathname} rejected with HTTP 401.`
        });
      }
      if (request.method !== 'GET' && request.method !== 'HEAD' && adminRes.status >= 200 && adminRes.status < 400) {
        const edgeCache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
        await Promise.all([
          invalidateAllPublicCaches(request),
          invalidatePublicEdgeCache(edgeCache, url.origin)
        ]);
        if (/^\/api\/admin\/(jobs|schemes|schemes-hub|study|study-library|careers|careers-hub)(?:\/|$)/.test(pathname) && ctx && typeof ctx.waitUntil === 'function') {
          ctx.waitUntil(reindexPublishedContent(env, { limit: 4, actorId: 'auto_publish_hook' }).catch(() => {}));
        }
      }
      return adminRes;
    }

    // 0c-files. v310: Live public Cloudflare R2 file delivery (/files/:key)
    if (pathname.startsWith('/files/')) {
      return handlePublicFileDelivery(request, env, pathname.slice('/files/'.length));
    }

    // 0c-cloud. v534: Live Edge Cloud Storage Router (/go/cloud/:slug)
    if (pathname.startsWith('/go/cloud/')) {
      return handlePublicCloudRedirect(request, env, ctx, pathname.slice('/go/cloud/'.length));
    }

    // 0c-flags. v310: Edge-cached Feature Flags & Active 301/302 Redirects enforcement
    const isStaticAssetPath = pathname.startsWith('/assets/') || pathname === '/sw.js' || pathname === '/manifest.json' || pathname === '/favicon.ico';
    if (!isStaticAssetPath && pathname !== '/api/health') {
      const flags = await getPublicFeatureFlags(env);
      const isMutating = request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS';

      if (flags.emergency_read_only_mode && isMutating) {
        const allowAuth = pathname === '/api/auth/login' || pathname === '/api/auth/logout' || pathname === '/api/auth/admin-email-otp/verify' || pathname === '/api/auth/admin-email-otp/resend' || (pathname === '/api/auth' && ['login', 'logout'].includes(url.searchParams.get('action') || ''));
        if (!allowAuth) {
          return new Response(JSON.stringify({ ok: false, code: 'READ_ONLY_FREEZE', error: 'Site is currently in emergency read-only mode. Browsing continues normally.' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '300', 'Cache-Control': 'no-store' }
          });
        }
      }

      if (!flags.registrations_enabled && isMutating && (pathname === '/api/auth/register' || pathname === '/api/auth/resend-otp' || (pathname === '/api/auth' && ['register', 'resend-otp'].includes(url.searchParams.get('action') || '')))) {
        return new Response(JSON.stringify({ ok: false, code: 'REGISTRATIONS_DISABLED', error: 'New candidate registrations are temporarily paused by site administration.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      }

      if (!flags.community_posting_enabled && isMutating && pathname !== '/api/public/community/erasure' && (pathname.startsWith('/api/public/community/') || pathname.startsWith('/api/community/'))) {
        return new Response(JSON.stringify({ ok: false, code: 'COMMUNITY_POSTING_DISABLED', error: 'Community posting is temporarily paused by site administration.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      }

      if (flags.maintenance_mode && !pathname.startsWith('/api/') && !pathname.startsWith('/login') && !pathname.startsWith('/admin')) {
        return renderMaintenancePageResponse();
      }

      if ((request.method === 'GET' || request.method === 'HEAD') && !pathname.startsWith('/api/')) {
        const edgeRedir = await matchActiveEdgeRedirect(env, pathname);
        if (edgeRedir && edgeRedir.target_url && edgeRedir.target_url !== pathname) {
          return Response.redirect(new URL(edgeRedir.target_url, url.origin).toString(), edgeRedir.status_code);
        }
      }
    }

    // 0d. CMS: public content API + R2 media delivery + authenticated user progress/bookmarks API + Dynamic SEO
    const edgeCache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
    const reqCookie = request.headers.get('Cookie') || '';
    const isAnonGet = (request.method === 'GET' || request.method === 'HEAD')
      && !request.headers.get('Authorization')
      && !reqCookie.includes('cso_session=')
      && !reqCookie.includes('cso_admin=')
      && !reqCookie.includes('CF_Authorization=');
    if (pathname === '/sitemap-study-library.xml' || pathname === '/sitemap-study.xml') {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const slMapRes = await handleStudyLibrarySitemapXml(request, env);
      if (isAnonGet && slMapRes.status === 200) {
        recordPublicCachePut(edgeCache, request, slMapRes, ctx);
      }
      return slMapRes;
    }
    if (pathname === '/sitemap-exams.xml' || pathname === '/sitemap-careers.xml') {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const vertRes = pathname === '/sitemap-exams.xml'
        ? await handleExamsSitemapXml(request, env)
        : await handleCareersSitemapXml(request, env);
      if (isAnonGet && vertRes.status === 200) {
        recordPublicCachePut(edgeCache, request, vertRes, ctx);
      }
      return vertRes;
    }
    if (pathname === '/api/public/web-studio/snippets' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicWebStudioSnippetsApi(request, env));
    }
    if (pathname === '/api/public/support') {
      return handlePublicSupportSubmitApi(request, env);
    }
    // v566: Strict CSP-safe same-origin proxy for admin-verified YouTube oEmbed thumbnails (i.ytimg.com / img.youtube.com ONLY)
    if (pathname === '/api/public/yt-thumb' && request.method === 'GET') {
      const rawUrl = String(url.searchParams.get('url') || '').trim();
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:' || !['i.ytimg.com', 'img.youtube.com'].includes(parsed.hostname.toLowerCase())) {
          return new Response('Forbidden thumbnail host', { status: 403 });
        }
        const upstream = await fetch(parsed.toString(), { cf: { cacheTtl: 86400, cacheEverything: true } });
        if (!upstream.ok) return new Response('Not found', { status: 404 });
        const ct = upstream.headers.get('Content-Type') || 'image/jpeg';
        if (!ct.startsWith('image/')) return new Response('Invalid content type', { status: 400 });
        return new Response(upstream.body, {
          status: 200,
          headers: {
            'Content-Type': ct,
            'Cache-Control': 'public, max-age=86400, immutable',
            'X-Content-Type-Options': 'nosniff'
          }
        });
      } catch {
        return new Response('Invalid thumbnail URL', { status: 400 });
      }
    }
    if (pathname === '/api/public/ads' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicAdsApi(request, env, ''));
    }
    if (pathname === '/api/public/ads/track' && request.method === 'POST') {
      return handlePublicAdsApi(request, env, 'track');
    }
    if (pathname === '/api/public/mock-tests' || pathname.startsWith('/api/public/mock-tests/')) {
      const mtParts = pathname.replace(/^\/api\/public\/mock-tests\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
      const [mtSlug, mtSub] = mtParts;
      if ((request.method === 'GET' || request.method === 'HEAD') && mtSlug !== 'attempts') {
        return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicMockTestsApi(request, env, mtSlug || '', mtSub || ''));
      }
      return handlePublicMockTestsApi(request, env, mtSlug || '', mtSub || '');
    }
    if (pathname === '/api/public/study-library/items' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicStudyItemsApi(request, env);
    }
    if (pathname === '/api/finance/catalog' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const finCatRes = await handlePublicFinanceCatalogApi(request, env);
      if (isAnonGet && finCatRes.status === 200) {
        recordPublicCachePut(edgeCache, request, finCatRes, ctx);
      }
      return finCatRes;
    }
    if (pathname === '/api/marketing/banners' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const mktBnrRes = await handlePublicMarketingBannersApi(request, env);
      if (isAnonGet && mktBnrRes.status === 200) {
        recordPublicCachePut(edgeCache, request, mktBnrRes, ctx);
      }
      return mktBnrRes;
    }
    if (pathname === '/api/marketing/ref' && request.method === 'POST') {
      return handlePublicMarketingRefApi(request, env);
    }
    if (pathname === '/api/marketing/landing-pages' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const mktLpRes = await handlePublicMarketingLandingPagesApi(request, env);
      if (isAnonGet && mktLpRes.status === 200) {
        recordPublicCachePut(edgeCache, request, mktLpRes, ctx);
      }
      return mktLpRes;
    }
    if (pathname === '/api/seo/meta' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const seoMetaRes = await handlePublicSeoMetaApi(request, env);
      if (isAnonGet && seoMetaRes.status === 200) {
        recordPublicCachePut(edgeCache, request, seoMetaRes, ctx);
      }
      return seoMetaRes;
    }
    if (pathname === '/api/seo/autocomplete' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const acRes = await handlePublicSeoAutocompleteApi(request, env);
      if (isAnonGet && acRes.status === 200) {
        recordPublicCachePut(edgeCache, request, acRes, ctx);
      }
      return acRes;
    }
    if (pathname === '/api/events/upcoming' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const evRes = await handlePublicEventsUpcomingBatch2Api(request, env);
      if (isAnonGet && evRes.status === 200) {
        recordPublicCachePut(edgeCache, request, evRes, ctx);
      }
      return evRes;
    }
    if (pathname.startsWith('/api/events/calendar/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const slug = pathname.slice('/api/events/calendar/'.length);
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const icsRes = await handlePublicEventsIcsFeedApi(request, env, slug);
      if (isAnonGet && icsRes.status === 200) {
        recordPublicCachePut(edgeCache, request, icsRes, ctx);
      }
      return icsRes;
    }
    if (pathname.startsWith('/api/webhooks/inbound/')) {
      const slug = pathname.slice('/api/webhooks/inbound/'.length);
      return await handlePublicInboundWebhookApi(request, env, slug);
    }
    if (pathname === '/api/config/public' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const cfgRes = await handlePublicSiteConfigBatch4Api(request, env);
      if (isAnonGet && cfgRes.status === 200) {
        recordPublicCachePut(edgeCache, request, cfgRes, ctx);
      }
      return cfgRes;
    }
    if (pathname === '/api/seo/robots.txt' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const robRes = await handlePublicSeoRobotsTxt(request, env);
      if (isAnonGet && robRes.status === 200) {
        recordPublicCachePut(edgeCache, request, robRes, ctx);
      }
      return robRes;
    }
    if (pathname.startsWith('/api/seo/sitemap/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const key = pathname.slice('/api/seo/sitemap/'.length);
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const smRes = await handlePublicSeoSitemapApi(request, env, key);
      if (isAnonGet && smRes.status === 200) {
        recordPublicCachePut(edgeCache, request, smRes, ctx);
      }
      return smRes;
    }
    if (pathname.startsWith('/api/seo/feed/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const slug = pathname.slice('/api/seo/feed/'.length);
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const fdRes = await handlePublicSeoFeedApi(request, env, slug);
      if (isAnonGet && fdRes.status === 200) {
        recordPublicCachePut(edgeCache, request, fdRes, ctx);
      }
      return fdRes;
    }
    if (/^\/api\/public\/community\/(posts|tickets|channels|submit|reply|upvote|report|join|erasure|poll-vote)\/?$/i.test(pathname)) {
      const commSub = pathname.replace(/^\/api\/public\/community\/?/, '');
      if ((commSub === 'posts' || commSub === 'channels') && (request.method === 'GET' || request.method === 'HEAD')) {
        return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCommunityV480Api(request, env, commSub));
      }
      return handlePublicCommunityV480Api(request, env, commSub);
    }
    if (pathname === '/api/public/community/submit' && request.method === 'POST') {
      return handlePublicCommunitySubmitApi(request, env);
    }
    if (pathname === '/api/community/posts' && request.method === 'POST') {
      return handleMemberCommunityPostCreateApi(request, env);
    }
    if (pathname === '/api/community/posts' && (request.method === 'GET' || request.method === 'HEAD')) {
      const commPostsRes = await handlePublicCommunityPostsApi(request, env);
      const h = new Headers(commPostsRes.headers);
      h.set('Cache-Control', 'no-store, max-age=0');
      return new Response(commPostsRes.body, { status: commPostsRes.status, headers: h });
    }
    if (pathname === '/api/community/join' && request.method === 'POST') {
      return handleMemberCommunityJoinApi(request, env);
    }
    if (pathname.startsWith('/api/community/posts/') && pathname.endsWith('/reply') && request.method === 'POST') {
      const pid = decodeURIComponent(pathname.slice('/api/community/posts/'.length, -'/reply'.length));
      return handleMemberCommunityReplyApi(request, env, pid);
    }
    if (pathname === '/api/community/react' && request.method === 'POST') {
      return handleMemberCommunityReactApi(request, env);
    }
    if (pathname === '/api/community/messages' && (request.method === 'GET' || request.method === 'POST')) {
      return handleMemberCommunityMessagesApi(request, env);
    }
    if (pathname === '/api/community/qna' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const commQnaRes = await handlePublicCommunityQnaApi(request, env);
      if (isAnonGet && commQnaRes.status === 200) {
        recordPublicCachePut(edgeCache, request, commQnaRes, ctx);
      }
      return commQnaRes;
    }
    if (pathname === '/api/community/contribute' && request.method === 'POST') {
      try {
        return await handlePublicCommunityContributeApi(request, env);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return new Response(JSON.stringify({ error: (e && e.message) || 'Contribution failed' }), {
          status,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    if (pathname === '/api/telemetry/beacon' && request.method === 'POST') {
      try {
        return await handlePublicTelemetryBeacon(request, env);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return new Response(JSON.stringify({ error: (e && e.message) || 'Telemetry failed' }), {
          status,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    if (pathname === '/api/search/synonyms' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const synRes = await handlePublicSearchSynonymsApi(request, env);
      if (isAnonGet && synRes.status === 200) {
        recordPublicCachePut(edgeCache, request, synRes, ctx);
      }
      return synRes;
    }
    if (pathname === '/api/feedback/submit' && request.method === 'POST') {
      try {
        return await handlePublicFeedbackSubmitApi(request, env);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return new Response(JSON.stringify({ error: (e && e.message) || 'Feedback failed' }), {
          status,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    if (pathname === '/api/telemetry/outbound' && request.method === 'POST') {
      try {
        return await handlePublicTelemetryOutboundApi(request, env);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return new Response(JSON.stringify({ error: (e && e.message) || 'Outbound telemetry failed' }), {
          status,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    if (pathname === '/api/edu/resources' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const eduRes = await handlePublicEduResourcesApi(request, env);
      if (isAnonGet && eduRes.status === 200) {
        recordPublicCachePut(edgeCache, request, eduRes, ctx);
      }
      return eduRes;
    }
    if (pathname === '/api/edu/taxonomy' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const taxRes = await handlePublicEduTaxonomyApi(request, env);
      if (isAnonGet && taxRes.status === 200) {
        recordPublicCachePut(edgeCache, request, taxRes, ctx);
      }
      return taxRes;
    }
    if (pathname === '/api/edu/examinations' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const examRes = await handlePublicEduExaminationsApi(request, env);
      if (isAnonGet && examRes.status === 200) {
        recordPublicCachePut(edgeCache, request, examRes, ctx);
      }
      return examRes;
    }
    if (pathname === '/api/edu/admit-results' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const arRes = await handlePublicEduAdmitResultsApi(request, env);
      if (isAnonGet && arRes.status === 200) {
        recordPublicCachePut(edgeCache, request, arRes, ctx);
      }
      return arRes;
    }
    if (pathname === '/api/edu/syllabi' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const sylRes = await handlePublicEduSyllabiApi(request, env);
      if (isAnonGet && sylRes.status === 200) {
        recordPublicCachePut(edgeCache, request, sylRes, ctx);
      }
      return sylRes;
    }
    if (pathname === '/api/edu/pyqs' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const pyqRes = await handlePublicEduPyqsApi(request, env);
      if (isAnonGet && pyqRes.status === 200) {
        recordPublicCachePut(edgeCache, request, pyqRes, ctx);
      }
      return pyqRes;
    }
    if (pathname === '/api/edu/quizzes' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const qzRes = await handlePublicEduQuizzesApi(request, env);
      if (isAnonGet && qzRes.status === 200) {
        recordPublicCachePut(edgeCache, request, qzRes, ctx);
      }
      return qzRes;
    }
    if (pathname === '/api/edu/mock-tests' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const mkRes = await handlePublicEduMockTestsApi(request, env);
      if (isAnonGet && mkRes.status === 200) {
        recordPublicCachePut(edgeCache, request, mkRes, ctx);
      }
      return mkRes;
    }
    if (pathname === '/api/edu/answer-keys' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const akRes = await handlePublicEduAnswerKeysApi(request, env);
      if (isAnonGet && akRes.status === 200) {
        recordPublicCachePut(edgeCache, request, akRes, ctx);
      }
      return akRes;
    }
    if (pathname === '/api/edu/collections' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const colRes = await handlePublicEduCollectionsApi(request, env);
      if (isAnonGet && colRes.status === 200) {
        recordPublicCachePut(edgeCache, request, colRes, ctx);
      }
      return colRes;
    }
    if (pathname === '/api/edu/assessments/grade' && request.method === 'POST') {
      return handlePublicEduAssessmentGradeApi(request, env);
    }
    if (pathname === '/api/edu/scholarships' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const scholRes = await handlePublicEduScholarshipsApi(request, env);
      if (isAnonGet && scholRes.status === 200) {
        recordPublicCachePut(edgeCache, request, scholRes, ctx);
      }
      return scholRes;
    }
    if (pathname === '/api/edu/careers' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const carRes = await handlePublicEduCareersApi(request, env);
      if (isAnonGet && carRes.status === 200) {
        recordPublicCachePut(edgeCache, request, carRes, ctx);
      }
      return carRes;
    }
    if (pathname === '/api/edu/student-hub' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const hubRes = await handlePublicEduStudentHubApi(request, env);
      if (isAnonGet && hubRes.status === 200) {
        recordPublicCachePut(edgeCache, request, hubRes, ctx);
      }
      return hubRes;
    }
    if (pathname === '/api/edu/tools' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const toolsRes = await handlePublicEduToolsApi(request, env);
      if (isAnonGet && toolsRes.status === 200) {
        recordPublicCachePut(edgeCache, request, toolsRes, ctx);
      }
      return toolsRes;
    }
    if ((pathname === '/api/public/home-feed' || pathname === '/api/home/feed') && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicHomeFeedApi(request, env, ctx);
    }
    if (pathname === '/api/public/article-quiz' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicArticleQuizApi(request, env);
    }
    if ((pathname === '/api/public/homepage-blocks' || pathname === '/api/homepage/blocks') && (request.method === 'GET' || request.method === 'HEAD')) {
      const bypassEdgeCache = url.searchParams.has('refresh') || url.searchParams.has('_cb');
      if (edgeCache && isAnonGet && !bypassEdgeCache) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const hbRes = await handlePublicHomepageBlocksApi(request, env);
      if (isAnonGet && !bypassEdgeCache && hbRes.status === 200 && hbRes.headers.get('Cache-Control') && hbRes.headers.get('Cache-Control').includes('s-maxage')) {
        recordPublicCachePut(edgeCache, request, hbRes, ctx);
      }
      return hbRes;
    }
    if (pathname === '/api/public/homepage-blocks/click' && request.method === 'POST') {
      return handlePublicHomepageBlockClick(request, env);
    }
    if (pathname === '/api/nav/config' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const b1Data = await (await handlePublicNavConfigApi(request, env)).json();
      const b2Data = await getPublishedNavBatch2Config(env);
      const b3Data = await getPublishedNavBatch3Config(env);
      const navRes = new Response(JSON.stringify({ ...b1Data, ...b2Data, ...b3Data }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' }
      });
      if (isAnonGet && navRes.status === 200) {
        recordPublicCachePut(edgeCache, request, navRes, ctx);
      }
      return navRes;
    }
    if (pathname === '/api/public/study-library/suggest' && request.method === 'POST') {
      return handlePublicStudySuggestApi(request, env);
    }
    if (pathname === '/sitemap-jobs.xml') {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const jobsMapRes = await handleJobsDirectorySitemapXml(request, env);
      if (isAnonGet && jobsMapRes.status === 200) {
        recordPublicCachePut(edgeCache, request, jobsMapRes, ctx);
      }
      return jobsMapRes;
    }
    if (pathname === '/api/public/odisha-hub' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicOdishaHubApi(request, env));
    }
    if (pathname === '/api/public/careers-hub' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCareersHubApi(request, env));
    }
    if (pathname === '/api/public/study-hub' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyHubApi(request, env));
    }
    if (pathname === '/api/public/scholarships-hub' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicScholarshipsHubApi(request, env));
    }
    if (pathname === '/api/public/exams-hub' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicExamsHubApi(request, env));
    }
    if (pathname === '/api/public/jobs-hub' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicJobsHubApi(request, env));
    }
    if (pathname === '/api/public/jobs/bootstrap' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicJobsBootstrapApi(request, env));
    }
    if (pathname === '/api/public/jobs/tree' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicJobsTreeApi(request, env));
    }
    if ((pathname === '/api/public/jobs' || pathname === '/api/public/jobs/list') && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicJobsListApi(request, env, ctx), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/jobs/article' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicJobsArticleApi(request, env));
    }
    if (pathname === '/api/public/jobs/telemetry' && request.method === 'POST') {
      return handlePublicJobsTelemetryApi(request, env);
    }
    if (pathname === '/api/public/careers/bootstrap' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCareersBootstrap(request, env));
    }
    if (pathname === '/api/public/careers/list' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (url.searchParams.has('preview_id') || url.searchParams.has('preview_token')) {
        return handlePublicCareersList(request, env, ctx);
      }
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCareersHubListApi(request, env), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/careers/qualification-paths' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCareerQualificationPathsApi(request, env), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/jobs-directory/overview' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicJobsOverviewApi(request, env);
    }
    if (pathname === '/api/public/jobs-directory/items' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicJobsItemsApi(request, env);
    }
    if (pathname === '/api/public/jobs-directory/suggest' && request.method === 'POST') {
      return handlePublicJobsSuggestApi(request, env);
    }
    if (pathname === '/sitemap-schemes.xml') {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const schemesMapRes = await handleSchemesDirectorySitemapXml(request, env);
      if (isAnonGet && schemesMapRes.status === 200) {
        recordPublicCachePut(edgeCache, request, schemesMapRes, ctx);
      }
      return schemesMapRes;
    }
    if (pathname === '/api/public/schemes-hub/list' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicSchemesHubListApi(request, env), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/schemes-hub/finder-rules' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicSchemesFinderRulesApi(request, env));
    }
    if (pathname === '/api/public/schemes/bootstrap' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicSchemesBootstrapApi(request, env));
    }
    if (pathname === '/api/public/schemes/tree' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicSchemesTreeApi(request, env));
    }
    if ((pathname === '/api/public/schemes' || pathname === '/api/public/schemes/list') && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicSchemesListApi(request, env, ctx), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/schemes/article' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicSchemesArticleApi(request, env));
    }
    if (pathname === '/api/public/schemes/telemetry' && request.method === 'POST') {
      return handlePublicSchemesTelemetryApi(request, env);
    }
    if (pathname === '/api/public/study/offline-pack' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyOfflinePackApi(request, env));
    }
    if ((pathname === '/api/public/study/bootstrap' || pathname === '/api/public/study-library/bootstrap') && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyBootstrapApi(request, env));
    }
    if (pathname === '/api/public/study/tree' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyTreeApi(request, env));
    }
    if (pathname === '/api/public/utilities/districts' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicUtilitiesApi(request, env, 'districts'));
    }
    if (pathname === '/api/public/utilities/portals' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicUtilitiesApi(request, env, 'portals'));
    }
    if (pathname === '/api/public/utilities/holidays' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicUtilitiesApi(request, env, 'holidays'));
    }
    if (pathname === '/api/public/study-library/categories' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyCategoriesApi(request, env), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/media-report' && (request.method === 'POST' || request.method === 'OPTIONS')) {
      return handlePublicMediaReportApi(request, env);
    }
    if (pathname === '/api/public/study-feedback' && (request.method === 'POST' || request.method === 'OPTIONS')) {
      return handlePublicStudyFeedbackApi(request, env);
    }
    if (pathname === '/api/public/study-library/list' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyLibraryListApi(request, env), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/study-library/requests' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicStudyRequestsApi(request, env);
    }
    const upvoteMatch = pathname.match(/^\/api\/public\/study-library\/requests\/(\d+)\/upvote$/);
    if (upvoteMatch && request.method === 'POST') {
      try { return await handlePublicStudyRequestUpvoteApi(request, env, upvoteMatch[1]); }
      catch (err) { return careersHubErrorResponse(err); }
    }
    if (pathname === '/api/public/study-library/submit' && request.method === 'POST') {
      try { return await handlePublicStudySubmitApi(request, env); }
      catch (err) { return careersHubErrorResponse(err); }
    }
    if (pathname === '/api/public/study' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyListApi(request, env, ctx));
    }
    if (pathname === '/api/public/study/article' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicStudyArticleApi(request, env));
    }
    if (pathname === '/api/public/study/telemetry' && request.method === 'POST') {
      return handlePublicStudyTelemetryApi(request, env);
    }
    if (pathname === '/api/public/study/doubts' && request.method === 'POST') {
      return handlePublicStudyDoubtsApi(request, env);
    }
    if (pathname === '/api/public/schemes-directory/overview' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicSchemesOverviewApi(request, env);
    }
    if (pathname === '/api/public/schemes-directory/items' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicSchemesItemsApi(request, env);
    }
    if (pathname === '/api/public/schemes-directory/suggest' && request.method === 'POST') {
      return handlePublicSchemesSuggestApi(request, env);
    }
    if (pathname === '/sitemap-community.xml') {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const communityMapRes = await handleCommunityDirectorySitemapXml(request, env);
      if (isAnonGet && communityMapRes.status === 200) {
        recordPublicCachePut(edgeCache, request, communityMapRes, ctx);
      }
      return communityMapRes;
    }
    if (pathname === '/api/public/community/bootstrap' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCommunityBootstrapApi(request, env));
    }
    if (pathname === '/api/public/community/tree' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCommunityTreeApi(request, env));
    }
    if ((pathname === '/api/public/community/posts' || pathname === '/api/public/community/list') && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCommunityFeedApi(request, env));
    }
    if (pathname === '/api/public/community/post' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicCommunityPostDetailApi(request, env));
    }
    if (pathname === '/api/public/community-directory/overview' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicCommunityOverviewApi(request, env);
    }
    if (pathname === '/api/public/community-directory/items' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicCommunityItemsApi(request, env);
    }
    if (pathname === '/api/public/community-directory/suggest' && request.method === 'POST') {
      return handlePublicCommunitySuggestApi(request, env);
    }
    if (pathname === '/api/public/about-live' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicAboutLiveApi(request, env);
    }
    if (pathname === '/api/public/lms-live' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicLmsLiveApi(request, env);
    }
    if (pathname === '/api/public/seo-overrides' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicSeoOverridesApi(request, env);
    }
    if (pathname === '/api/public/media-cloud' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicMediaCloudApi(request, env);
    }
    if (pathname === '/api/public/media-lite' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicMediaLiteApi(request, env);
    }
    if (/^\/api\/public\/about\/(stats|contact|tickets)\/?$/i.test(pathname)) {
      const abSub = pathname.replace(/^\/api\/public\/about\/?/, '');
      if (abSub.toLowerCase() === 'stats' && (request.method === 'GET' || request.method === 'HEAD')) {
        return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicAboutV482Api(request, env, 'stats'));
      }
      return handlePublicAboutV482Api(request, env, abSub);
    }
    if (pathname === '/api/public/about/bootstrap' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicAboutBootstrapApi(request, env));
    }
    if (pathname === '/api/public/about/tree' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicAboutTreeApi(request, env));
    }
    if (pathname === '/api/public/about/pages' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicAboutPagesApi(request, env));
    }
    if (pathname === '/api/public/about/article' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicAboutArticleApi(request, env));
    }
    if (pathname === '/api/public/about/sources' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicAboutSourcesApi(request, env));
    }
    if (pathname === '/api/public/about/inquiries' && request.method === 'POST') {
      return handlePublicAboutInquiriesApi(request, env);
    }
    if (pathname === '/api/public/about/telemetry' && request.method === 'POST') {
      return handlePublicAboutTelemetryApi(request, env);
    }
    if ((pathname === '/api/public/about-overview' || pathname === '/api/about/overview') && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const aboutRes = await handlePublicAboutOverviewApi(request, env);
      if (isAnonGet && aboutRes.status === 200) {
        recordPublicCachePut(edgeCache, request, aboutRes, ctx);
      }
      return aboutRes;
    }
    if (pathname === '/api/public/current-affairs' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const caRes = await handlePublicCurrentAffairsApi(request, env);
      if (isAnonGet && caRes.status === 200) {
        recordPublicCachePut(edgeCache, request, caRes, ctx);
      }
      return caRes;
    }
    if (pathname === '/api/public/search-index' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicSearchIndexApi(request, env), PUBLIC_LIST_EDGE_CACHE_CONTROL);
    }
    if (pathname === '/api/public/urgent-notice' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handlePublicUrgentNoticeApi(request, env);
    }
    if (pathname === '/api/public/reports' && request.method === 'POST') {
      return handlePublicReportSubmitApi(request, env);
    }
    if (pathname === '/api/public/search-zero' && request.method === 'POST') {
      return handlePublicSearchZeroApi(request, env);
    }
    if (pathname.startsWith('/api/public/exam-updates/')) {
      const sub = pathname.replace(/^\/api\/public\/exam-updates\/?/, '');
      return handlePublicExamUpdatesApi(request, env, sub);
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && isIndexNowKeyPath(pathname, env)) {
      return handleIndexNowKeyTxt(env);
    }
    if (pathname === '/sitemap.xml' || pathname === '/feed.xml' || pathname === '/rss.xml' || pathname === '/feed.json' || pathname === '/robots.txt' || pathname === '/llms.txt') {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      let seoRes;
      if (pathname === '/sitemap.xml') seoRes = await handleDynamicSitemapXml(request, env);
      else if (pathname === '/robots.txt') seoRes = handleDynamicRobotsTxt();
      else if (pathname === '/llms.txt') seoRes = await handleLlmsTxt(request, env);
      else if (pathname === '/feed.json') seoRes = await handlePublicJsonFeed(request, env);
      else seoRes = await handlePublicRssFeedXml(request, env);
      if (isAnonGet && seoRes.status === 200) {
        recordPublicCachePut(edgeCache, request, seoRes, ctx);
      }
      return seoRes;
    }
    if (pathname.startsWith('/api/content/') || /^\/api\/(jobs|current-affairs|mock-tests|resources)(\/|$)/.test(pathname)) {
      if (edgeCache && isAnonGet) {
        const hit = await edgeCache.match(request);
        if (hit) return hit;
      }
      const apiRes = await handleContent(request, env, ctx);
      let finalRes = apiRes;
      if (isAnonGet && apiRes.status === 200) {
        if (!apiRes.headers.has('Cache-Control')) {
          const h = new Headers(apiRes.headers);
          h.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
          finalRes = new Response(apiRes.body, { status: apiRes.status, statusText: apiRes.statusText, headers: h });
        }
        recordPublicCachePut(edgeCache, request, finalRes, ctx);
      }
      return finalRes;
    }
    if (pathname === '/api/user' || pathname.startsWith('/api/user/')) return handleUserApi(request, env);
    if (pathname.startsWith('/api/media/')) return handleMedia(request, env, ctx);

    // 1. /api/health
    if (pathname === '/api/health') {
      if (request.method === 'OPTIONS') return handleHealthOptions();
      if (request.method === 'GET') return handleHealthGet({ request, env, ctx });
    }

    // 2. /api/auth/register or /api/auth?action=register
    if (pathname === '/api/auth/register' || (pathname === '/api/auth' && url.searchParams.get('action') === 'register')) {
      if (request.method === 'OPTIONS') return handleRegisterOptions();
      if (request.method === 'POST') return handleRegisterPost({ request, env, ctx });
    }

    // 2a. /api/auth/resend-otp — dual-channel code re-dispatch (delegates to the
    // register handler, which preserves the pending password hash on resends)
    if (pathname === '/api/auth/resend-otp' || (pathname === '/api/auth' && url.searchParams.get('action') === 'resend-otp')) {
      if (request.method === 'OPTIONS') return handleRegisterOptions();
      if (request.method === 'POST') return handleRegisterPost({ request, env, ctx });
    }

    // 2b. /api/auth/verify-otp or /api/auth?action=verify-otp
    if (pathname === '/api/auth/verify-otp' || (pathname === '/api/auth' && url.searchParams.get('action') === 'verify-otp')) {
      if (request.method === 'OPTIONS') return handleVerifyOtpOptions();
      if (request.method === 'POST') return handleVerifyOtpPost({ request, env, ctx });
    }

    // 2c. /api/auth/verify-link or /api/auth?action=verify-link
    if (pathname === '/api/auth/verify-link' || (pathname === '/api/auth' && url.searchParams.get('action') === 'verify-link')) {
      if (request.method === 'OPTIONS') return handleVerifyLinkOptions();
      if (request.method === 'GET') return handleVerifyLinkGet({ request, env, ctx });
    }

    // 2d. /api/auth/forgot-password — dual-channel recovery request
    if (pathname === '/api/auth/forgot-password' || (pathname === '/api/auth' && url.searchParams.get('action') === 'forgot-password')) {
      if (request.method === 'OPTIONS') return handleForgotPasswordOptions();
      if (request.method === 'POST') return handleForgotPasswordPost({ request, env, ctx });
    }

    // 2e. /api/auth/verify-reset-otp — in-page OTP verification
    if (pathname === '/api/auth/verify-reset-otp' || (pathname === '/api/auth' && url.searchParams.get('action') === 'verify-reset-otp')) {
      if (request.method === 'OPTIONS') return handleVerifyResetOtpOptions();
      if (request.method === 'POST') return handleVerifyResetOtpPost({ request, env, ctx });
    }

    // 2f. /api/auth/reset-password — consumes OTP grant or magic link
    if (pathname === '/api/auth/reset-password' || (pathname === '/api/auth' && url.searchParams.get('action') === 'reset-password')) {
      if (request.method === 'OPTIONS') return handleResetPasswordOptions();
      if (request.method === 'POST') return handleResetPasswordPost({ request, env, ctx });
    }

    // 2g. /api/auth/verify-reset-token — magic-link validity check
    if (pathname === '/api/auth/verify-reset-token' || (pathname === '/api/auth' && url.searchParams.get('action') === 'verify-reset-token')) {
      if (request.method === 'OPTIONS') return handleVerifyResetTokenOptions();
      if (request.method === 'POST') return handleVerifyResetTokenPost({ request, env, ctx });
    }

    // 4. /api/auth/logout — revoke the active server session
    if (pathname === '/api/auth/logout' || (pathname === '/api/auth' && url.searchParams.get('action') === 'logout')) {
      if (request.method === 'OPTIONS') return handleLogoutOptions();
      if (request.method === 'POST') return handleLogoutPost({ request, env, ctx });
    }

    // 5. /api/auth/me — session introspection for client restoration
    if (pathname === '/api/auth/me' || (pathname === '/api/auth' && url.searchParams.get('action') === 'me')) {
      if (request.method === 'OPTIONS') return handleMeOptions();
      if (request.method === 'GET') return handleMeGet({ request, env, ctx });
    }

    // 6. /api/auth/login or /api/auth?action=login (Strict D1)
    if (pathname === '/api/auth/login' || (pathname === '/api/auth' && url.searchParams.get('action') === 'login')) {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
          }
        });
      }
      if (request.method === 'POST') return handleStrictD1Login(request, env, ctx);
    }

    // 6a. /api/auth/google & /api/auth/google/callback — Candidate-only Google OAuth 2.0 (also matched early at 0a-oauth)
    if (pathname === '/api/auth/google' || pathname === '/api/auth/google/') {
      if (request.method === 'GET' || request.method === 'HEAD') return handleGoogleAuthStart({ request, env, ctx });
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
    }
    if (pathname === '/api/auth/google/callback' || pathname === '/api/auth/google/callback/') {
      if (request.method === 'GET' || request.method === 'HEAD') return handleGoogleAuthCallback({ request, env, ctx });
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
    }

    // 6b. /api/auth/admin-email-otp/verify & /resend — Staff Email OTP Verification (v315)
    if (pathname === '/api/auth/admin-email-otp/verify') {
      if (request.method === 'POST') return handleAdminEmailOtpVerify({ request, env, ctx });
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    }
    if (pathname === '/api/auth/admin-email-otp/resend') {
      if (request.method === 'POST') return handleAdminEmailOtpResend({ request, env, ctx });
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    }

    // 7. /api/sync
    if (pathname === '/api/sync') {
      if (request.method === 'OPTIONS') return handleSyncOptions();
      if (request.method === 'GET') return handleSyncGet({ request, env, ctx });
      if (request.method === 'POST') return handleSyncPost({ request, env, ctx });
    }

    // 8. /api/candidate/bookmarks
    if (pathname === '/api/candidate/bookmarks') {
      if (request.method === 'OPTIONS') return handleBookmarksOptions();
      if (request.method === 'GET') return handleBookmarksGet({ request, env, ctx });
      if (request.method === 'POST') return handleBookmarksPost({ request, env, ctx });
    }

    // 9. /api/candidate/checklist
    if (pathname === '/api/candidate/checklist') {
      if (request.method === 'OPTIONS') return handleChecklistOptions();
      if (request.method === 'GET') return handleChecklistGet({ request, env, ctx });
      if (request.method === 'POST') return handleChecklistPost({ request, env, ctx });
    }

    // 9a. /api/candidate/account (v504 Authenticated Account & Profile Update)
    if (pathname === '/api/candidate/account') {
      if (request.method === 'OPTIONS') return handleCandidateAccountOptions();
      if (request.method === 'POST') return handleCandidateAccountPost({ request, env });
    }
    // 9b. /api/candidate/lms-feed & v561/v562 Onboarding Architect / Mode / Roadmap / Presets / Doc-Toggle / AI Coach APIs
    if (pathname === '/api/candidate/lms-feed' || pathname === '/api/candidate/lms-feed/') {
      return handleCandidateLmsFeed(request, env);
    }
    if (pathname === '/api/candidate/onboarding-design' || pathname === '/api/candidate/onboarding-design/') {
      return handleCandidateOnboardingDesign(request, env);
    }
    if (pathname === '/api/candidate/workspace-mode' || pathname === '/api/candidate/workspace-mode/') {
      return handleCandidateWorkspaceMode(request, env);
    }
    if (pathname === '/api/candidate/roadmap-toggle' || pathname === '/api/candidate/roadmap-toggle/') {
      return handleCandidateRoadmapToggle(request, env);
    }
    if (pathname === '/api/candidate/presets' || pathname === '/api/candidate/presets/') {
      return handleCandidatePresets(request, env);
    }
    if (pathname === '/api/candidate/doc-toggle' || pathname === '/api/candidate/doc-toggle/') {
      return handleCandidateDocToggle(request, env);
    }
    if (pathname === '/api/candidate/assignment-toggle' || pathname === '/api/candidate/assignment-toggle/') {
      return handleCandidateAssignmentToggle(request, env);
    }
    if (pathname === '/api/candidate/ai-coach' || pathname === '/api/candidate/ai-coach/') {
      return handleCandidateAiCoach(request, env);
    }
    if (pathname === '/api/candidate/track-resolve' || pathname === '/api/candidate/track-resolve/') {
      return handleCandidateTrackResolve(request, env);
    }
    if (pathname === '/api/candidate/generate-syllabus' || pathname === '/api/candidate/generate-syllabus/') {
      return handleCandidateGenerateSyllabus(request, env);
    }
    if (pathname === '/api/candidate/requests' || pathname === '/api/candidate/requests/') {
      return handleCandidateRequests(request, env);
    }
    if (pathname === '/api/candidate/syllabus-toggle' || pathname === '/api/candidate/syllabus-toggle/') {
      return handleCandidateSyllabusToggle(request, env);
    }
    if (pathname === '/api/candidate/mistake-log' || pathname === '/api/candidate/mistake-log/') {
      return handleCandidateMistakeLog(request, env);
    }
    if (pathname === '/api/candidate/application-stage' || pathname === '/api/candidate/application-stage/') {
      return handleCandidateApplicationStage(request, env);
    }
    if (pathname === '/api/public/homepage-live') {
      return handlePublicHomepageLiveApi(request, env);
    }
    if (pathname === '/api/public/exam-updates-live') {
      return handlePublicExamUpdatesLiveApi(request, env);
    }
    if (pathname === '/api/public/careers-live') {
      return handlePublicCareersLiveApi(request, env);
    }
    if (pathname === '/api/public/schemes-live') {
      return handlePublicSchemesLiveApi(request, env);
    }
    if (pathname === '/api/public/jobs-live') {
      return handlePublicJobsLiveApi(request, env);
    }
    if (pathname === '/api/public/study-live' || pathname === '/api/public/study-live/') {
      return handlePublicStudyLiveApi(request, env);
    }
    if (pathname === '/api/public/utilities-live' || pathname === '/api/public/utilities-live/') {
      return handlePublicUtilitiesLiveApi(request, env);
    }
    if (pathname === '/api/public/community-live' || pathname === '/api/public/community-live/') {
      return handlePublicCommunityLiveApi(request, env);
    }

    // 9a-dpdp. v556 Candidate Auth Hardening & DPDP Rules 2025 Self-Service Rights
    if (/^\/api\/candidate\/(register|login|verify-email|forgot-password|reset-password|change-password|export-data|delete-account|compliance-state)\/?$/.test(pathname)) {
      const sub = pathname.replace(/^\/api\/candidate\/|\/$/g, '');
      return handleCandidateAuthDpdpApi(request, env, ctx, sub);
    }

    // 9a. /api/candidate/ai-assistant (v319 Free-Tier Candidate Study & Eligibility AI)
    if (pathname === '/api/candidate/ai-assistant') {
      if (request.method === 'GET' || request.method === 'POST') {
        return handleCandidateAiAssistant({ request, env });
      }
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, POST' } });
    }

    // 9c. /api/search/semantic (v320 Free-Tier "Ask CSOdisha" Semantic Search)
    if (pathname === '/api/search/semantic') {
      if (request.method === 'GET') {
        return handlePublicSemanticSearch({ request, env, ctx });
      }
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
    }

    // 9d. /api/public/guides (v348 Informative Articles & Guides Public Feed)
    if (pathname === '/api/public/guides' && (request.method === 'GET' || request.method === 'HEAD')) {
      return serveEdgeCachedPublicApi(request, edgeCache, ctx, isAnonGet, () => handlePublicGuidesApi(request, env, url));
    }

    // 9b. v244 Candidate Hub Governance & Live Workspace APIs
    if (pathname === '/api/candidate/hub-config' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleCandidateHubConfigApi(request, env);
    }
    if (pathname === '/api/candidate/matches' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleCandidateMatchesApi(request, env);
    }
    if (pathname === '/api/candidate/workspace') {
      return handleCandidateWorkspaceApi(request, env);
    }
    if (pathname === '/api/candidate/profile' || pathname === '/api/auth/profile') {
      return handleCandidateProfileApi(request, env);
    }
    if (pathname === '/api/candidate/assigned-items' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleCandidateAssignedItemsApi(request, env);
    }
    if (pathname === '/api/candidate/assigned-items/ack' && request.method === 'POST') {
      return handleCandidateAssignedAckApi(request, env);
    }
    if (pathname === '/api/candidate/study-progress' && (request.method === 'GET' || request.method === 'POST')) {
      return handleCandidateStudyProgressApi(request, env);
    }
    // v529: Live D1 Edge 301/302 Redirects (30s in-memory cached, invalidated on admin mutation)
    const edgeSeoRedir = await matchEdgeSeoRedirect(request, env, ctx);
    if (edgeSeoRedir) return edgeSeoRedir;

    if (pathname === '/candidate' || pathname === '/candidate/' || pathname === '/dashboard' || pathname === '/dashboard/' || pathname === '/portal' || pathname === '/portal/') {
      return Response.redirect(new URL('/student-dashboard/', url.origin).toString(), 301);
    }

    // v482: Canonical 301 redirects for legacy root legal/about paths (before institutional fallback)
    const V482_LEGAL_REDIRECTS = {
      '/privacy': '/about/privacy-policy',
      '/privacy/': '/about/privacy-policy',
      '/privacy-policy': '/about/privacy-policy',
      '/privacy-policy/': '/about/privacy-policy',
      '/terms': '/about/terms',
      '/terms/': '/about/terms',
      '/terms-of-use': '/about/terms',
      '/terms-of-use/': '/about/terms',
      '/disclaimer': '/about/disclaimer',
      '/disclaimer/': '/about/disclaimer',
      '/contact': '/about/contact',
      '/contact/': '/about/contact',
      '/editorial-policy': '/about/editorial-policy',
      '/editorial-policy/': '/about/editorial-policy',
      '/advertise': '/about/advertise',
      '/advertise/': '/about/advertise',
      '/about-us': '/about/',
      '/about-us/': '/about/'
    };
    const v482LegalDest = V482_LEGAL_REDIRECTS[pathname.toLowerCase()];
    if (v482LegalDest) {
      return Response.redirect(new URL(v482LegalDest + url.search, url.origin).toString(), 301);
    }

    // v310: Dynamic D1 institutional & legal pages (/about/, /terms/, /privacy/, /copyright/, /disclaimer/, /contact/)
    // with graceful fallback to static HTML / canonical redirects when uncustomized
    const instRes = await handlePublicInstitutionalRoute(request, env, pathname, url);
    if (instRes) return instRes;

    // v296: Clean 301 canonical redirects for retired legacy/duplicate HTML routes
    const LEGACY_CANONICAL_REDIRECTS = {
      // v368: canonical extensionless redirects for legacy .html entry points
      '/index.html': '/',
      '/guides.html': '/guides/',
      '/guides/index.html': '/guides/',
      '/login.html': '/login',
      '/signup.html': '/signup',
      '/about.html': '/about/',
      '/about-us': '/about/',
      '/about-us/': '/about/',
      '/about-us.html': '/about/',
      '/accessibility': '/about/',
      '/accessibility.html': '/about/',
      '/editorial-policy': '/about/editorial-policy',
      '/editorial-policy/': '/about/editorial-policy',
      '/editorial-policy.html': '/about/editorial-policy',
      '/legal-revisions': '/about/',
      '/legal-revisions.html': '/about/',
      '/trust-layer': '/about/',
      '/trust-layer/': '/about/',
      '/trust-layer/index.html': '/about/',
      '/contact': '/about/contact',
      '/contact/': '/about/contact',
      '/contact.html': '/about/contact',
      '/advertise': '/about/advertise',
      '/advertise/': '/about/advertise',
      '/advertise.html': '/about/advertise',
      '/privacy': '/about/privacy-policy',
      '/privacy/': '/about/privacy-policy',
      '/privacy.html': '/about/privacy-policy',
      '/privacy-policy': '/about/privacy-policy',
      '/privacy-policy/': '/about/privacy-policy',
      '/privacy-policy/index.html': '/about/privacy-policy',
      '/cookie-policy': '/about/privacy-policy',
      '/cookie-policy.html': '/about/privacy-policy',
      '/terms': '/about/terms',
      '/terms/': '/about/terms',
      '/terms.html': '/about/terms',
      '/terms-of-use': '/about/terms',
      '/terms-of-use/': '/about/terms',
      '/terms-of-use/index.html': '/about/terms',
      '/delivery-policy': '/about/terms',
      '/delivery-policy.html': '/about/terms',
      '/refund-policy': '/about/terms',
      '/refund-policy.html': '/about/terms',
      '/disclaimer': '/about/disclaimer',
      '/disclaimer/': '/about/disclaimer',
      '/disclaimer.html': '/about/disclaimer',
      '/disclaimer/index.html': '/about/disclaimer',
      '/copyright': '/copyright-policy/',
      '/copyright.html': '/copyright-policy/',
      '/corrections-policy': '/community/report-correction',
      '/corrections-policy.html': '/community/report-correction',
      '/faqs': '/support/#faqs',
      '/faqs.html': '/support/#faqs',
      '/community-guidelines': '/community/',
      '/community-guidelines.html': '/community/',
      '/career-guidance': '/careers/',
      '/career-guidance/': '/careers/',
      '/career-guidance/index.html': '/careers/',
      '/study-path-finder': '/careers/',
      '/study-path-finder/': '/careers/',
      '/study-path-finder/index.html': '/careers/',
      '/opportunity-compass': '/careers/',
      '/opportunity-compass/': '/careers/',
      '/opportunity-compass/index.html': '/careers/',
      '/finder': '/careers/',
      '/job-opportunity-finder': '/jobs/',
      '/job-opportunity-finder/': '/jobs/',
      '/job-opportunity-finder/index.html': '/jobs/',
      '/scheme-opportunity-finder': '/schemes/',
      '/scheme-opportunity-finder/': '/schemes/',
      '/scheme-opportunity-finder/index.html': '/schemes/',
      '/scholarship-guidance': '/schemes/',
      '/scholarship-guidance/': '/schemes/',
      '/scholarship-guidance/index.html': '/schemes/',
      '/schemes': '/schemes/',
      '/schemes-benefits': '/schemes/',
      '/schemes-benefits/': '/schemes/',
      '/schemes-benefits/index.html': '/schemes/',
      '/study': '/study-library/',
      '/study/': '/study-library/',
      '/study/index.html': '/study-library/',
      '/study/examinations': '/study-library/',
      '/study/examinations/': '/study-library/',
      '/study/examinations/index.html': '/study-library/',
      '/education-explorer': '/study-library/',
      '/education-explorer/': '/study-library/',
      '/education-explorer/index.html': '/study-library/',
      '/library': '/study-library/',
      '/jobs': '/jobs/',
      '/updates': '/updates/',
      '/updates.html': '/updates/',
      '/updates/index.html': '/updates/',
      '/exams': '/exams/',
      '/exams.html': '/exams/',
      '/exams/index.html': '/exams/',
      '/scholarships': '/scholarships/',
      '/scholarships.html': '/scholarships/',
      '/scholarships/index.html': '/scholarships/',
      '/study-materials': '/study-materials/',
      '/study-materials.html': '/study-materials/',
      '/study-materials/index.html': '/study-materials/',
      '/career-paths': '/career-paths/',
      '/career-paths.html': '/career-paths/',
      '/career-paths/index.html': '/career-paths/',
      '/odisha-special': '/odisha-special/',
      '/odisha-special.html': '/odisha-special/',
      '/odisha-special/index.html': '/odisha-special/',
      '/careers': '/careers/',
      '/community': '/community/',
      '/about': '/about/'
    };
    // v466: retired hubs & widgets -> canonical destinations (301)
    if (request.method === 'GET' || request.method === 'HEAD') {
      const v466Retired = [
        [/^\/study-library\/exams-results(\.html)?(\/.*)?$/i, '/exam-updates/'],
        [/^\/study-library\/pyq(\.html)?\/?$/i, '/study-library/pyqs/'],
        [/^\/current-affairs(\.html)?(\/.*)?$/i, '/study-library/current-affairs/'],
        [/^\/results(\.html)?(\/.*)?$/i, '/exam-updates/results/'],
        [/^\/admit-cards(\.html)?(\/.*)?$/i, '/exam-updates/admit-cards/'],
        [/^\/(exams|admissions)(\.html)?(\/.*)?$/i, '/exam-updates/'],
        [/^\/scholarships(\.html)?(\/.*)?$/i, '/schemes/'],
        [/^\/mock-tests(\.html)?(\/.*)?$/i, '/study-library/'],
        [/^\/odisha-special(\.html)?(\/.*)?$/i, '/utilities/#odisha-atlas'],
        [/^\/tools(\.html)?(\/.*)?$/i, '/utilities/'],
        [/^\/(orsp-salary|income-tax|arrear|pension|macp|da-hra|rti-letter|helpdesk|grievance-tracker|multi-post|subscription-alerts|watchlist|qr-flyer)[a-z0-9-]*(\/.*)?$/i, '/utilities/']
      ];
      for (const [re, dest] of v466Retired) {
        if (re.test(pathname)) return Response.redirect(new URL(dest, url.origin).toString(), 301);
      }
      // v478: Flat utility pages canonical extensionless routing (/utilities/<slug>/ -> 301 /utilities/<slug>; serve utilities/<slug>.html cleanly)
      const utilMatch = pathname.match(/^\/utilities\/([a-z0-9-]+)(\/|(?:\.html))?$/i);
      if (utilMatch) {
        const uSlug = utilMatch[1].toLowerCase();
        const uSuffix = utilMatch[2] || '';
        if (UTILITY_SLUGS.includes(uSlug)) {
          if (uSuffix === '/' || uSuffix.toLowerCase() === '.html') {
            return Response.redirect(new URL(`/utilities/${uSlug}${url.search}`, url.origin).toString(), 301);
          }
          if (env.ASSETS) {
            const assetReq = new Request(new URL(`/utilities/${uSlug}.html`, url.origin), { method: request.method, headers: request.headers });
            const assetRes = await env.ASSETS.fetch(assetReq);
            if (assetRes && assetRes.ok) {
              const h = new Headers(assetRes.headers);
              h.set('Content-Type', 'text/html; charset=utf-8');
              return new Response(assetRes.body, { status: 200, headers: h });
            }
          }
        }
      }
      // v482: Flat about pages canonical extensionless routing (/about/<slug>/ & .html -> 301 /about/<slug>; serve about/<slug>.html cleanly)
      const aboutMatch = pathname.match(/^\/about\/([a-z0-9-]+)(\/|(?:\.html))?$/i);
      if (aboutMatch) {
        const aSlug = aboutMatch[1].toLowerCase();
        const aSuffix = aboutMatch[2] || '';
        if (ABOUT_SLUGS.includes(aSlug)) {
          if (aSuffix === '/' || aSuffix.toLowerCase() === '.html') {
            return Response.redirect(new URL(`/about/${aSlug}${url.search}`, url.origin).toString(), 301);
          }
          if (env.ASSETS) {
            const assetReq = new Request(new URL(`/about/${aSlug}.html`, url.origin), { method: request.method, headers: request.headers });
            const assetRes = await env.ASSETS.fetch(assetReq);
            if (assetRes && assetRes.ok) {
              const h = new Headers(assetRes.headers);
              h.set('Content-Type', 'text/html; charset=utf-8');
              return new Response(assetRes.body, { status: 200, headers: h });
            }
          }
        }
      }
      // v480: Flat community pages canonical extensionless routing (/community/<slug>/ & .html -> 301 /community/<slug>; serve community/<slug>.html cleanly)
      const commMatch = pathname.match(/^\/community\/([a-z0-9-]+)(\/|(?:\.html))?$/i);
      if (commMatch) {
        const cSlug = commMatch[1].toLowerCase();
        const cSuffix = commMatch[2] || '';
        if (COMMUNITY_SLUGS.includes(cSlug)) {
          if (cSuffix === '/' || cSuffix.toLowerCase() === '.html') {
            return Response.redirect(new URL(`/community/${cSlug}${url.search}`, url.origin).toString(), 301);
          }
          if (env.ASSETS) {
            const assetReq = new Request(new URL(`/community/${cSlug}.html`, url.origin), { method: request.method, headers: request.headers });
            const assetRes = await env.ASSETS.fetch(assetReq);
            if (assetRes && assetRes.ok) {
              const h = new Headers(assetRes.headers);
              h.set('Content-Type', 'text/html; charset=utf-8');
              return new Response(assetRes.body, { status: 200, headers: h });
            }
          }
        }
      }
      // v474: /exam-updates/<category> canonical slash + /exam-updates/<notice-slug> SSR detail page
      const examMatch = pathname.match(/^\/exam-updates\/([^/]+)\/?$/);
      if (examMatch) {
        const seg = decodeURIComponent(examMatch[1]).toLowerCase();
        if (RESERVED_EXAM_CATEGORIES.includes(seg)) {
          if (!pathname.endsWith('/')) {
            return Response.redirect(new URL(`/exam-updates/${seg}/`, url.origin).toString(), 301);
          }
        } else if (seg !== 'index.html' && !/\.[a-z0-9]{2,5}$/i.test(seg)) {
          const examDetailRes = await renderExamUpdateDetailPage(request, env, decodeURIComponent(examMatch[1]));
          if (examDetailRes) return examDetailRes;
        }
      }
      if ((pathname === '/jobs/' || pathname === '/jobs/index.html' || pathname === '/jobs') && url.searchParams.has('cat')) {
        const catQ = (url.searchParams.get('cat') || '').toLowerCase();
        const destPath = JOBS_V466_CATEGORIES.includes(catQ) ? `/jobs/${catQ}/` : '/jobs/';
        const catDest = new URL(destPath, url.origin);
        for (const [k, v] of url.searchParams) { if (k !== 'cat') catDest.searchParams.set(k, v); }
        return Response.redirect(catDest.toString(), 301);
      }
    }
    // v466: dedicated /jobs/<category>/ listing routes serve static category template (fallback to /jobs/index.html)
    {
      const catRouteMatch = pathname.match(/^\/jobs\/([a-z-]+)\/?(index\.html)?$/);
      if (catRouteMatch && JOBS_V466_CATEGORIES.includes(catRouteMatch[1]) && env.ASSETS && (request.method === 'GET' || request.method === 'HEAD')) {
        if (!pathname.endsWith('/') && !catRouteMatch[2]) {
          return Response.redirect(new URL(`/jobs/${catRouteMatch[1]}/`, url.origin).toString(), 301);
        }
        let catShell = await env.ASSETS.fetch(new Request(new URL(`/jobs/${catRouteMatch[1]}/index.html`, url.origin)));
        if (!catShell.ok) {
          catShell = await env.ASSETS.fetch(new Request(new URL('/jobs/index.html', url.origin)));
        }
        if (catShell.ok) {
          let catHtml = await catShell.text();
          if (!catHtml.includes(`data-cso-jobs-cat="${catRouteMatch[1]}"`)) {
            catHtml = catHtml.replace(
              /<body\s+class="cso-portal-page"\s+data-cso-portal="jobs">/i,
              `<body class="cso-portal-page" data-cso-portal="jobs" data-cso-jobs-cat="${catRouteMatch[1]}">`
            );
          }
          return new Response(catHtml, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' }
          });
        }
      }
    }
    const exactLegacyRedirect = LEGACY_CANONICAL_REDIRECTS[pathname];
    if (exactLegacyRedirect && (request.method === 'GET' || request.method === 'HEAD')) {
      const legacyDest = new URL(exactLegacyRedirect, url.origin);
      if (url.search && !legacyDest.search && !legacyDest.hash) legacyDest.search = url.search;
      return Response.redirect(legacyDest.toString(), 301);
    }

    if (pathname === '/about/' && url.searchParams.has('section')) {
      return Response.redirect(new URL('/about/', url.origin).toString(), 301);
    }

    if (pathname === '/jobs-careers' || pathname === '/jobs-careers/' || pathname === '/jobs-careers/index.html') {
      const dest = new URL('/jobs/', url.origin);
      const qVal = url.searchParams.get('q');
      const slugVal = url.searchParams.get('slug') || url.searchParams.get('job');
      if (slugVal) dest.searchParams.set('slug', slugVal);
      if (qVal) dest.searchParams.set('q', qVal);
      return Response.redirect(dest.toString(), 301);
    }

    const legacyJobsTarget = LEGACY_JOBS_REDIRECTS[pathname];
    if (legacyJobsTarget) {
      return Response.redirect(new URL(legacyJobsTarget, url.origin).toString(), 301);
    }

    if (pathname.startsWith('/jobs-careers/') && !pathname.startsWith('/jobs-careers/assets/')) {
      const detailSlug = matchJobsDetailPath(pathname) || (url.searchParams.get('slug') || '').trim();
      if (pathname.startsWith('/jobs-careers/detail')) {
        const dest = new URL('/jobs/', url.origin);
        if (detailSlug) dest.searchParams.set('slug', detailSlug);
        return Response.redirect(dest.toString(), 301);
      }
      const catMatch = matchJobsCategoryPath(pathname);
      if (catMatch) {
        const catTargetMap = {
          'career-explorer': '/careers/',
          'career-development': '/careers/',
          'scholarships-support': '/schemes/',
          'courses-exams': '/study-library/'
        };
        return Response.redirect(new URL(catTargetMap[catMatch.slug] || '/jobs/', url.origin).toString(), 301);
      }
      return Response.redirect(new URL('/jobs/', url.origin).toString(), 301);
    }

    if (pathname.startsWith('/study-library/') && !pathname.startsWith('/study-library/assets/')) {
      const slRest = pathname.replace(/^\/study-library\//, '').replace(/\/+$/, '');
      const slLower = (() => { try { return decodeURIComponent(slRest).toLowerCase(); } catch { return slRest.toLowerCase(); } })();
      if (slRest && !slRest.includes('/') && RESERVED_STUDY_SLUGS.includes(slLower)) {
        if (!pathname.endsWith('/')) {
          return Response.redirect(new URL(`/study-library/${slLower}/`, url.origin).toString(), 301);
        }
        // Let env.ASSETS serve /study-library/<reserved>/index.html directly
      } else if (slRest && !/\.[a-z0-9]{2,5}$/i.test(slRest) && slRest !== 'index.html' && (request.method === 'GET' || request.method === 'HEAD')) {
        // v535: Hierarchical Study Library Categories (/study-library/:category/), Sub-Categories (/study-library/:category/:subcategory/) & Individual Note Pages
        try {
          const hierarchyRes = await handleStudyHierarchyRoute(request, env, url);
          if (hierarchyRes) return hierarchyRes;
        } catch (err) {
          console.error('Study hierarchy route error:', err);
        }
        if (!slRest.includes('/')) {
          try {
            const studyDetailRes = await renderStudyDetailPage(request, env, decodeURIComponent(slRest));
            if (studyDetailRes) return studyDetailRes;
          } catch { /* fall through */ }
          const studyRes = await handlePublicStudyLibraryRoute(request, env, url);
          if (studyRes) return studyRes;
        }
      }
    }
    if (pathname.startsWith('/jobs/')) {
      const jRest = pathname.replace(/^\/jobs\//, '').replace(/\/+$/, '');
      const querySlug = (url.searchParams.get('slug') || '').trim();
      const jobArticleSlug = (jRest && !jRest.includes('/') && !/\.[a-z0-9]{2,5}$/i.test(jRest) && jRest !== 'index.html')
        ? decodeURIComponent(jRest)
        : ((pathname === '/jobs/' || pathname === '/jobs/index.html') && querySlug ? querySlug : '');

      if (jobArticleSlug && env.DB && env.ASSETS) {
        try {
          const row = await env.DB.prepare(
            `SELECT * FROM job_articles WHERE slug = ? AND is_published = 1 LIMIT 1`
          ).bind(jobArticleSlug).first();
          if (row) {
            const shellRes = await env.ASSETS.fetch(new Request(new URL('/jobs/index.html', url.origin)));
            if (shellRes.ok) {
              const baseHtml = await shellRes.text();
              const origin = url.origin || 'https://csodisha.com';
              const canonical = `${origin}/jobs/${encodeURIComponent(row.slug)}`;
              const ogImage = toAbsoluteHttpsUrl(row.cover_image_url, origin) || `${origin}/assets/img/cso-logo-400.webp`;
              const jsonLdBlocks = buildJobDetailJsonLdBlocks(row, origin);
              const quizPayload = buildArticleMiniQuizPayload(row, 'job');
              const ssrFallbackArticle = buildJobSsrFallbackArticleHtml(row, origin);
              let hydratedHtml = injectJsonLdAndMetaIntoHtml(baseHtml, {
                title: row.title_en,
                description: row.summary_en || '',
                body: row.article_body_en || '',
                canonical,
                ogImage,
                ogType: 'article',
                publishedTime: row.published_at || row.updated_at || '',
                modifiedTime: row.updated_at || row.published_at || '',
                origin,
                jsonLdBlocks
              }).replace(
                /<body\s+class="cso-portal-page"\s+data-cso-portal="jobs">/i,
                '<body class="cso-portal-page" data-cso-portal="jobs" data-cso-job-detail="1">'
              ).replace(
                /<section\s+id="cso-jobs-hub-root"\s+class="cso-jobs-hub-root"\s+aria-label="Live Jobs and Recruitment Hub">/i,
                '<section id="cso-jobs-hub-root" class="cso-jobs-hub-root" aria-label="Live Jobs and Recruitment Hub" hidden>'
              );
              const jobDiscussBar = renderCommunityDiscussBar(row.recruiting_body || row.slug || 'JOBS', row.recruiting_body || row.title_en);
              const jobPortalRootRe = /<section\s+id="cso-jobs-portal-root"\s+class="cso-jobs-portal-root"\s+aria-label="Live Jobs Publishing Portal"\s+hidden>[\s\S]*?cso-portal-skeleton[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/section>/i;
              if (jobPortalRootRe.test(hydratedHtml)) {
                hydratedHtml = hydratedHtml.replace(
                  jobPortalRootRe,
                  `<section id="cso-jobs-portal-root" class="cso-jobs-portal-root" aria-label="Live Jobs Publishing Portal">\n${ssrFallbackArticle}\n${jobDiscussBar}\n      </section>`
                );
              } else {
                hydratedHtml = hydratedHtml.replace(
                  /<section\s+id="cso-jobs-portal-root"\s+class="cso-jobs-portal-root"\s+aria-label="Live Jobs Publishing Portal"\s+hidden>/i,
                  `<section id="cso-jobs-portal-root" class="cso-jobs-portal-root" aria-label="Live Jobs Publishing Portal">\n${ssrFallbackArticle}\n${jobDiscussBar}`
                );
              }
              hydratedHtml = hydratedHtml.replace(
                /<\/body>/i,
                `  <script type="application/json" id="cso-article-quiz-data">${serializeQuizJson(quizPayload)}</script>\n</body>`
              );
              return new Response(hydratedHtml, {
                status: 200,
                headers: {
                  'Content-Type': 'text/html; charset=utf-8',
                  'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60'
                }
              });
            }
          }
        } catch { /* fall through to legacy directory / SPA redirect */ }
      }

      const jobsRes = await handlePublicJobsRoute(request, env, url);
      if (jobsRes && jobsRes.status !== 404) return jobsRes;
      if (jRest && !jRest.includes('/') && !/\.[a-z0-9]{2,5}$/i.test(jRest) && jRest !== 'index.html') {
        const dest = new URL('/jobs/', url.origin);
        dest.searchParams.set('slug', decodeURIComponent(jRest));
        return Response.redirect(dest.toString(), 302);
      }
      if (jobsRes) return jobsRes;
    }
    if (pathname.startsWith('/schemes/') && !pathname.startsWith('/schemes/assets/')) {
      const sRest = pathname.replace(/^\/schemes\//, '').replace(/\/+$/, '');
      const sRestLower = (() => { try { return decodeURIComponent(sRest).toLowerCase(); } catch { return sRest.toLowerCase(); } })();
      const sQuerySlug = (url.searchParams.get('slug') || '').trim();

      // v476 reserved-slug protection: dedicated finders serve static HTML; domain slugs redirect to /schemes/?domain=<slug>
      if (sRest && !sRest.includes('/') && RESERVED_SCHEME_SLUGS.includes(sRestLower)) {
        if (sRestLower === 'eligibility-checker' || sRestLower === 'scholarship-finder') {
          if (!pathname.endsWith('/')) {
            return Response.redirect(new URL(`/schemes/${sRestLower}/`, url.origin).toString(), 301);
          }
          // Let env.ASSETS serve /schemes/<finder>/index.html directly
        } else {
          const domDest = new URL('/schemes/', url.origin);
          domDest.searchParams.set('domain', sRestLower);
          return Response.redirect(domDest.toString(), 302);
        }
      } else {
        const schemeArticleSlug = (sRest && !sRest.includes('/') && !/\.[a-z0-9]{2,5}$/i.test(sRest) && sRest !== 'index.html')
          ? decodeURIComponent(sRest)
          : ((pathname === '/schemes/' || pathname === '/schemes/index.html') && sQuerySlug ? sQuerySlug : '');

        if (schemeArticleSlug && !RESERVED_SCHEME_SLUGS.includes(schemeArticleSlug.toLowerCase()) && env.DB && (request.method === 'GET' || request.method === 'HEAD')) {
          try {
            const v476Reader = await renderSchemeDetailPage(request, env, schemeArticleSlug);
            if (v476Reader) return v476Reader;
          } catch { /* fall through */ }
        }

        if (sRest && !sRest.includes('/') && !/\.[a-z0-9]{2,5}$/i.test(sRest) && sRest !== 'index.html') {
          const schemesRes = await handlePublicSchemesRoute(request, env, pathname);
          if (schemesRes && schemesRes.status !== 404) return schemesRes;
          const dest = new URL('/schemes/', url.origin);
          dest.searchParams.set('slug', decodeURIComponent(sRest));
          return Response.redirect(dest.toString(), 302);
        }
      }
    }
    if (pathname.startsWith('/careers/') && !pathname.startsWith('/careers/assets/')) {
      const cRest = pathname.replace(/^\/careers\//, '').replace(/\/+$/, '');
      if (cRest && !cRest.includes('/') && !/\.[a-z0-9]{2,5}$/i.test(cRest) && cRest !== 'index.html') {
        let cSlug = cRest;
        try { cSlug = decodeURIComponent(cRest).toLowerCase(); } catch { /* keep raw */ }
        if (RESERVED_CAREER_SLUGS.includes(cSlug)) {
          // v475 reserved-slug protection: never SSR-route these as /careers/<slug>
          const pillarDest = new URL('/careers/', url.origin);
          if (cSlug === 'update' || cSlug === 'guide') pillarDest.searchParams.set('format', cSlug);
          else if (cSlug !== 'by-qualification') pillarDest.searchParams.set('pillar', cSlug);
          if (cSlug !== 'by-qualification') return Response.redirect(pillarDest.toString(), 302);
        } else if (request.method === 'GET' || request.method === 'HEAD') {
          const careerRes = await renderCareerDetailPage(request, env, cSlug);
          if (careerRes) return careerRes;
        }
      }
    }
    if (pathname.startsWith('/current-affairs/') && !pathname.startsWith('/current-affairs/assets/')) {
      const caRest = pathname.replace(/^\/current-affairs\//, '').replace(/\/+$/, '');
      if (caRest && !caRest.includes('/') && !/\.[a-z0-9]{2,5}$/i.test(caRest) && caRest !== 'index.html') {
        const dest = new URL('/current-affairs/', url.origin);
        dest.searchParams.set('slug', decodeURIComponent(caRest));
        return Response.redirect(dest.toString(), 302);
      }
    }
    if (pathname === '/guides' || pathname.startsWith('/guides/')) {
      const guidesRes = await handlePublicGuidesRoute(request, env, url);
      if (guidesRes) return guidesRes;
    }
    if (pathname.startsWith('/community/q/')) {
      const qSlug = decodeURIComponent(pathname.slice('/community/q/'.length).replace(/\/+$/, ''));
      if (qSlug && !qSlug.includes('/') && (request.method === 'GET' || request.method === 'HEAD')) {
        const threadRes = await renderCommunityThreadPage(request, env, qSlug);
        if (threadRes) return threadRes;
      }
    }
    if (pathname.startsWith('/community/')) {
      const communityRes = await handlePublicCommunityRoute(request, env, pathname);
      if (communityRes) return communityRes;
    }

    // Fall back to static asset binding
    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      let res = await env.ASSETS.fetch(request);
      const isPageReq = (request.method === 'GET' || request.method === 'HEAD') && !pathname.startsWith('/api/') && !pathname.startsWith('/assets/') && (pathname.endsWith('/') || pathname.endsWith('.html') || !/\.[a-z0-9]+$/i.test(pathname));
      if (isPageReq) {
        const dynRedirect = await matchDynamicRedirect(env, pathname, ctx);
        if (dynRedirect && dynRedirect.target_path && dynRedirect.target_path !== pathname) {
          const destUrl = dynRedirect.target_path.startsWith('http') ? dynRedirect.target_path : new URL(dynRedirect.target_path, url.origin).toString();
          return Response.redirect(destUrl, dynRedirect.status_code || 301);
        }
        const redirectTarget = await getPageRedirect(env, pathname);
        if (redirectTarget && redirectTarget.startsWith('/') && redirectTarget !== pathname) {
          return Response.redirect(new URL(redirectTarget, url.origin).toString(), 301);
        }
        const live = await getPublishedPage(env, pathname);
        const expTarget = getExpiredRedirect(live);
        if (expTarget && expTarget !== pathname) {
          return Response.redirect(new URL(expTarget, url.origin).toString(), 301);
        }
        const sitewide = await getSitewide(env);
        if (live || (sitewide && res.status === 200 && (res.headers.get('Content-Type') || '').includes('text/html'))) {
          const isCandidateHubPath = pathname.startsWith('/candidate-hub') || pathname.startsWith('/student-dashboard');
          const csp = isCandidateHubPath
            ? "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; frame-src 'self' blob:; connect-src 'self'; font-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'none'"
            : "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'none'";
          if (res.status === 404 && live) {
            return new Response(request.method === 'HEAD' ? null : renderDynamicPage(live, sitewide), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()', 'Cache-Control': 'no-cache' } });
          }
          if (res.status === 200 && (res.headers.get('Content-Type') || '').includes('text/html')) {
            res = applyPageOverrides(res, live, sitewide);
            res = new Response(res.body, { status: 200, headers: new Headers(res.headers) });
            res.headers.set('Cache-Control', 'no-cache');
            res.headers.set('X-Frame-Options', 'SAMEORIGIN');
            if (isCandidateHubPath || !res.headers.get('Content-Security-Policy')) {
              res.headers.set('Content-Security-Policy', csp);
            }
          }
        }
        if (res.status === 404 && !live) {
          const customModRes = await renderCustomModuleStandalonePage(request, env, pathname);
          if (customModRes) return customModRes;
          const notFoundAsset = await env.ASSETS.fetch(new Request(new URL('/404.html', url.origin).toString(), { method: request.method }));
          if (notFoundAsset && notFoundAsset.status === 200) {
            const nfHeaders = new Headers(notFoundAsset.headers);
            nfHeaders.set('Content-Type', 'text/html; charset=utf-8');
            nfHeaders.set('Cache-Control', 'no-store');
            nfHeaders.set('X-Robots-Tag', 'noindex, follow');
            nfHeaders.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'none'");
            nfHeaders.set('X-Content-Type-Options', 'nosniff');
            nfHeaders.set('X-Frame-Options', 'SAMEORIGIN');
            nfHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');
            nfHeaders.set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
            return new Response(request.method === 'HEAD' ? null : notFoundAsset.body, { status: 404, headers: nfHeaders });
          }
        }
      }
      const isHtmlResponse = (res.headers.get('Content-Type') || '').includes('text/html');
      const isAuthOrDashboardPath = /^\/(?:login(?:\.html)?|signup(?:\.html)?|reset-password(?:\.html)?|student-dashboard|candidate-hub|candidate|dashboard|portal|saved|admin)(?:\/|$)/i.test(pathname);
      if (res.status === 200 && (request.method === 'GET' || request.method === 'HEAD') && isHtmlResponse) {
        res = await hydrateExplorerIndexHtml(res, pathname, env, url);
        res = await applySiteSnippetsToResponse(res, env, pathname);
      }
      const isPrimaryPortal = pathname === '/' || pathname === '/index.html' || /^\/(jobs-careers|jobs|careers|guides|updates|tools|schemes|schemes-benefits|study-library|community|current-affairs|mock-tests|resources|student-dashboard|candidate-hub|about)(\/|$)/.test(pathname);
      if (isHtmlResponse || isPrimaryPortal) {
        const headers = new Headers(res.headers);
        const isCandidateHubCsp = pathname.startsWith('/candidate-hub') || pathname.startsWith('/student-dashboard');
        headers.set(
          'Content-Security-Policy',
          isCandidateHubCsp
            ? "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; frame-src 'self' blob:; connect-src 'self'; font-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'none'"
            : "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; form-action 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'none'"
        );
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('X-Frame-Options', 'SAMEORIGIN');
        headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        headers.set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
        if (isAuthOrDashboardPath) {
          headers.set('Cache-Control', 'no-store, no-cache, private, must-revalidate');
          headers.set('Pragma', 'no-cache');
          headers.set('Expires', '0');
          headers.set('Vary', 'Cookie');
        }
        const securedRes = new Response(res.body, { status: res.status, statusText: res.statusText, headers });
        if (isPrimaryPortal && (request.method === 'GET' || request.method === 'HEAD') && res.status === 200) {
          const meta = await resolveDeepLinkMeta(url, env);
          if (meta) {
            return rewriteHtmlWithMeta(securedRes, meta);
          }
        }
        return securedRes;
      }
      return res;
    }

    return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex, follow', 'Cache-Control': 'no-store' } });
  },

  async scheduled(event, env, ctx) {
    const task = (async () => {
      if (event && event.cron === '0 2 * * *') {
        try {
          return await runDailyCloudLinkCron(env);
        } catch (e) {
          console.error('Daily cloud link cron error:', e);
          return { ok: false, error: String(e?.message || e) };
        }
      }
      await publishDueScheduledPages(env);
      const maint = await runLifecycleMaintenance(env, { actorId: 'system:cron' });
      try {
        await runScheduledBackupPolicy(env, { force: false, actorEmail: 'system:cron' });
      } catch (e) {
        console.error('Scheduled backup policy error:', e);
      }
      try {
        await runGovWatcherScan(env, { actor: 'system:cron' });
      } catch (e) {
        console.error('Scheduled .gov.in watcher scan error:', e);
      }
      return maint;
    })();
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(task);
    }
    return await task;
  }
};

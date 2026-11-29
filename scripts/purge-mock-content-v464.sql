-- ============================================================================
-- CS Odisha (csodisha.com) — v464 Surgical Bucket B Mock/Demo/Orphan D1 Purge
-- Based strictly on docs/content-audit-manifest.md (pre-backup: backups/cso-database-pre-v464.sql)
-- Preserves 100% of Bucket A (47 owner rows) and Bucket C (359 utility/scaffolding rows)
-- ============================================================================

-- 1. Remap 12 Bucket C scheme_articles from unpublished 0139 taxonomy IDs to active 0019 taxonomy IDs
UPDATE scheme_articles SET category_l1_id = 'stax_l1_women_child_social', category_l2_id = 'stax_l2_women_empowerment_shgs', category_l3_id = '' WHERE id = 'sch-odisha-subhadra-yojana';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_agriculture_farmers', category_l2_id = 'stax_l2_income_support_crop_insurance', category_l3_id = '' WHERE id = 'sch-odisha-cm-kisan';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_health_msme_livelihoods', category_l2_id = 'stax_l2_cashless_health_insurance', category_l3_id = '' WHERE id = 'sch-odisha-gjay-ayushman';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_odisha_welfare', category_l2_id = 'stax_l2_financial_assistance_pensions', category_l3_id = '' WHERE id = 'sch-odisha-mbpy-pension';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_education_scholarships', category_l2_id = 'stax_l2_pre_matric_post_matric', category_l3_id = '' WHERE id = 'sch_portal_odisha_post_matric';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_education_scholarships', category_l2_id = 'stax_l2_pre_matric_post_matric', category_l3_id = '' WHERE id = 'sch_portal_odisha_pre_matric';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_education_scholarships', category_l2_id = 'stax_l2_higher_education_merit_aid', category_l3_id = '' WHERE id = 'sch_portal_odisha_e_medhabruti';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_education_scholarships', category_l2_id = 'stax_l2_higher_education_merit_aid', category_l3_id = '' WHERE id = 'sch_portal_gopabandhu_sikhya_sahayata';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_health_msme_livelihoods', category_l2_id = 'stax_l2_labour_construction_workers', category_l3_id = '' WHERE id = 'sch_portal_nirman_shramik_education';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_education_scholarships', category_l2_id = 'stax_l2_higher_education_merit_aid', category_l3_id = '' WHERE id = 'sch_portal_kalia_chhatra_brutti';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_education_scholarships', category_l2_id = 'stax_l2_skill_training_laptops', category_l3_id = '' WHERE id = 'sch_portal_sudakshya_girls_stipend';
UPDATE scheme_articles SET category_l1_id = 'stax_l1_central_welfare', category_l2_id = 'stax_l2_direct_benefit_transfer_dbt', category_l3_id = '' WHERE id = 'sch_portal_nsp_central_sector_nmms';

-- 2. Purge 5 migration-seeded demo community_posts
DELETE FROM community_posts WHERE id IN ('cpost_welcome_spotlight', 'cpost_odisha_exam_poll', 'cpost_daily_quiz_odisha_gk', 'cpost_scheme_dbt_help_guide', 'cpost_opsc_mentorship_strategy');

-- 3. Purge 31 broken scraper nav/image drafts in crawl_gov_drafts
DELETE FROM crawl_gov_drafts WHERE id IN (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31);

-- 4. Purge 7 zero-byte system media_files, 1 orphan cso_latest_updates_meta, and 12 stale/duplicate homepage_blocks
DELETE FROM media_files WHERE id IN ('mfile-av-paika-lecture', 'mfile-edu-edu-np-ossc-cgl-arithmetic-notes', 'mfile-edu-edu-br-chse-plus2-history-ref', 'mfile-odisha-gk-compendium', 'mfile-portal-hero-banner', 'mfile-edu-edu-dl-bse-odia-textbook-10', 'mfile-edu-edu-sm-opsc-oas-prelims-pack');
DELETE FROM cso_latest_updates_meta WHERE entity_id = 'guide_mwx9ngcj_e3e9q';
DELETE FROM homepage_blocks WHERE id IN ('hb_opportunity_compass_01', 'hb_opportunity_compass_03', 'hb_opportunity_compass_04', 'hb_trending_topics_01', 'hb_trending_topics_02', 'hb_trending_topics_03', 'hb_trending_topics_05', 'hb_trending_topics_06', 'hb_action_hub_03', 'hp_sync_jobs_command', 'hp_sync_careers_18_roadmaps', 'hp_sync_odisha_atlas_30');

-- 5. Purge 98 orphaned legacy taxonomy nodes (30 scheme + 42 study + 26 community)
DELETE FROM scheme_taxonomy_nodes WHERE id IN ('stax_l3_edu_postmatric', 'stax_l3_edu_merit', 'stax_l3_agri_dbt', 'stax_l3_agri_subsidy', 'stax_l3_women_dbt', 'stax_l3_health_cashless', 'stax_l3_pension_monthly', 'stax_l3_scst_schol', 'stax_l3_labour_tool', 'stax_l3_nsp_schol', 'stax_l3_pmkisan_dbt', 'stax_l3_msme_loan', 'stax_l3_housing_grant', 'stax_l3_csr_grant');
DELETE FROM scheme_taxonomy_nodes WHERE id IN ('stax_l2_odisha_edu', 'stax_l2_odisha_agri', 'stax_l2_odisha_women', 'stax_l2_odisha_health', 'stax_l2_odisha_pension', 'stax_l2_odisha_scst', 'stax_l2_odisha_labour', 'stax_l2_central_edu', 'stax_l2_central_agri', 'stax_l2_central_msme', 'stax_l2_joint_housing', 'stax_l2_csr_merit');
DELETE FROM scheme_taxonomy_nodes WHERE id IN ('stax_l1_odisha', 'stax_l1_central', 'stax_l1_joint', 'stax_l1_csr');
DELETE FROM study_taxonomy_nodes WHERE id IN ('stax_l3_opsc_syl', 'stax_l3_opsc_notes', 'stax_l3_opsc_pyq', 'stax_l3_opsc_mcq', 'stax_l3_opsc_rev', 'stax_l3_opsc_ncert', 'stax_l3_ossc_quant_notes', 'stax_l3_ossc_quant_pyq', 'stax_l3_ossc_comp_notes', 'stax_l3_tet_cdp_notes', 'stax_l3_ogk_notes', 'stax_l3_ogk_rev', 'stax_l3_odia_notes', 'stax_l3_ugc_pyq', 'stax_l3_central_notes', 'stax_l3_school_rev');
DELETE FROM study_taxonomy_nodes WHERE id IN ('stax_l2_opsc_gs1', 'stax_l2_opsc_ca', 'stax_l2_ossc_quant', 'stax_l2_ossc_comp', 'stax_l2_tet_cdp', 'stax_l2_ogk_hist_geo', 'stax_l2_odia_gram', 'stax_l2_ugc_p1', 'stax_l2_central_gs', 'stax_l2_school_scert', 'stl_l2_comp_office', 'stl_l2_web_python_ai', 'stl_l2_english_interview', 'stl_l2_odisha_pyq', 'stl_l2_central_pyq', 'stl_l2_practice_syllabus');
DELETE FROM study_taxonomy_nodes WHERE id IN ('stax_l1_opsc_oas', 'stax_l1_ossc_osssc', 'stax_l1_teaching_tet', 'stax_l1_odisha_gk', 'stax_l1_odia_lang', 'stax_l1_ugc_net', 'stax_l1_central_exams', 'stax_l1_school_board', 'stl_l1_skill_coding', 'stl_l1_pyq_mocks');
DELETE FROM community_taxonomy_nodes WHERE id IN ('ctax_l3_opsc_qa', 'ctax_l3_opsc_notes', 'ctax_l3_opsc_memory', 'ctax_l3_opsc_obj', 'ctax_l3_ossc_quiz', 'ctax_l3_khordha_radar', 'ctax_l3_dbt_playbook', 'ctax_l3_pods_checkin');
DELETE FROM community_taxonomy_nodes WHERE id IN ('ctax_l2_opsc_oas', 'ctax_l2_ossc_osssc', 'ctax_l2_teaching_tet', 'ctax_l2_khordha', 'ctax_l2_cuttack', 'ctax_l2_balasore', 'ctax_l2_ganjam', 'ctax_l2_sambalpur', 'ctax_l2_dbt_help', 'ctax_l2_topper_ama', 'ctax_l2_daily_pods', 'ctax_l2_pro_mentors');
DELETE FROM community_taxonomy_nodes WHERE id IN ('ctax_l1_exam_circles', 'ctax_l1_districts', 'ctax_l1_welfare', 'ctax_l1_toppers', 'ctax_l1_pods', 'ctax_l1_pro_lounge');

-- 6. Purge 47 legacy Nov 16-17 demo batch rows across urc_*, mkt_*, comm_*, fin_*, edu_*
DELETE FROM urc_moderation_queue WHERE id IN ('urc-mod-001', 'urc-mod-002');
DELETE FROM urc_comments WHERE id IN ('urc-cmt-001', 'urc-cmt-002', 'urc-cmt-003');
DELETE FROM urc_student_questions WHERE id IN ('urc-qna-001', 'urc-qna-002');
DELETE FROM urc_topic_suggestions WHERE id IN ('urc-top-001', 'urc-top-002');
DELETE FROM urc_error_reports WHERE id IN ('urc-err-001', 'urc-err-002');
DELETE FROM urc_users WHERE id IN ('urc-u-001', 'urc-u-002', 'urc-u-003', 'urc-u-004', 'urc-u-005', 'urc-u-006', 'cso_usr_mwaz1pti_du460', 'cso_usr_mwazsf6j_ooptu');
DELETE FROM mkt_promo_banners WHERE id IN ('mkt-bnr-01', 'mkt-bnr-02');
DELETE FROM mkt_promo_landing_pages WHERE id IN ('mkt-lp-01', 'mkt-lp-02');
DELETE FROM mkt_social_share_cards WHERE id IN ('mkt-soc-01', 'mkt-soc-02');
DELETE FROM mkt_campaigns WHERE id IN ('mkt-cmp-01', 'mkt-cmp-02');
DELETE FROM mkt_sponsors WHERE id IN ('mkt-spn-01', 'mkt-spn-02');
DELETE FROM comm_admit_card_alerts WHERE id IN ('comm-adm-01', 'comm-adm-02');
DELETE FROM comm_scheme_dbt_alerts WHERE id IN ('comm-sch-01', 'comm-sch-02');
DELETE FROM fin_products WHERE id IN ('fprd-kit', 'fprd-mock-bundle', 'fprd-mentor');
DELETE FROM fin_paid_resources WHERE id IN ('fpr-oas-mock', 'fpr-eco-ebook', 'fpr-gk-preview', 'fpr-mains-member');
DELETE FROM fin_donation_campaigns WHERE id IN ('fdon-camp-001');
DELETE FROM fin_subscription_plans WHERE id IN ('fsub-monthly', 'fsub-annual');
DELETE FROM edu_question_bank WHERE id IN ('qb-paika-1817-01');
DELETE FROM edu_resource_links WHERE id IN ('link-seed-1');
DELETE FROM edu_student_dashboard_widgets WHERE id IN ('sdw-todays-odisha-digest', 'sdw-opsc-oas-countdown');

-- Total targeted Bucket B deletions: 201 rows + 12 scheme_articles taxonomy remaps

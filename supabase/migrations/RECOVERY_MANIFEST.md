# Supabase Migration Recovery Manifest

Project: `wnmyermxwujdgfqmlngx`  
Snapshot date: 2026-12-04  
Source: read-only retrieval of the original statement arrays from `supabase_migrations.schema_migrations`.

## Recovery result

- The live project now reports 29 applied migration versions: 24 recovered historical migrations plus 5 approved forward migrations applied on 2026-12-04 (2 candidate-platform hardening, 2 employer billing/entitlement, and 1 RLS policy consolidation migration).
- All 24 original historical SQL migration files are present in `supabase/migrations/`; the 5 new forward migration files are also present and recorded separately below.
- Every repository file was compared byte-for-byte with its corresponding database-stored statement array: **24/24 exact matches**.
- The recovered SQL was scanned for common Stripe live-secret, Supabase secret-key, and PEM private-key patterns; no matches were found.
- This confirms historical source recovery only. It does **not** prove that the migration sequence replays successfully on a clean database.

| Version | Migration name | Recovery status |
|---|---|---|
| 20261202182236 | grant_search_function_read_access | Recovered and exact-match verified |
| 20261202210508 | add_service_role_test_account_check | Recovered and exact-match verified |
| 20261203131019 | expand_official_job_source_registry | Recovered and exact-match verified |
| 20261203141628 | create_job_listing_reports | Recovered and exact-match verified |
| 20261203144210 | create_admin_audit_logs | Recovered and exact-match verified |
| 20261203144302 | grant_admin_audit_service_insert | Recovered and exact-match verified |
| 20261203144755 | add_job_moderation_workflow | Recovered and exact-match verified |
| 20261203145015 | allow_service_role_read_moderation_audit | Recovered and exact-match verified |
| 20261203145046 | grant_service_role_report_read | Recovered and exact-match verified |
| 20261203173942 | add_guest_search_rate_limits | Recovered and exact-match verified |
| 20261203175013 | add_missing_job_audit_fk_indexes | Recovered and exact-match verified |
| 20261203185625 | create_employer_portal_foundation | Recovered and exact-match verified |
| 20261203185952 | fix_employer_tenant_rls_policy_joins | Recovered and exact-match verified |
| 20261203190134 | employer_review_audit_and_queue_indexes | Recovered and exact-match verified |
| 20261203190147 | add_atomic_employer_admin_review_rpc | Recovered and exact-match verified |
| 20261203191333 | require_employer_terms_acceptance_on_registration | Recovered and exact-match verified |
| 20261203191420 | store_bilingual_employer_declaration_snapshot | Recovered and exact-match verified |
| 20261203191555 | grant_employer_terms_read_to_service_role | Recovered and exact-match verified |
| 20261203191641 | require_current_employer_terms_for_job_actions | Recovered and exact-match verified |
| 20261203191718 | preserve_original_employer_acceptance_timestamp | Recovered and exact-match verified |
| 20261203191757 | grant_employer_portal_data_api_access | Recovered and exact-match verified |
| 20261203191959 | add_employer_complaint_and_investigation_workflow | Recovered and exact-match verified |
| 20261203192117 | allow_admin_verified_complaint_company_linking | Recovered and exact-match verified |
| 20261203192153 | harden_complaint_reinstatement_and_job_linking | Recovered and exact-match verified |
| 20261204070518 | 20261204_harden_search_entitlements_quota_and_privileges | Newly applied to live production; catalog-verified |
| 20261204070522 | 20261204_add_missing_employer_and_candidate_fk_indexes | Newly applied to live production; all 13 indexes verified |
| 20261204095044 | 20261204_employer_subscription_foundation | Newly applied to live production; employer subscription, billing-event, trial-claim tables and server-only RPCs verified |
| 20261204095049 | 20261204_employer_trial_claim_release_state | Newly applied to live production; released-state handling and safe trial-claim reclamation verified |
| 20261204102945 | merge_candidate_contact_request_select_policies | Newly applied to live production; candidate and active employer visibility preserved in one SELECT policy |

## Remaining acceptance checks

- [x] Recover the original SQL for every applied migration.
- [x] Compare all 24 repository files with the original database-stored statements.
- [x] Scan recovered SQL for common secret-key/private-key patterns.
- [x] Consolidate duplicate permissive SELECT policies for candidate contact requests without changing their visibility predicates.
- [ ] Compare all historical and forward migration effects with the current live schema and function dependencies.
- [ ] Verify historical migration ordering and dependencies.
- [ ] Rehearse the complete sequence on a clean disposable Supabase project.
- [ ] Compare resulting schema, indexes, constraints, grants, RLS policies, and RPC definitions.
- [ ] Only then declare the repository reproducible from migrations.

## Rehearsal safety

- The existing Supabase development/preview branch reports `MIGRATIONS_FAILED`; it is not a successful clean-replay environment.
- No paid temporary Supabase branch was created. A paid branch was explicitly declined.
- Do not reset or modify the production database to test migrations.
- Employer subscription foundation and trial-claim state migrations are now applied to production. Employer Edge Functions and frontend have been deployed; Stripe employer price IDs and signed webhook delivery for checkout.session.expired still require configuration and end-to-end test-mode validation.
- The 24-file historical recovery was repository-only. Five new forward migrations were applied to live production and their canonical source files are committed in this directory.

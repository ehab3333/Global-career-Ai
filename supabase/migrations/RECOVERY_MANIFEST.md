# Supabase Migration Recovery Manifest

Project: `wnmyermxwujdgfqmlngx`  
Snapshot date: 2026-12-04  
Source: read-only Supabase migration history listing.

The live project reports 24 applied migrations. The migration SQL was recovered directly from `supabase_migrations.schema_migrations.statements`, the database's stored original migration statement arrays. The 23 previously missing files have been restored, and the existing guest-search migration was replaced with the exact stored SQL body. The recovered SQL must still be reviewed and replay-tested before declaring the repository reproducible.

| Version | Migration name | SQL in repository |
|---|---|---|
| 20261202182236 | grant_search_function_read_access | Recovered from live migration statement |
| 20261202210508 | add_service_role_test_account_check | Missing |
| 20261203131019 | expand_official_job_source_registry | Missing |
| 20261203141628 | create_job_listing_reports | Missing |
| 20261203144210 | create_admin_audit_logs | Missing |
| 20261203144302 | grant_admin_audit_service_insert | Missing |
| 20261203144755 | add_job_moderation_workflow | Missing |
| 20261203145015 | allow_service_role_read_moderation_audit | Missing |
| 20261203145046 | grant_service_role_report_read | Missing |
| 20261203173942 | add_guest_search_rate_limits | Present |
| 20261203175013 | add_missing_job_audit_fk_indexes | Missing |
| 20261203185625 | create_employer_portal_foundation | Missing |
| 20261203185952 | fix_employer_tenant_rls_policy_joins | Missing |
| 20261203190134 | employer_review_audit_and_queue_indexes | Missing |
| 20261203190147 | add_atomic_employer_admin_review_rpc | Missing |
| 20261203191333 | require_employer_terms_acceptance_on_registration | Missing |
| 20261203191420 | store_bilingual_employer_declaration_snapshot | Missing |
| 20261203191555 | grant_employer_terms_read_to_service_role | Missing |
| 20261203191641 | require_current_employer_terms_for_job_actions | Missing |
| 20261203191718 | preserve_original_employer_acceptance_timestamp | Missing |
| 20261203191757 | grant_employer_portal_data_api_access | Missing |
| 20261203191959 | add_employer_complaint_and_investigation_workflow | Missing |
| 20261203192117 | allow_admin_verified_complaint_company_linking | Missing |
| 20261203192153 | harden_complaint_reinstatement_and_job_linking | Missing |

## Recovery acceptance checklist

- [x] Obtain the original SQL for every migration from the database's stored statement arrays.
- [x] Verify all 24 repository migration files are byte-for-byte identical to the stored statement bodies.
- [ ] Compare each migration with the current live schema and function dependencies.
- [ ] Verify migration order and dependencies.
- [ ] Rehearse the complete migration sequence on a clean disposable Supabase project.
- [ ] Confirm resulting schema, indexes, constraints, grants, RLS policies, and RPC definitions.
- [ ] Only then declare the repository reproducible from migrations.

This manifest is documentation only; it does not modify the database.

## Additional recovery checks — 2026-12-04

- Checked the recursive repository trees for `main`, `mobile-foundation`, and `project-completion`. All three contain only the single `20261203173942_add_guest_search_rate_limits.sql` migration body; no alternate branch copy of the other 23 bodies was found.
- The Supabase development branch inventory reports a branch named `main` with status `MIGRATIONS_FAILED`. It is not a clean rehearsal environment and must not be treated as a successful schema replay.
- The live migration listing exposes version/name metadata, not original SQL bodies. Do not infer SQL from migration names or from the current live schema and label it historical.
- Next recovery source should be an authorized schema-only backup or archived migration artifact. If no exact source is available, create a new reviewed baseline from the live schema, clearly mark it as a new baseline, and rehearse it on a disposable project before replacing migration history.


## Exact recovery verification — 2026-12-04

- Retrieved the complete 24-row migration history including the `statements` arrays from `supabase_migrations.schema_migrations`.
- Restored all 23 missing migration files and replaced the existing guest-search migration with the stored SQL.
- Compared all 24 GitHub migration files against their database-stored statement arrays in five batches. **24/24 exact matches.**
- Scanned stored migration SQL for common live Stripe secret, Supabase secret-key, and PEM private-key patterns; no matches were found.
- This confirms source recovery. It does not yet prove clean replay, migration dependency correctness, or production readiness. The development branch currently marked `MIGRATIONS_FAILED` remains unsuitable as a replay test environment.


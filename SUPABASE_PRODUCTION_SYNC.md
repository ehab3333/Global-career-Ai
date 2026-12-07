# Supabase Production Sync Inventory

Snapshot: 2026-12-07
Project ref: wnmyermxwujdgfqmlngx
API: https://wnmyermxwujdgfqmlngx.supabase.co

## Active production Edge Functions

The matching `index.ts` files in `supabase/functions` are the tracked source for deployed production Edge Functions. All 13 active production functions were compared byte-for-byte with GitHub `main` on 2026-12-06; on 2026-12-07 `employer-job-submit` was redeployed as version 5 and its deployed source again matched GitHub exactly. `smooth-endpoint` remains active at version 154.

| Function | Production version |
|---|---:|
| create-billing-portal | 14 |
| smooth-endpoint | 154 |
| ai-career-tools | 55 |
| ai-job-match | 13 |
| job-report-review | 16 |
| create-checkout-session | 14 |
| create-employer-billing-portal | 4 |
| employer-job-submit | 5 |
| create-employer-checkout-session | 4 |
| hyper-handler | 13 |
| admin-management | 4 |
| stripe-webhook | 16 |
| employer-admin-review | 7 |

## Applied production migration history

Production reports 33 applied migrations:

| Version | Name |
|---|---|
| 20261202182236 | grant_search_function_read_access |
| 20261202210508 | add_service_role_test_account_check |
| 20261203131019 | expand_official_job_source_registry |
| 20261203141628 | create_job_listing_reports |
| 20261203144210 | create_admin_audit_logs |
| 20261203144302 | grant_admin_audit_service_insert |
| 20261203144755 | add_job_moderation_workflow |
| 20261203145015 | allow_service_role_read_moderation_audit |
| 20261203145046 | grant_service_role_report_read |
| 20261203173942 | add_guest_search_rate_limits |
| 20261203175013 | add_missing_job_audit_fk_indexes |
| 20261203185625 | create_employer_portal_foundation |
| 20261203185952 | fix_employer_tenant_rls_policy_joins |
| 20261203190134 | employer_review_audit_and_queue_indexes |
| 20261203190147 | add_atomic_employer_admin_review_rpc |
| 20261203191333 | require_employer_terms_acceptance_on_registration |
| 20261203191420 | store_bilingual_employer_declaration_snapshot |
| 20261203191555 | grant_employer_terms_read_to_service_role |
| 20261203191641 | require_current_employer_terms_for_job_actions |
| 20261203191718 | preserve_original_employer_acceptance_timestamp |
| 20261203191757 | grant_employer_portal_data_api_access |
| 20261203191959 | add_employer_complaint_and_investigation_workflow |
| 20261203192117 | allow_admin_verified_complaint_company_linking |
| 20261203192153 | harden_complaint_reinstatement_and_job_linking |
| 20261204070518 | 20261204_harden_search_entitlements_quota_and_privileges |
| 20261204070522 | 20261204_add_missing_employer_and_candidate_fk_indexes |
| 20261204095044 | 20261204_employer_subscription_foundation |
| 20261204095049 | 20261204_employer_trial_claim_release_state |
| 20261204102945 | merge_candidate_contact_request_select_policies |
| 20261206074234 | secure_candidate_contact_request_insert_policy |
| 20261206074550 | restrict_admin_review_functions_to_service_role |
| 20261206074853 | create_unified_job_search |
| 20261207081022 | 20261207090000_realign_candidate_employer_access |

## Migration history gap

The GitHub migration directory currently contains two SQL migration files, while production reports 33 applied migrations. Thirty-one historical migration files remain missing. The current migration source is committed, but this inventory is not a replayable baseline. Do not run production `db push` until the missing migration SQL files are recovered or a reviewed baseline is created.

## Security review items

Supabase checks reported warnings for:
- Public execution of `public.search_jobs_unified(...)` as a SECURITY DEFINER function.
- Leaked-password protection disabled in Auth.
- Multiple permissive RLS policies on employer job/application tables were present in the initial audit; the employer application/job SELECT and UPDATE policy duplication was consolidated on 2026-12-07.

These findings require individual authorization and policy review; they are not silently changed by this sync.


## Search integration repair — 2026-12-06

- Aligned the public search Edge Function response with the website contract by returning `success: true` and `access: "public_search"` alongside `jobs`, `total`, and source diagnostics.
- Applied the website's `date_range_days` filter to public source results as well as verified employer listings; undated source records are retained rather than silently discarded.
- Updated the website status message to distinguish free job browsing from the separate save/tracking allowance.
- Deployed `smooth-endpoint` as production version 144. GitHub and deployed Edge Function source were checked for exact equality after deployment.

- Returned the underlying UUID for indexed database jobs instead of a prefixed string, so Save, Track, Cover Letter, and Interview Prep can validate their job identifiers. Save/Track/AI controls are disabled for unindexed live-feed records rather than submitting invalid IDs.


## Search root-cause repair — 2026-12-06 (production version 149)

A full comparison of the live `public.jobs` columns against the Edge Function query found that the stored-job reader selected columns that do not exist in production: `salary`, `tags`, and `source_class`. Supabase rejected that query; the reader swallowed the database error and returned an empty array, so a successful HTTP response could still contain zero jobs.

The stored-job reader now uses the production `public.search_jobs_unified` RPC instead of a hand-maintained table projection. It requests 50-row pages (offsets 0, 50, and 100), maps the RPC's actual fields (`salary_min`, `salary_max`, `currency`, `salary_currency`, `skills`, `experience_level`, and `apply_url`), and preserves UUID job IDs. Country and remote filters are passed through to the RPC. The public endpoint now honors the website's `page_size` field (maximum 150).

Production SQL validation on 2026-12-06:
- `search_jobs_unified('Spa Therapist', ...)`: 50 rows at offset 0 and 16 at offset 50 (66 total available through these pages).
- `search_jobs_unified('Product Manager', ..., 'Germany', ...)`: 50 rows in the first page.
- `search_jobs_unified('Hotel Manager', ..., 'Egypt', ...)`: 1 row in the first page.

The deployed `smooth-endpoint` is ACTIVE at version 149. Its retrieved `index.ts` source was compared byte-for-byte with the GitHub `main` file and matched exactly. These SQL/RPC tests validate the database search path; a browser-side end-to-end test of the deployed website is still required.

## Stored-job runtime regression — 2026-12-06 (production version 150)

The first live browser test after version 149 exposed a second, independent defect. Supabase function logs recorded `Source stored failed: id is not defined`. The RPC calls themselves returned HTTP 200; the failure happened afterward in the TypeScript row-mapping stage: `id` was declared inside the preceding filter callback and then referenced from a separate map callback.

Fixed by deriving `const id = String(row.job_id ?? "")` inside the map callback, where it is consumed. Committed to GitHub `main` and deployed as `smooth-endpoint` version 150 (ACTIVE).

Post-deployment database validation:
- `search_jobs_unified('Spa Therapist', ..., limit 50, offset 0)` returned 50 rows.
- All 50 rows had a UUID, non-empty title, and valid HTTP(S) application URL.

The database RPC test validates the underlying rows and version 150 is active. A new live website search is still required to verify the complete Edge Function → frontend rendering path. Do not mark browser search as fully verified until that test passes.


## Unified search revision — production version 152

- Replaced the brittle generic token fallback in `keywordRelevance` with normalized token matching, conservative prefix matching, plural normalization, a 60% token-coverage threshold, and title/tag weighting. Existing explicit role-alias groups remain for known title equivalents; unmatched professions use the generic matcher rather than a finite role catalogue.
- Added search pipeline counts: fetched, deduplicated, after remote, after country, after experience, after date, after relevance, and returned. These distinguish source availability from results removed by filters.
- Updated the website's published employer-vacancy matcher to use the same generic token-coverage approach rather than a small seven-role alias list; employer vacancies now honor the selected experience filter as well as date, country and remote mode.
- SQL/RPC regression checks returned matches for Spa Therapist, Product Manager, Software Engineer, Registered Nurse, Accountant, Data Analyst, Hotel Manager and Teacher. No rows were available for Electrician and Housekeeping Supervisor in the tested first 25-row database pages; this is a data-availability observation, not a matcher failure.
- The deployed Edge Function is ACTIVE at version 151 and was compared byte-for-byte with the GitHub `main` source after deployment.
- Vercel production deployment is READY at commit `3366a56ad150cc52eae04a984bddc0b8a1fd080d`. The 30-minute Vercel runtime-log query returned no warning/error records. A live browser-side search against the new deployment is still required to validate source feeds and rendered employer vacancies end-to-end.

## Repository cleanup

- Removed the unreferenced root `test` legacy standalone page.
- Removed unreferenced `docs/career-core.js`; the active `index.html` uses its current direct Supabase client calls and did not load this helper. Its duplicate API wrapper could drift from the live implementation.
- Removed the duplicate Supabase JS CDN include from `index.html`; the active page now loads the same SDK only once from jsDelivr.
- Removed two frontend helper functions, `escapeHTML` and `profileHasData`, after confirming each had only its declaration and no call sites. A static scan now finds 122 function declarations, no duplicate function names, no declaration-only functions, no duplicate HTML IDs, and one Supabase SDK include.
- Retained the disabled `hyper-handler` as an explicit HTTP 410 tombstone to avoid converting any legacy caller into a misleading missing-endpoint error. Retained `ai-job-match` because it is a distinct, subscription-gated semantic/embedding search path backed by `search_jobs_ai`, not a duplicate of `ai-career-tools`.
- No production database schema, RLS policy, function grants, quota counters, subscriptions, or migration history were changed.


## Runtime verification — 2026-12-06

- Invoked production `smooth-endpoint` through the production HTTP path (not only the SQL RPC) for three cases. All returned HTTP 200 and `success: true`:
  - Global Spa Therapist: 50 returned; 54 remained after relevance before the 50-result cap; 396 fetched, 376 deduplicated, 375 after date, 54 after relevance.
  - Product Manager in Germany: 50 returned; 94 remained after relevance before the 50-result cap; 171 remained after country and date filters.
  - Remote Software Engineer: 50 returned; 105 remained after relevance before the 50-result cap; 150 remained after remote and country stages.
- All connected sources in these calls reported successful fetches. Source counts and stage counts are now available to diagnose future empty-result searches.
- The scheduled link-check job was returning HTTP 401 because the Vault cron token did not match the active database token hash. Rotated the token securely in-place (generated inside PostgreSQL; never exposed), updated both Vault and the stored hash atomically, and verified `verify_job_link_cron_token` returns true. A manual scheduled `check_links` request then returned HTTP 200; it checked zero rows in that one-item test batch.
- No job records, user quotas, subscriptions, RLS policies, billing state, or migration history were changed by these tests/fixes.

## Global search recall repair — production version 154

- Added Arabic country aliases for Egypt and common MENA/global country labels so Arabic-language country selections are normalized to the English country values stored in the jobs table before RPC filtering.
- Fixed a search-pipeline gap: the Edge Function's relevance matcher already knew role synonyms, but the database RPC was queried only with the literal search phrase. Because SQL full-text filtering happens first, synonym matches were discarded before the relevance matcher could see them.
- The stored-job reader now searches the exact phrase across its existing three pages and additionally queries up to three known role aliases on their first page, then deduplicates and applies the existing relevance scoring.
- Deployed smooth-endpoint version 154. Re-fetched deployed source and confirmed byte-for-byte equality with GitHub main.
- Database checks: Hotel Manager returned 6 rows; Hospitality Manager returned 4; Hotel Operations Manager returned 4. These are separate query counts and may overlap; the deployed reader merges and deduplicates them.
- Current database snapshot: 2,593 active searchable job records, of which only 2 have country='Egypt'. This confirms a major Egypt source-coverage gap, not just a search UI issue.
- Cron audit: production currently has only the daily stale-job expiry and 10-minute application-link checker. There is no scheduled source-ingestion job. job_sources contains 5 active and 6 connected source records, but registry status alone does not fetch or refresh jobs.
- No job rows, user quotas, subscriptions, or billing records were changed by this patch. Full production HTTP/browser search remains to be exercised through the website; SQL and deployment-source checks are complete.


## Monetization access realignment — 2026-12-07

- Applied and tracked Supabase migration version `20261207081022`, source: `supabase/migrations/20261207081022_realign_candidate_employer_access.sql`.
- Employer registration, verified job submission, vacancy management, application receipt/review and anonymized candidate previews no longer require an employer subscription. Company verification, current company declaration, role membership, moderation and tenant checks remain required.
- Employer candidate previews are capped to a short summary and five skills. Sending a contact request is free and requires candidate opt-in.
- Candidate inbox returns the verified company name and vacancy title. Declining is free; accepting requires an active candidate subscription. Acceptance creates a consent record; candidates can revoke it.
- Full application CV snapshots are no longer readable directly through the authenticated table API. Only safe application columns are granted; preview and full-profile RPCs enforce verified employer membership, and full CV retrieval additionally requires active employer entitlement.
- Candidate-request CV/contact disclosure requires accepted candidate consent plus active employer entitlement, and only returns fields the candidate approved.
- Verified SQL checks: free employer job submission, candidate preview and contact requests no longer call the employer-entitlement helper; authenticated role has no table-wide SELECT or `profile_snapshot` column SELECT on `employer_job_applications`, while safe status-column SELECT remains available.
- `employer-job-submit` was redeployed as version 5 and its deployed source was compared exactly with GitHub.
- Vercel production is READY at commit `81808418fc8092e75537457a7812bc0b7933ea1e`; latest frontend changes include on-demand CV preview loading and the new candidate/employer access flow.
- Paymob account confirmation and credentials are still pending. No Paymob secret, webhook key or integration ID has been guessed or stored. Existing Stripe functions/webhook are retained until Paymob is configured and tested.
- AdSense remains non-obstructive-only and is not enabled by this change. No database records, job data, quotas or existing subscription records were deleted.

### Remaining verification and handoff

- A real authenticated candidate/employer end-to-end browser test is still required. The public site could not be fetched by the available external page reader; Vercel deployment status is READY but this is not a substitute for interactive browser verification.
- Candidate checkout UI and Paymob checkout/webhook are intentionally pending Paymob account confirmation. The entitlement checks are provider-neutral at the database boundary; the payment webhook must reconcile verified Paymob events into the candidate and employer entitlement records.
- Supabase linter still reports SECURITY DEFINER advisories, the intentional authenticated RPCs added here, multiple permissive RLS policies on employer applications/jobs, and leaked-password protection disabled. Review these as a separate security-hardening pass; do not blindly revoke authenticated access from protected RPCs.
- Migration history now has 33 applied migrations while the repository contains two migration SQL files. The existing migration-history gap remains; do not run `db push`, reset production, or fabricate old migrations.

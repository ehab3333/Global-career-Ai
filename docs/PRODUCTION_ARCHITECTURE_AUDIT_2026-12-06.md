# Production Architecture Audit — 2026-12-06

## Scope and evidence
Reviewed the current GitHub `main` files, live Supabase production schema/migration inventory/advisors, current production Edge Function version, and Vercel production deployment. This is an evidence-based audit, not a claim that every user flow has passed end-to-end browser testing.

## Current deployment alignment
- Repository: `ehab3333/Global-career-Ai`, branch `main`.
- Supabase project: `wnmyermxwujdgfqmlngx`.
- `smooth-endpoint` is ACTIVE at version 152.
- The version-152 Edge Function source matches the GitHub `main` file byte-for-byte at the time of this audit.
- The Vercel production deployment is READY and points to commit `bc9c833d7e0eaaad97f098f2885512d5227265db`.

## Search pipeline findings
- The browser sends one request to `smooth-endpoint`, requests up to 200 public results, then separately loads up to 250 published employer jobs.
- The Edge Function concurrently loads stored jobs, Remotive, Arbeitnow and Jobicy, and conditionally USAJobs.
- Source diagnostics currently count normalized source records before the final relevance, location, experience and date filters. Therefore a large source count does not guarantee that the final result set contains matching jobs.
- The stored-job failure observed after version 149 was caused by an out-of-scope `id` variable in the row mapping callback. Version 150 defines the UUID inside the mapping callback.
- SQL/RPC verification returned 50 Spa Therapist jobs on page one; all 50 had a UUID, non-empty title and valid HTTP(S) application URL. Recent returned rows include Marriott Spa Therapist roles posted/ingested on 2026-12-04.
- A full live browser test after version 150 remains outstanding. Do not mark search as fully verified until the user confirms the actual page renders the jobs.

## Database and migration drift
- Production reports 32 applied migrations.
- GitHub `supabase/migrations` contains only `20261203173942_add_guest_search_rate_limits.sql`.
- This is a critical reproducibility gap. Do not run `supabase db push`, reset production, or create a speculative baseline. Recover the original migration SQL from backups/CI/developer history or construct and review a schema baseline from a complete production schema export before changing migration history.
- The public schema currently reports 27 tables. Private schemas contain service-managed usage, billing, and other internal records.

## Security advisor findings
- One warning: anonymous users can execute `public.search_jobs_unified(...)` as SECURITY DEFINER. This function is the public job-browsing path and returns public, moderated job listings. Preserve anonymous execution only after reviewing its full return columns and enforcing the existing active/moderation/apply-link filters and bounded pagination. Do not revoke it without a replacement public search path.
- Nine authenticated SECURITY DEFINER functions were flagged. These include quota reservation/finalization, save/track quota, employer registration/terms, employer candidate search and unified search. Review each function's caller identity checks, search_path, grants, and data exposure individually; do not blanket-revoke.
- Twenty RLS-enabled private tables have no policies. These are consistent with service-role-only storage; verify service-role-only access and ensure no accidental API exposure before changing.
- Leaked-password protection is disabled in Supabase Auth. Enable it through the Auth security settings after confirming expected user sign-in impact.
- Three multiple-permissive-policy warnings are on employer application SELECT/UPDATE and employer job SELECT. Inspection shows separate candidate-own-row and active employer-member access paths; these appear intentional OR paths, not automatically a vulnerability. Keep them unless a tested policy consolidation preserves both candidate and employer access boundaries.

## Performance advisor findings
- 45 indexes are reported unused. Do not drop them based only on this snapshot; some support infrequent foreign-key, moderation, billing, employer, or candidate workflows.
- Three multiple-permissive-policy findings are listed above. Policy consolidation is optional and must preserve the candidate/employer access split.

## Product invariants to preserve
- Global job browsing stays free and is not capped by save/track quotas.
- Save and Track remain quota-controlled and server-enforced.
- AI tools remain subscription-gated and require user consent and confirmed career-profile data.
- Do not reset user quota usage or bypass subscription checks.
- Keep verified employer vacancy, candidate privacy/consent, complaint/moderation, billing and audit workflows intact.
- Do not store uploaded original CV files; retain only user-reviewed structured profile data as currently designed.

## Next validation sequence
1. Confirm the production website search after Edge Function version 150, using a global Spa Therapist query and then a country-specific query.
2. If results are still empty, inspect the new function logs and add per-stage diagnostic counts (source fetched, deduplicated, country/remote, experience, date, relevance) before changing relevance rules.
3. Validate Save and Track using a dedicated disposable test account with no production user's quota reset; verify server-side quota enforcement and UUID linkage.
4. Validate AI subscription/consent gates using a properly provisioned test subscription and test profile; do not bypass gates.
5. Recover the missing migration history and prepare a reviewed schema baseline before any future migration deployment.
6. Review Auth leaked-password protection and each SECURITY DEFINER grant in a controlled security pass.

## Explicitly not changed in this audit
No production data, RLS policies, function grants, subscription rules, quota counters, indexes, or migration history were modified by this audit.


## Unified search and repository cleanup — 2026-12-06
- Version 151 now uses general token coverage and title/tag ranking for job relevance, with normalized prefixes and plural handling; it retains targeted alias groups only as a supplementary aid for common equivalents.
- The frontend employer-job feed now uses the same general matching model and applies experience-level filtering. The backend exposes per-stage result counts to identify exactly where results are filtered out.
- Database regression sample: Spa Therapist 25, Product Manager 25, Software Engineer 25, Registered Nurse 25, Accountant 25, Data Analyst 25, Hotel Manager 6, Teacher 4 in the first 25-row page cap. Electrician and Housekeeping Supervisor returned no records in that sample.
- Removed two confirmed unreferenced files: root `test` and `docs/career-core.js`. Kept `hyper-handler` as a disabled 410 tombstone and retained the separate `ai-job-match` semantic-search service.
- Supabase Edge Function source parity was checked for all 13 active functions; all 13 GitHub sources matched their deployed sources, including `smooth-endpoint` v152.
- Vercel production deployment READY at commit `3366a56ad150cc52eae04a984bddc0b8a1fd080d`. No runtime warnings/errors appeared in the latest 30-minute Vercel log query.
- Remaining validation: execute a live browser search against production and verify the new stage diagnostics, remote/country/experience filters, and employer feed. The available integration did not provide a browser session for this end-to-end action.

## Canonical source map
See [PROJECT_SOURCE_OF_TRUTH.md](PROJECT_SOURCE_OF_TRUTH.md) for the current frontend/backend entry points, active function responsibilities, and files intentionally retained.


## Runtime verification — 2026-12-06

- Invoked production `smooth-endpoint` through the production HTTP path (not only the SQL RPC) for three cases. All returned HTTP 200 and `success: true`:
  - Global Spa Therapist: 50 returned; 54 remained after relevance before the 50-result cap; 396 fetched, 376 deduplicated, 375 after date, 54 after relevance.
  - Product Manager in Germany: 50 returned; 94 remained after relevance before the 50-result cap; 171 remained after country and date filters.
  - Remote Software Engineer: 50 returned; 105 remained after relevance before the 50-result cap; 150 remained after remote and country stages.
- All connected sources in these calls reported successful fetches. Source counts and stage counts are now available to diagnose future empty-result searches.
- The scheduled link-check job was returning HTTP 401 because the Vault cron token did not match the active database token hash. Rotated the token securely in-place (generated inside PostgreSQL; never exposed), updated both Vault and the stored hash atomically, and verified `verify_job_link_cron_token` returns true. A manual scheduled `check_links` request then returned HTTP 200; it checked zero rows in that one-item test batch.
- No job records, user quotas, subscriptions, RLS policies, billing state, or migration history were changed by these tests/fixes.

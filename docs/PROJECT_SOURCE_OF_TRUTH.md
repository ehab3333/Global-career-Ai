# Global Career AI — Project Source of Truth

Snapshot: 2026-12-07
Repository: `ehab3333/Global-career-Ai` (`main`)
Production website: https://global-career-ai.vercel.app/
Supabase project: `wnmyermxwujdgfqmlngx`

## Canonical runtime paths

- **Website UI and client orchestration:** root `index.html`. This is the deployed static frontend and the only canonical browser application entry point.
- **Public jobs endpoint:** `supabase/functions/smooth-endpoint/index.ts` (ACTIVE, production v154). The frontend invokes this function for public job search. It aggregates the stored-job RPC and external feeds, applies relevance/filtering, and returns stage diagnostics.
- **Stored public-job query:** `public.search_jobs_unified(...)`. The Edge Function calls this RPC; do not add another table projection or parallel stored-job reader.
- **AI career tools:** `supabase/functions/ai-career-tools/index.ts`. Subscription, consent, confirmed-profile and usage enforcement stay server-side.
- **Advanced semantic job matching:** `supabase/functions/ai-job-match/index.ts` plus `public.search_jobs_ai` and private job embeddings. This is a separate subscription-gated semantic search path, not a replacement for free public browsing.
- **Employer portal:** employer-specific Edge Functions plus the `employer_jobs`, applications, organization, subscription and review tables. Public published vacancies are merged in the frontend search path; employer administration remains separate and RLS-controlled.
- **Billing:** candidate and employer checkout/portal functions plus `stripe-webhook`. Do not consolidate these without preserving their distinct customer/tenant ownership checks.
- **Moderation and admin:** `job-report-review`, `employer-admin-review`, and `admin-management`; each has a distinct workflow.

## Search contract

1. Public job browsing is free and not capped by save/track quotas.
2. The browser calls `smooth-endpoint`, then merges published employer vacancies, deduplicates and paginates the unified result set.
3. Both backend and employer-feed matching use normalized query tokens, conservative prefix/plural handling, relevance thresholds and title/skill weighting. Backend stage counts expose fetched → deduplicated → remote → country → experience → date → relevance → returned.
4. Remote is a work-mode filter, not a country.
5. Save and Track use their existing server-side quota RPCs and UUID-backed job IDs. Never bypass or reset quota.
6. AI actions remain subscription-gated and require consent and confirmed profile data. CV reading/manual editing/export stay independent of AI gating.

## Active Supabase Edge Functions

| Function | Responsibility |
|---|---|
| `smooth-endpoint` | Free public search aggregation |
| `ai-career-tools` | Cover letter, interview prep, career advisor, CV AI |
| `ai-job-match` | Separate paid semantic job search/recommendations and admin embedding indexing |
| `create-checkout-session` | Candidate subscription checkout |
| `create-billing-portal` | Candidate billing portal |
| `stripe-webhook` | Payment provider events and subscription reconciliation |
| `create-employer-checkout-session` | Employer subscription checkout |
| `create-employer-billing-portal` | Employer billing portal |
| `employer-job-submit` | Submit employer draft for review |
| `employer-admin-review` | Employer and vacancy review workflow |
| `job-report-review` | Job reports, complaints and link review |
| `admin-management` | Admin-only management operations |
| `hyper-handler` | Disabled legacy tombstone; responds HTTP 410 and is intentionally retained to fail safely for old callers |

All 13 deployed function sources were compared against GitHub `main` on 2026-12-06. On 2026-12-07, `smooth-endpoint` was confirmed at v154 and `employer-job-submit` was redeployed as v5 with exact GitHub/deployed source parity; other function sources remain at the previously audited versions.

## Monetization and privacy RPCs

| RPC | Access rule |
|---|---|
| `search_employer_candidates` | Free limited anonymized preview for verified employer members; summary capped and skills limited |
| `get_candidate_contact_invitations` | Candidate-only inbox; company name and vacancy title visible; detailed message and accept permission depend on candidate entitlement |
| `respond_candidate_contact_request` | Candidate may decline free; acceptance requires active candidate subscription and records consent |
| `revoke_candidate_contact_consent` | Candidate can revoke previously accepted disclosure |
| `get_employer_application_preview` | Verified employer member receives limited preview only |
| `get_employer_application_full_profile` | Full shared application CV requires active employer entitlement |
| `get_employer_candidate_contact_details` | Requires verified employer membership, active employer entitlement, accepted candidate request and unrevoked field-specific consent |

The `employer_job_applications.profile_snapshot` column is not selectable by authenticated clients. Only safe columns are granted; protected full snapshots are returned through the entitlement-checked RPC. Employer job submission no longer requires subscription, but still requires verified organization, active owner/admin membership and current company declaration acceptance.


## Removed confirmed dead files

- Root `test`: obsolete standalone duplicate HTML page, not linked from the active app or referenced by the repository.
- `docs/career-core.js`: unused duplicate API helper, not loaded by `index.html` and not referenced by the repository. The live frontend has its own direct function invocation flow.

Historical audit documents remain as dated records; they are not runtime code and must not be treated as current implementation instructions.

## Known unresolved infrastructure issue

Production has 34 applied migrations, while the repository migration directory contains three SQL migration files. This migration-history gap is not safe to fix by running `db push`, resetting production, or fabricating baseline migrations. Recover the missing migration SQL or create and review a complete schema baseline before changing migration history.

## Validation status

- `smooth-endpoint`: ACTIVE v154; GitHub source matches production byte-for-byte.
- `employer-job-submit`: ACTIVE v5; GitHub source matches production byte-for-byte.
- All 13 active Edge Function sources: exact GitHub/production parity verified.
- SQL regression sample: first-page matches found for Spa Therapist, Product Manager, Software Engineer, Registered Nurse, Accountant, Data Analyst, Hotel Manager and Teacher. Electrician and Housekeeping Supervisor returned no rows in the tested database sample.
- Filter-path SQL checks returned 50 Germany Product Manager matches, 1 Egypt Hotel Manager match, 50 Remote Software Engineer matches, and 2 Full-time Accountant matches (bounded by the RPC page size).
- Vercel production deployment: READY at commit `81808418fc8092e75537457a7812bc0b7933ea1e` when inspected.
- Browser end-to-end verification of the new deployed search pipeline remains outstanding; database SQL tests and deployment readiness do not substitute for a real browser test.


## Runtime verification — 2026-12-06

- Invoked production `smooth-endpoint` through the production HTTP path (not only the SQL RPC) for three cases. All returned HTTP 200 and `success: true`:
  - Global Spa Therapist: 50 returned; 54 remained after relevance before the 50-result cap; 396 fetched, 376 deduplicated, 375 after date, 54 after relevance.
  - Product Manager in Germany: 50 returned; 94 remained after relevance before the 50-result cap; 171 remained after country and date filters.
  - Remote Software Engineer: 50 returned; 105 remained after relevance before the 50-result cap; 150 remained after remote and country stages.
- All connected sources in these calls reported successful fetches. Source counts and stage counts are now available to diagnose future empty-result searches.
- The scheduled link-check job was returning HTTP 401 because the Vault cron token did not match the active database token hash. Rotated the token securely in-place (generated inside PostgreSQL; never exposed), updated both Vault and the stored hash atomically, and verified `verify_job_link_cron_token` returns true. A manual scheduled `check_links` request then returned HTTP 200; it checked zero rows in that one-item test batch.
- No job records, user quotas, subscriptions, RLS policies, billing state, or migration history were changed by these tests/fixes.


## Monetization access model — 2026-12-07

See [Monetization Access Model](MONETIZATION_ACCESS_MODEL.md) for the full approved product rules and Paymob handoff.

- Employer job submission and anonymized candidate discovery are free after company verification and current declaration acceptance.
- Full CV/application snapshot access and candidate contact disclosure require an active employer subscription. Candidate-initiated contact disclosure also requires the candidate to accept while their candidate subscription is active.
- Candidate sees the company name and vacancy title in the interest inbox for free, may decline for free, and may revoke a previously granted disclosure consent.
- Full application snapshots are protected by column-level privileges and entitlement-checked RPCs; candidate contact details are returned only through a separate consent- and entitlement-checked RPC.
- Paymob confirmation is pending; existing Stripe integration is retained and must not be replaced until Paymob credentials and webhook signatures are verified.
- Candidate checkout UI is not yet enabled for Paymob. Do not describe the payment migration as complete.


## Employer RLS and write-scope cleanup — 2026-12-07

- Applied migration `20261207081542_consolidate_employer_access_policies`.
- Employer application SELECT/UPDATE policies and employer vacancy SELECT policies are consolidated to one policy per table/action.
- Authenticated application writes are limited to `status` and `updated_at`; `profile_snapshot` remains unavailable through direct client access.
- The Supabase linter no longer reports multiple permissive policies for `employer_job_applications` or `employer_jobs`.


## Frontend cleanup verification — 2026-12-07

- Removed the duplicate Supabase JS SDK include and two confirmed unused helpers (`escapeHTML`, `profileHasData`).
- Static scan: 122 function declarations, no duplicate function names, no declaration-only functions, no duplicate HTML IDs, and a single Supabase JS SDK include.
- Vercel production is READY at commit `81808418fc8092e75537457a7812bc0b7933ea1e`.

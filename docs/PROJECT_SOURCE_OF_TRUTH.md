# Global Career AI — Project Source of Truth

Snapshot: 2026-12-06
Repository: `ehab3333/Global-career-Ai` (`main`)
Production website: https://global-career-ai.vercel.app/
Supabase project: `wnmyermxwujdgfqmlngx`

## Canonical runtime paths

- **Website UI and client orchestration:** root `index.html`. This is the deployed static frontend and the only canonical browser application entry point.
- **Public jobs endpoint:** `supabase/functions/smooth-endpoint/index.ts` (ACTIVE, production v152). The frontend invokes this function for public job search. It aggregates the stored-job RPC and external feeds, applies relevance/filtering, and returns stage diagnostics.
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

All 13 deployed function sources were compared against GitHub `main` on 2026-12-06; they matched byte-for-byte after `smooth-endpoint` v152 was deployed.

## Removed confirmed dead files

- Root `test`: obsolete standalone duplicate HTML page, not linked from the active app or referenced by the repository.
- `docs/career-core.js`: unused duplicate API helper, not loaded by `index.html` and not referenced by the repository. The live frontend has its own direct function invocation flow.

Historical audit documents remain as dated records; they are not runtime code and must not be treated as current implementation instructions.

## Known unresolved infrastructure issue

Production has 32 applied migrations, while the repository migration directory contains only one SQL migration. This migration-history gap is not safe to fix by running `db push`, resetting production, or fabricating baseline migrations. Recover the missing migration SQL or create and review a complete schema baseline before changing migration history.

## Validation status

- `smooth-endpoint`: ACTIVE v152; GitHub source matches production byte-for-byte.
- All 13 active Edge Function sources: exact GitHub/production parity verified.
- SQL regression sample: first-page matches found for Spa Therapist, Product Manager, Software Engineer, Registered Nurse, Accountant, Data Analyst, Hotel Manager and Teacher. Electrician and Housekeeping Supervisor returned no rows in the tested database sample.
- Filter-path SQL checks returned 50 Germany Product Manager matches, 1 Egypt Hotel Manager match, 50 Remote Software Engineer matches, and 2 Full-time Accountant matches (bounded by the RPC page size).
- Vercel production deployment: READY at commit `3366a56ad150cc52eae04a984bddc0b8a1fd080d` when inspected.
- Browser end-to-end verification of the new deployed search pipeline remains outstanding; database SQL tests and deployment readiness do not substitute for a real browser test.

# Global Career AI — Complete Handover
Snapshot date: 2026-12-05
Purpose: technical handover to another engineering agent (including Gemini).

## Canonical services
- Production: https://global-career-ai.vercel.app/
- GitHub: https://github.com/ehab3333/Global-career-Ai
- Supabase dashboard: https://supabase.com/dashboard/project/wnmyermxwujdgfqmlngx
- Supabase project ref: wnmyermxwujdgfqmlngx
- Vercel project: global-career-ai
- Vercel project ID: prj_rHFD8hRj28IfqDs5qtK7YorspTpK
- Vercel team ID: team_9sPySPoR5iMLqpPb69EPMO1W
- GitHub repo ID: 1463781667
- Production commit observed before export: d086f9eb62e75e5a1f3be8df860f1b9e33968d5d
- Vercel production deployment observed: dpl_87bi9MxsXqPwRXBFLK11aE9LMtX6 (READY)
- Domains: global-career-ai.vercel.app; global-career-ai-ehab3333.vercel.app; global-career-ai-git-main-ehab3333.vercel.app

## Repository contents
All tracked source files from the main repository are included at archive root. The `handover/live_edge_functions/` directory contains a snapshot of every currently deployed Supabase Edge Function source obtained from the live Supabase project. The original tracked copies remain under `supabase/functions/` and may differ from deployed copies.

## Important live/deployed source divergence
The deployed smooth-endpoint is version 137 with SHA256 3c84da762f3c68ffc42727ba23da67ac70957710e76aae92c26793a46135640c. The repository's smooth-endpoint source is a different file snapshot (Git blob ee0b8993cb6c684ddf0e6f0d5c316feeadd3493d). Do not assume they are identical. Compare live_edge_functions/smooth-endpoint/index.ts with supabase/functions/smooth-endpoint/index.ts before modifying or deploying.
Other deployed functions should also be compared with repository copies before deployment.

## Live Edge Functions
All listed ACTIVE at export time:
- create-checkout-session v13 — verify_jwt=true
- employer-job-submit v3 — true
- admin-management v4 — true
- create-employer-billing-portal v3 — true
- employer-admin-review v6 — true
- ai-job-match v13 — true
- create-employer-checkout-session v3 — true
- create-billing-portal v13 — true
- job-report-review v15 — false
- stripe-webhook v15 — false
- ai-career-tools v55 — true
- hyper-handler v12 — true
- smooth-endpoint v137 — false
Functions with verify_jwt=false must be reviewed for their own signature/internal authorization, rate limiting and abuse controls. Never assume verify_jwt=false means public-safe.

## Vercel environment configuration
Observed variable names only (values intentionally omitted):
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
Both observed for Development, Preview and Production. Do not expose decrypted values. NEXT_PUBLIC values are client-visible and must never contain service-role or other privileged secrets.
Other runtime values may exist in Supabase Edge Function secrets or Vercel settings. Recheck both dashboards. Never paste secrets into Gemini or this archive.

## Environment variable checklist (names may vary by function)
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY (server-side only)
- SUPABASE_DB_URL (server-side only)
- STRIPE_SECRET_KEY
- STRIPE_WEBHOOK_SECRET
- STRIPE_PRICE_MONTHLY
- STRIPE_PRICE_ANNUAL
- APP_BASE_URL
- CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN or provider-specific AI credentials
- GEMINI_API_KEY
- Any job-source API keys, cron tokens, or admin allowlist secrets discovered in source
This is a checklist, not confirmation that every key is currently configured. Confirm exact names by searching all Deno.env.get() calls and dashboard secret names.

## Database
The live public database schema snapshot is in `handover/database/live_schema_snapshot.json`: 27 public tables, 36 RLS policies and 4 public triggers observed. It includes column definitions and policy expressions, not production row data. No user records, password hashes, payment records or secrets are exported.
Private schema internals, Vault values, auth provider settings, database data, storage object contents and external provider configurations are not included in this schema snapshot. Export/backup them separately using approved dashboard/CLI procedures before migration.

## Product rules and architecture notes
- Global job browsing is intended to remain free/open; the five-free-opportunity allowance applies to saving/tracking/claiming, not basic browsing.
- Remote is a work-mode filter, not a country.
- Search must work globally when country is blank and must not default to USA.
- Search quality priorities: role/specialty synonyms, hospitality/spa/massage/culinary coverage, relevant ranking, source diversity, deduplication, valid apply links, exclude expired/blocked/low-quality listings, explain empty results.
- Sources historically included Jobicy and Arbeitnow. Validate source terms, attribution and commercial permission before adding or scraping any provider.
- AI tools require explicit consent and confirmed career profile data; do not invent experience, qualifications, employers or contact details.
- Free non-AI CV parsing/manual creation/export policy; AI generation tools are subscriber-gated server-side.
- AI language should follow the user's language by default; CV Builder follows selected output language.
- Employer registration includes required anti-fraud/no-applicant-fee/privacy declaration.
- Employer paid access and 30-day trial rules require validation against current Stripe products/prices/webhooks before changing billing.
- Optional donation UI is to remain inactive until a real payment URL is supplied.
- Previously observed interview_prep failures: interview_output_quality_failed / ai_generation_failed. Career Advisor passed a previous user test; do not assume it is failing without a new test.
- Previously reported search weakness is a top unresolved product issue. Diagnose end-to-end with query test cases, source response counts, filtering loss, ranking and apply-link validity. Do not loosen safety/quality filters blindly.

## AI usage/cost controls (historical project context; verify live)
- Intended provider order: Cloudflare Llama first, Gemini fallback.
- Timeout target 20 seconds; request size limit 16 KB.
- Daily usage reservations/finalization implemented with ai_generation_reservations and ai_generation_usage; older recorded limit was 8/day but a live SQL snapshot later showed reserve_ai_generation_quota_v1 enforcing 4/day for regular accounts. Resolve this mismatch before changing quota.
- career_profiles.data_confirmed_at required before AI generation.
- Review deployed ai-career-tools v55, repository version and SQL function definitions before edits.

## Access and permissions
- GitHub integration observed with repository administration/maintenance/push/triage/pull access. This is an integration permission snapshot, not the account password or personal access token.
- Vercel team/project access is through the connected Vercel integration. Project SSO protection was observed enabled for deployments except custom domains.
- Supabase project access is through the connected Supabase integration; do not embed a personal access token in this archive.
- AdSense account email previously supplied by owner: careeraiglobal@gmail.com; site entered: https://global-career-ai.vercel.app/. Approval status and partner/consent configuration were not verified in this export.
- Stripe account, mode, product IDs, prices, webhook registration and secrets were not verified; inspect dashboard and code.

## Required review workflow for Gemini / next engineer
1. Read this handover and inventory the entire repository.
2. Compare every live deployed function snapshot against repository source; mark each as MATCH/DIFFERENT/MISSING.
3. Review the database snapshot, RLS policies, triggers and SECURITY DEFINER functions for authorization boundaries.
4. Trace job search from UI → request payload → Edge Function → source adapters/cache → filtering/ranking → results rendering. Instrument where results are lost.
5. Build repeatable regression tests before code changes, including hospitality/spa/massage, culinary, product manager and broad global queries.
6. Make changes on a feature branch, run tests, inspect logs, deploy preview, obtain owner approval before production.
7. Never delete deployed functions, tables or policies based only on names; prove no callers/dependencies.
8. Never put secrets in source control, prompt history or exported handover files.

## Export limitations
This package contains all tracked files from the GitHub repository plus all 13 live Edge Function source snapshots and a live public-schema/RLS snapshot. It does NOT contain production database row data, auth users, password hashes, Storage bucket files, Vault secret values, decrypted Vercel env values, Stripe/AdSense credentials, GitHub tokens, or complete provider account settings. These must be backed up/exported separately by the owner using secure account controls.

# Live Supabase security and performance review

Project: `wnmyermxwujdgfqmlngx`  
Reviewed and remediated: 2026-12-04  
Project status: `ACTIVE_HEALTHY`, PostgreSQL 17.

## Production changes applied and verified

Two additive, transactional migrations and three Edge Function updates were applied to the live project on 2026-12-04. No tables or user rows were deleted, truncated, reset, or rewritten.

1. `20261204070518_harden_search_entitlements_quota_and_privileges`
   - `search_jobs_ai` now requires an authenticated caller and an active/trialing subscription with a non-null future `current_period_end` inside the SECURITY DEFINER function itself. This closes the direct-RPC entitlement bypass, not merely the Edge Function route.
   - `claim_free_opportunity` now treats a subscription as valid only when its period end is non-null and in the future; the null-period bypass is closed.
   - `reserve_ai_generation_quota_v1` now enforces four daily reservations for regular accounts, retaining the explicitly allowlisted test-account exemption.
   - `search_jobs_ai` is executable only by `authenticated`; `anon` and PUBLIC execution are revoked.
   - `claim_free_opportunity` is no longer directly executable by API roles; the authenticated save/track SECURITY DEFINER wrappers call it internally.
   - Excess `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN` table privileges were revoked from `anon` and `authenticated` on existing `public` tables and from future `public` tables created by `postgres`.

2. `20261204070522_add_missing_employer_and_candidate_fk_indexes`
   - Added all 13 previously missing foreign-key indexes after confirming affected tables were small (24-80 kB).

3. Edge Function `ai-career-tools`, deployed as version 51:
   - Server-side active/trialing subscription validation is now present in the deployed code.
   - Response and reservation behavior now match the four-per-day policy.
   - The Interview Prep source-level validation/retry mitigation is deployed; runtime Arabic/English validation is still pending.

4. Edge Function `ai-job-match`, deployed as version 11:
   - Active/trialing subscription validation is enforced before search/recommendations and also inside the database RPC.
   - The manual `index` action now requires the server-controlled `app_metadata.role = admin` claim, closing the prior authenticated-user indexing/cost-abuse path.
   - Bounded background embedding indexing for subscriber searches is retained.

5. Edge Function `stripe-webhook`, deployed as version 11:
   - Supabase gateway JWT verification is disabled for this webhook endpoint (`verify_jwt=false`) because Stripe cannot supply a Supabase user JWT.
   - The handler independently validates Stripe's signed raw request body before processing events.
   - Existing user-subscription event handling is retained; employer subscription event handling is present in source but remains dormant until employer schema and price IDs are configured.

Post-apply catalog verification:
- Null-period subscription guard: PASS.
- In-function paid-subscription guard on AI search: PASS.
- Four-per-day database quota: PASS.
- `search_jobs_ai` grants: authenticated=YES, anon=NO, PUBLIC=NO.
- `claim_free_opportunity` grants: authenticated=NO, anon=NO, PUBLIC=NO.
- All 13 expected foreign-key indexes present: PASS.
- A read-only synthetic-user direct-RPC smoke test with no subscription returned zero AI-search rows: PASS.
- The production `subscriptions` table currently contains zero rows, so an active-subscriber positive-path test cannot yet be performed without creating a test subscription; no synthetic subscription was inserted.
- Save/track wrappers and quota reserve/finalize RPCs retain authenticated execution; internal claim helper owner matches save/track function owners, so wrapper calls remain valid.
- Supabase migration history now contains the 24 recovered historical migrations plus these 2 production migrations (26 total).

Canonical migration sources are committed under `supabase/migrations/`. The corresponding proposal files are retained under `docs/sql-proposals/` as review records.

## Employer portal live-schema finding

- The current live `employer_jobs_update_draft_member` policy has a `WITH CHECK` that permits both `draft` and `pending_review`. This confirms the direct browser submission bypass described in the employer design note.
- The reviewed forward migration replaces that policy so browser updates remain drafts only, and routes paid submission through a service-role-only RPC that rechecks active owner/admin membership, company verification, accepted declaration, and a future active/trialing organization subscription.
- This employer migration has deliberately **not** been applied yet because the corresponding frontend is on the draft PR and has not been deployed to Vercel. Applying it ahead of the frontend/function rollout would block the existing submit flow before the replacement path is live. No employer data or policies were changed in this step.

## Remaining security and release work

- Supabase advisor still reports SECURITY DEFINER warnings for intentionally callable authenticated RPCs, including the quota reservation/finalization, save/track wrappers, employer registration/terms, and AI search. These endpoints require authenticated callers and use identity/ownership or in-function subscription checks; do not revoke them indiscriminately. Continue reviewing each function's body and caller contract.
- The 16 RLS-enabled/no-policy findings remain informational and require table-by-table confirmation of intended service/admin-only access. No broad policies were added.
- Leaked-password protection remains disabled; the current available project-management connection does not expose the Auth password-security setting. Enable it in Supabase Auth settings and test signup/password reset.
- Excess default ACLs belonging to `supabase_admin` remain unresolved. The connected `postgres` role is not a member of `supabase_admin`; use an authorized owner/admin path or Supabase support. The migration only removes excess existing grants and `postgres`-owned defaults.
- Two permissive SELECT policies remain on `public.candidate_contact_requests`; review consolidation without changing candidate/employer visibility.
- 43 indexes are now reported unused in this young project. Do not drop them based on low-traffic statistics alone.
- Employer subscription/billing schema and Stripe price/secret setup remain separate, unapplied work. Do not enable paid employer checkout until schema, webhook, and test-mode lifecycle validation are complete.
- Rehearse the complete 26-migration history on a clean disposable database before treating the repo's preview branch as a reliable release rehearsal. The existing preview branch previously reported `MIGRATIONS_FAILED`; no reset was performed.

## Verification limits

The production SQL changes and Edge Function deployments were applied and verified by re-fetching deployed source and checking catalog state. The Stripe webhook endpoint was confirmed at version 11 with gateway JWT verification disabled and in-handler Stripe signature verification present. GitHub Actions run #104 passed all three build/type-check jobs before the AI Career Tools deployment; run #105 has passed the Edge Function Deno type-check job while Android/iOS build jobs were still running at the time of review. These checks do not replace authenticated end-to-end tests using a real free account and a real active subscriber, including direct RPC denial/allow tests and quota concurrency/failure-release tests. Interview Prep's recent source mitigation still needs runtime tests in Arabic and English. Career Advisor's earlier successful test remains accepted and was not reset.

## Change-control record

Production database changes above were explicitly approved by the project owner in chat. No production Vercel deployment, PR merge, Stripe activation, secret change, Auth setting change, or user-data reset was performed.

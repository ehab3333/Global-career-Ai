# Pre-release Entitlement and Regression Test Plan

Status: test plan only. No production tests that mutate user data, no payment test events, and no live database changes have been performed.

## A. Migration recovery and replay gate

- [x] Recover all 24 original applied migration SQL bodies into `supabase/migrations/`.
- [x] Compare all 24 repository files byte-for-byte with the stored `supabase_migrations.schema_migrations.statements` arrays.
- [ ] Rehearse all 24 migrations in order on a clean, disposable database.
- [ ] Compare the replayed schema with the live schema, including constraints, indexes, triggers, functions, grants, default privileges, and RLS policies.
- [ ] Confirm a clean rebuild reproduces the intended schema before merging new forward migrations.
- [ ] Keep new entitlement/employer SQL proposals outside `supabase/migrations/` until separately reviewed and rehearsed.

## B. AI and subscription entitlement

### Advanced AI job matching

- [ ] Anonymous caller cannot execute `public.search_jobs_ai`.
- [ ] Authenticated free user calling `public.search_jobs_ai` directly is denied or receives no privileged results according to the final API contract.
- [ ] Active subscriber with non-null future `current_period_end` can use the RPC.
- [ ] Trialing subscriber with non-null future `current_period_end` can use the RPC.
- [ ] Expired, canceled, unpaid, missing-period, and malformed subscription states are denied.
- [ ] Database lookup errors fail closed.
- [ ] Ordinary keyword job browsing remains free and is not accidentally gated.

### AI generation quota

- [ ] Regular user can complete at most four successful generations per day across all AI tools.
- [ ] Parallel reservation attempts cannot exceed four.
- [ ] Failed generations release reservations and do not consume successful-generation quota.
- [ ] Abandoned reservations expire and are released.
- [ ] Authorized test accounts preserve their explicit exemption.
- [ ] AI error responses consistently report a daily limit of four.
- [ ] Explicit consent and confirmed career profile remain required.
- [ ] Interview preparation regression cases verify role relevance, required sections, output completeness, and no fabricated candidate facts.
- [ ] Career Advisor language follows the question language in Auto mode.
- [ ] CV Builder follows the selected output language regardless of prompt language.

### Free opportunity quota

- [ ] A free account can save/track five unique opportunities total, with existing claims retained.
- [ ] Repeated save/track of an already claimed job is idempotent and does not consume another slot.
- [ ] Active/trialing subscription with future non-null period end bypasses the five-item cap.
- [ ] Missing or expired period end does not bypass the cap.
- [ ] Authorized test account exemption remains intact.
- [ ] Concurrent save/track calls cannot exceed the cap.

## C. Employer organization billing and authorization

- [ ] Employer job submission UI calls the `employer-job-submit` Edge Function; it never directly updates a job to `pending_review`.
- [ ] The Edge Function rejects missing/invalid JWTs, wrong origins, malformed job IDs, and unconfigured secrets.
- [ ] The Edge Function verifies the user token independently, then calls the server-only `submit_employer_job_for_review` RPC.
- [ ] The RPC rejects non-service-role calls, non-owner/admin members, inactive memberships, non-owned/non-draft jobs, unverified organizations, stale declaration acceptance, and missing/expired organization subscriptions.
- [ ] A successful submit changes exactly one owned draft to `pending_review`; duplicate submits are safely rejected.
- [ ] Direct authenticated REST updates from `draft` to `pending_review` are rejected by RLS.
- [ ] A free company can still register and save/edit drafts; payment is required only when using paid recruitment actions.
- [ ] Company registration and acceptance of the single bilingual declaration work without forcing payment during registration.
- [ ] Draft creation/editing remains available only to active organization members with appropriate role and verified organization state.
- [ ] Browser cannot change a draft directly to pending_review, published, or any paid workflow state.
- [ ] Server-side submit endpoint checks authenticated actor, active membership, owner/admin role, organization verification, current declaration acceptance, and active/trialing organization subscription with future non-null period end.
- [ ] Expired, canceled, past_due, unpaid, missing-period, unverified organization, and database-error cases fail closed.
- [ ] Organization A's subscription cannot authorize Organization B.
- [ ] Employer billing records are not readable or writable by anon/authenticated API roles.
- [ ] Stripe webhook signature is verified; duplicate event IDs are idempotent; stale/out-of-order events cannot restore expired access.
- [ ] Employer cancellation and renewal timing matches the product policy once that policy is finalized.

## D. Database least privilege and RLS

- [ ] Revoke unnecessary TRUNCATE, REFERENCES, TRIGGER, and MAINTAIN table privileges without removing required CRUD grants.
- [ ] Revoke equivalent default privileges for each object-owning role that can create exposed public tables.
- [ ] Verify every public table with `has_table_privilege` for anon and authenticated.
- [ ] Inspect function EXECUTE grants and SECURITY DEFINER search_path for all exposed RPCs.
- [ ] Confirm internal helper functions are not directly callable by API roles.
- [ ] Run the Supabase security/performance/health issue checks after the migration.
- [ ] Keep audit, consent, disclosure, and complaint tables inaccessible except through intended server-side paths and narrowly scoped policies.

## E. Payments and mobile

- [ ] Stripe test-mode monthly checkout creates the introductory 30-day trial only for first-time eligible subscriptions.
- [ ] Annual checkout does not receive the introductory trial.
- [ ] Duplicate checkout attempts are blocked safely.
- [ ] Billing portal access is restricted to the authenticated subscription owner or organization billing owner.
- [ ] Webhook retries and duplicate events do not duplicate subscription state.
- [x] GitHub Actions run #93 passed Android debug APK build, iOS simulator build, and 12 Supabase Edge Function Deno type checks.
- [ ] Physical-device login, deep links, upload/parse CV, PDF export, and billing return paths are tested before store submission.

## Release gates

1. Migration replay and schema comparison are reproducible.
2. Database entitlement checks and RLS regression tests pass.
3. Employer server-side submission endpoint and webhook idempotency are implemented and database-backed.
4. Stripe test-mode end-to-end checks pass.
5. Interview preparation regression suite passes.
6. CI Android, iOS, and Deno checks pass.
7. User explicitly approves production deployment and database migration.

A passing CI build alone is not a production-readiness sign-off.

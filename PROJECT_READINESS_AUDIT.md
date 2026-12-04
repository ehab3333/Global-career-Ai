# Global Career AI — Project Readiness Audit

Audit date: 2026-12-04  
Repository: https://github.com/ehab3333/Global-career-Ai  
Production branch: `main`  
Audit branch: `project-completion`  
Audited commit: `064954314e6b220253132c6df280581e3d61545f`

## Executive status

The project is active and has a working web application, Supabase backend, job ingestion/search functions, employer/candidate data model, and a Capacitor mobile foundation. This audit is a repository/database review, not a full security certification or end-to-end production acceptance test.

No production deployment, database mutation, PR merge, secret rotation, or payment activation was performed during this audit.

## Repository and branch findings

- Default branch is `main`.
- Existing branches: `main`, `mobile-foundation`, and `project-completion`.
- Both development branches have diverged from `main` and are three commits behind it.
- `project-completion` is 30 commits ahead of the merge base; `mobile-foundation` is 27 commits ahead.
- Open draft PR #1: https://github.com/ehab3333/Global-career-Ai/pull/1
- Open draft PR #2: https://github.com/ehab3333/Global-career-Ai/pull/2
- PR #2 contains the mobile foundation plus subsequent changes. The PRs overlap; do not merge them independently without reconciling the branch histories and reviewing the complete diff.
- The development branch tree contains 39 entries, including the main web page, legal/help pages, Supabase Edge Functions, a Capacitor config, mobile preparation scripts, and a mobile CI workflow.
- The branch diff removes legacy root files named `index (3).html` and `index-v2.html`. Confirm these are obsolete before final merge.

## Build and automated checks

GitHub Actions workflow run: https://github.com/ehab3333/Global-career-Ai/actions/runs/47218945691

Recorded result: SUCCESS for both jobs:
- Android debug APK build.
- iOS simulator build.

Both jobs also completed mobile bundle preparation and inline JavaScript syntax validation.

This confirms build pipeline success for the audited commit only. It does not establish:
- physical-device testing,
- App Store / Google Play compliance or release readiness,
- full browser regression testing,
- API integration or payment testing,
- accessibility, performance, or penetration-test completion.

## Supabase live-schema snapshot

Read-only inspection of project `wnmyermxwujdgfqmlngx` returned:
- 26 public tables and 8 private tables.
- 24 applied Supabase migrations; latest recorded version: `20261203192153`.
- Repository currently contains only one SQL migration file under `supabase/migrations`.

**Important recovery gap:** the repository does not currently contain the complete set of migrations represented by the live database migration history. A clean environment cannot be assumed reproducible from the checked-in migration folder. Recover and reconcile the complete migration history before attempting database rebuilds or schema changes.

Current data snapshot:
- `public.jobs`: 1,716 rows.
- `public.job_sources`: 110 rows.
- `public.subscriptions`: 0 rows.

The 110 source records are not proof that all sources are connected, healthy, legally cleared, or producing fresh jobs.

## Security and access-control observations

- RLS is enabled on the inspected public/private tables.
- User-owned profiles, career profiles, saved jobs, applications, notifications, AI history, free-opportunity usage/claims, and subscriptions have owner-scoped policies.
- Private-schema tables have no direct RLS policies. This is compatible with server-only access only if grants and all Edge Function access paths are correctly constrained; verify rather than assume.
- Several public audit/moderation/complaint tables also have RLS enabled but no direct policies. Confirm these are intentionally server-only and that required Edge Functions use appropriately scoped service-role access.
- Employer tables have membership and organization verification checks in key policies. However, the live schema has no `employer_subscriptions` or `organization_subscriptions` table.
- Candidate contact/consent flows are policy-restricted; verify every required create/update operation through its intended server endpoint.
- The user subscription table is empty. Subscription-gated AI calls therefore require a valid subscription activation path and a real allow/deny integration test before production use.

No SQL writes were performed.

## Priority work before production release

### P0 — Reproducibility and safe integration
1. Recover all 24 applied Supabase migration files (or an equivalent reviewed baseline + subsequent migrations) into version control.
2. Reconcile `main`, `mobile-foundation`, and `project-completion`; resolve the three-commit divergence and overlapping PRs.
3. Verify the exact production Edge Function versions against the source files in GitHub.
4. Create and test a restorable database backup and a repository archive for each release candidate.

### P1 — Subscription and employer entitlements
1. Complete the payment provider decision and webhook verification.
2. Test subscriber allow / free-user deny behavior against real test accounts.
3. Design organization-level subscription entitlements and enforce them server-side before employer paid features are exposed.
4. Test trial start, renewal, cancellation window, payment failure, refund, and expiry behavior.

### P1 — Functional and security testing
1. Test signup, sign-in, password recovery, profile save, CV import review/confirmation, manual PDF export, save/track jobs, and all AI actions.
2. Re-test the known interview-preparation output-quality regression.
3. Review all RLS policies, grants, SECURITY DEFINER functions, Edge Function authentication, rate limits, and service-role use.
4. Test employer verification, job moderation, candidate consent, contact requests, and complaint handling end to end.

### P2 — Launch readiness
1. Test Android/iOS on physical devices and complete store requirements.
2. Run realistic load/performance tests and establish alerts, logs, and recovery procedures.
3. Complete privacy/cookie/advertising consent configuration and legal review for target markets.
4. Complete SEO, support workflows, and operational documentation.

## Archive and release handling

Use GitHub's generated ZIP archive for the exact audited branch:
https://github.com/ehab3333/Global-career-Ai/archive/refs/heads/project-completion.zip

This archive is generated by GitHub from the branch. It is not a separate verified local backup artifact. For an independent disaster-recovery backup, also export Supabase data/schema and securely store the required deployment configuration and secrets outside GitHub. Never put secrets or production user data in a public repository archive.

## Change-control statement

This audit did not merge either PR, alter the production branch, deploy to Vercel, deploy Supabase functions, modify live database rows, or create/modify payment credentials.


## Supplemental recovery and runtime findings — 2026-12-04

### Deployed Edge Function source recovery

Correction to the initial tree snapshot: the live project has **10 active Edge Functions**, not 11. The first repository scan found only four deployed function entrypoints tracked in the normal function folders. During this audit, six missing live entrypoints were recovered from Supabase and committed to `project-completion`:

- `stripe-webhook`
- `create-billing-portal`
- `hyper-handler`
- `employer-admin-review`
- `ai-job-match`
- `create-checkout-session`

Three deployed versions were also preserved under `supabase/deployed-snapshots/` because the tracked development versions differ from the currently deployed code:

- `ai-career-tools` deployed version 50
- `job-report-review` deployed version 12
- `smooth-endpoint` deployed version 86

The tracked `admin-management` entrypoint exactly matched deployed version 2. The three snapshots are backups of deployed code, not replacements for the newer/different development files. No Edge Function was deployed or modified in Supabase.

### Critical runtime findings to resolve before release

1. The deployed `stripe-webhook` has `verify_jwt=true`, while its source is designed to authenticate incoming Stripe events using the Stripe signature and an unauthenticated webhook handler. Verify this gateway setting; if JWT verification is enforced before the handler, Stripe delivery will fail. Do not change production configuration without a controlled webhook test.
2. Deployed `ai-career-tools` is version 50 and does not contain the subscription gate added to the development branch. The gate is not live until reviewed, tested, merged, and deployed.
3. The recovered `ai-job-match` function accepts an `index` action after general user authentication without an admin-role check. In addition, ordinary search requests can trigger a background embedding batch. This creates an avoidable AI-cost/abuse surface; restrict indexing to a trusted admin or scheduled server-side process and remove user-triggered indexing before public scale.
4. Stripe checkout, billing portal, and webhook source code are deployed. However, the database currently has zero subscription rows. The existence of source code does not prove Stripe secrets, products/prices, webhook delivery, trial configuration, or end-to-end payments are correctly configured.
5. The current checkout function accepts monthly/annual plans. The agreed 30-day trial behavior is not explicitly confirmed by the source path inspected; verify Stripe price/product settings or implement and test the trial parameter before launch.
6. No employer-specific subscription table exists in the live schema. Employer paid-service entitlements are not yet enforced at the organization level.

### Migration recovery detail

Supabase reports 24 applied migration versions, from `20261202182236` through `20261203192153`. The repository contains only `20261203173942_add_guest_search_rate_limits.sql`. The Supabase migration listing exposes version/name metadata, not the original SQL bodies. The missing SQL must be recovered from prior project artifacts or replaced with a reviewed schema baseline and carefully ordered migrations; do not invent migration contents from names alone.

### Development branch recommendation

Comparison confirms `project-completion` is a direct descendant of `mobile-foundation`; it includes the mobile foundation plus later CV/subscription work and this audit/recovery material. Use `project-completion` as the single active integration branch. Keep `mobile-foundation` as a preserved reference branch, and do not merge PR #1 separately because its changes overlap PR #2.

### Updated archive scope

The GitHub ZIP for `project-completion` includes tracked source and the recovered function snapshots. It does not include live database rows, Supabase secrets, Vercel environment variables, or provider credentials. Those require a separate encrypted backup/export and must never be committed to this public repository.


## Follow-up security and billing hardening — 2026-12-04

### Changes committed to the development branch (not deployed)

- Removed the public `index` action from `ai-job-match`.
- Removed embedding generation from every user search request. This stops ordinary users from triggering OpenAI embedding batches as a side effect of searching.
- Added a server-side subscription check to `ai-job-match`. Only `active` or `trialing` subscriptions with a valid future `current_period_end` are accepted; verification failures fail closed with HTTP 503.
- Added `supabase/config.toml` with `verify_jwt = false` for `stripe-webhook` only. The handler validates the Stripe signature. This is a development-branch configuration change; the live deployed function still requires a controlled redeployment and Stripe test event before the webhook is considered fixed.
- Added the agreed 30-day introductory trial to monthly checkout sessions (the lowest paid tier). Annual checkout does not receive the introductory trial.
- Extended the GitHub Actions workflow to run Deno type checks for Edge Function entrypoints when Supabase function/config files change.

### Validation status

Static inspection confirms:
- `ai-job-match` no longer contains the indexing function, the public index action, or search-triggered background indexing.
- `ai-job-match` checks the user's subscription before calling the OpenAI embeddings API.
- Monthly checkout includes `subscription_data[trial_period_days]=30`.
- Stripe webhook configuration override is present in the development branch.

The new Edge Function type-check workflow has been committed, but no run result is available yet for the latest commits. Do not report these changes as runtime-tested or deployed.

### Important quota discrepancy

The live `reserve_ai_generation_quota_v1` function currently enforces **8** daily AI requests for regular accounts. The previously agreed product requirement was **4**. This mismatch remains unresolved in the live database and must be corrected through a reviewed migration after the missing migration history has been recovered. No live SQL function was changed during this work.

### Supabase advisor interpretation

The security advisor reports 16 `rls_enabled_no_policy` findings. Read-only privilege inspection shows:
- Private-schema tables are not selectable or writable by `anon` or `authenticated`.
- Public audit/moderation/complaint tables reported by the advisor also have no direct privileges for `anon` or `authenticated`.

These appear intentionally server-only at the database-grant layer, rather than publicly exposed tables. Keep them server-only and verify the relevant service-role Edge Function paths. Do not add broad client RLS policies merely to silence the advisor.

The advisor also reports seven authenticated-executable SECURITY DEFINER RPCs. Source inspection found each of the seven checks `auth.uid()` and scopes operations to the authenticated user or active organization membership. These are currently intentional authenticated RPCs, but they remain high-sensitivity functions and should receive targeted abuse/ownership tests. The leaked-password protection advisor warning remains unresolved and requires enabling the Auth setting after owner approval.

### Current safety boundary

All changes above exist only on `project-completion`. No production function deployment, Stripe setting change, database mutation, PR merge, or Vercel deployment was performed.


## Supplemental ACL review — 2026-12-04

A further read-only ACL review found excess table privileges granted to the PostgREST API roles:

- `anon` has `TRUNCATE` on: `candidate_consents`, `candidate_contact_requests`, `candidate_disclosure_audit`, `candidate_visibility_settings`, `employer_jobs`, `employer_members`, `employer_organizations`, `job_listing_reports`, and `notifications`.
- `authenticated` has `TRUNCATE` on: `ai_generation_history`, `candidate_consents`, `candidate_disclosure_audit`, `employer_jobs`, `employer_members`, `employer_organizations`, `job_listing_reports`, and `notifications`.
- Both API roles also inherit unnecessary `REFERENCES`, `TRIGGER`, and `MAINTAIN` privileges on some tables. `MAINTAIN` appears in the ACLs of many additional public tables.
- Default privileges for objects created by `postgres` in `public` grant `TRUNCATE/REFERENCES/TRIGGER/MAINTAIN` to `anon` and `authenticated`. Default privileges for objects created by `supabase_admin` grant all table privileges to those API roles unless specifically revoked.
- `anon` and `authenticated` do not have `CREATE` on the `public` schema or database. A read-only scan found no anon-executable public function containing a `TRUNCATE` statement or dynamic `EXECUTE` SQL. Therefore this confirms excessive database privileges, but does **not** by itself prove that an unauthenticated caller can invoke `TRUNCATE` through the current REST API. RLS does not protect against `TRUNCATE` if a SQL execution path is ever exposed.

### Recommended least-privilege correction — not applied

After migration history is reconciled, review and apply a controlled migration that revokes only the unnecessary table privileges while preserving required row-level CRUD grants:

```sql
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES FROM anon, authenticated;
```

Then verify `has_table_privilege` for all public tables, inspect default ACLs again, and run the full application/RLS regression suite. This SQL is a proposal only; no production ACL or default-privilege change was executed.



## Supplemental entitlement review — 2026-12-04

A direct database-function review found two additional entitlement inconsistencies:

1. **Advanced AI job-match RPC bypass.** The live public.search_jobs_ai(...) function is SECURITY DEFINER, and the authenticated role has EXECUTE permission. It checks only that auth.uid() is non-null; it does not check public.subscriptions. The Edge Function ai-job-match now checks subscription status, but a signed-in user can call the RPC directly through the Data API and bypass that Edge Function gate. This bypasses the premium semantic/AI matching entitlement (ordinary keyword job search remains free by product design). The anon role cannot execute this RPC.
2. **Null-period subscription bypass in free-opportunity claims.** The live public.claim_free_opportunity(uuid) function treats an active or trialing subscription with current_period_end IS NULL as paid. This can bypass the five-save/track free-opportunity cap if such a row exists. Current live public.subscriptions has zero rows, but the rule should still fail closed.

### Required database-side corrections — not applied

After migration history is recovered, add a reviewed migration that:

- Updates public.search_jobs_ai so its query predicate also requires an authenticated user's subscription to have status active or trialing, a non-null current_period_end, and current_period_end > now(). Keep the Edge Function subscription check as defense in depth.
- Updates public.claim_free_opportunity to require a non-null future current_period_end; remove the current IS NULL OR ... allowance.
- Changes public.reserve_ai_generation_quota_v1 from 8 to the agreed 4 daily AI requests for regular accounts, preserving the explicitly approved test-account behavior.
- Updates the AI Edge Function's daily_limit error metadata from 8 to 4 only in the same release as the database quota migration.

### Required entitlement regression tests

- Free authenticated account calling search_jobs_ai directly is denied.
- Active/trialing subscriber with a non-null future period end can call the RPC.
- Expired, canceled, missing-period, and database-verification-failure cases fail closed.
- Free save/track actions stop at five distinct claimed opportunities; a paid subscription with missing/expired period end does not bypass that cap.
- Regular AI account is limited to four successful generations per day, including concurrent reservations; failed generations release reservations; approved test accounts retain their explicit test policy.

No live RPC definition, quota, subscription row, or database migration was changed during this review.



## Correction — migration source recovery completed (2026-12-04)

This addendum supersedes the earlier statements in this audit that migration SQL bodies were missing.

- The live `supabase_migrations.schema_migrations` table contains each applied migration's original `statements` array.
- All 24 original migration files have now been restored under `supabase/migrations/`.
- Each of the 24 repository files was compared against its corresponding stored database statement array. All **24/24 are byte-for-byte exact matches**.
- The stored SQL was scanned for common Stripe live-secret, Supabase secret-key, and PEM private-key patterns; no matches were found.
- This closes the source-recovery gap. It does not yet prove that a clean database can replay all migrations successfully. The existing Supabase preview branch reports `MIGRATIONS_FAILED`, and no clean disposable project has been created or replayed.
- The employer billing and entitlement hardening SQL proposals remain outside `supabase/migrations/`; they are not part of the recovered historical migration sequence and have not been applied.


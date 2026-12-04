# Live Supabase security and performance advisor review

Project: `wnmyermxwujdgfqmlngx`  
Reviewed: 2026-12-04  
Method: read-only Supabase advisor calls and catalog queries. No live schema, data, auth setting, or secret was changed.

## Verified project state

- Project status: `ACTIVE_HEALTHY`.
- PostgreSQL: 17.
- The only listed development branch is the default `main` preview branch and it reports `MIGRATIONS_FAILED`. It is not a valid clean-replay rehearsal environment.
- No paid branch was created.

## Security advisor findings

### 1. SECURITY DEFINER RPCs callable by authenticated users — 7 warnings

The following functions are currently executable by `authenticated`:

- `accept_employer_terms(uuid, boolean)`
- `finalize_ai_generation_quota_v1(uuid, boolean)`
- `register_employer_organization(text, text, text, text, text, boolean)`
- `reserve_ai_generation_quota_v1()`
- `save_job_with_quota(uuid)`
- `search_jobs_ai(vector, text, text, boolean, text, integer)`
- `track_job_with_quota(uuid)`

Catalog inspection confirmed that these functions use `auth.uid()` and/or membership/ownership checks. The first six user-facing RPC patterns are intentionally called from authenticated sessions and should not be blindly revoked or converted to SECURITY INVOKER: they rely on controlled SECURITY DEFINER access to private data and quota/claim tables. Keep strict ownership checks and a fixed/empty search_path.

**Important unresolved exposure:** the live `search_jobs_ai` body currently checks that the caller is authenticated but does not itself check paid subscription entitlement. The Edge Function checks subscription, but a caller can invoke the RPC directly. The existing SQL proposal adds an active/trialing subscription check with a non-null future `current_period_end`. Keep authenticated RPC access only if that in-function entitlement gate is included and verified. Do not deploy the proposed function replacement until the clean-replay and review gate is met.

### 2. AI quota mismatch

The live `reserve_ai_generation_quota_v1()` currently enforces eight generations per day for regular accounts. The agreed policy and Edge Function response are four per day. The existing SQL proposal changes the database reservation limit to four and preserves the authorized test-account exemption. The database-side change remains unapplied; do not claim the live quota is already four.

### 3. Leaked-password protection disabled

Supabase Auth's leaked-password protection is disabled. Enable it in the Auth password/security settings after confirming compatibility with the current sign-up and password-reset UX. This is an Auth configuration change and is not included in the SQL proposal.

### 4. RLS-enabled tables with no policies — 16 informational findings

The advisor reports RLS enabled with no policies for:

- `private.ai_generation_reservations`
- `private.ai_generation_usage`
- `private.ai_provider_usage`
- `private.guest_search_rate_limits`
- `private.job_embeddings`
- `private.stripe_billing`
- `private.stripe_webhook_events`
- `private.test_accounts`
- `public.admin_audit_logs`
- `public.candidate_disclosure_audit`
- `public.employer_complaint_audit`
- `public.employer_complaints`
- `public.employer_review_audit`
- `public.job_link_check_history`
- `public.job_moderation_audit`
- `public.job_sources`

No-policy RLS denies access to ordinary API roles; this can be the intended service-only/admin-only posture. Before changing anything, verify each table's intended reader/writer (Edge Functions, admin functions, ingestion jobs, or browser UI). Do not add broad authenticated policies merely to silence the advisor.

## Privilege/default-ACL review

A read-only catalog query confirmed excessive future-table default privileges for both `anon` and `authenticated` under the `postgres` owner: `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN`.

It also confirmed broad default privileges for objects created by `supabase_admin` in `public`, including table CRUD/maintenance privileges, sequence SELECT/USAGE/UPDATE, and function EXECUTE for `anon` and `authenticated`.

The current SQL proposal removes the excess defaults for objects created by `postgres`, but does not fix the `supabase_admin` defaults. A catalog check confirmed the connected `postgres` role is not a member of `supabase_admin`; therefore it cannot alter that role's default ACLs. This needs an appropriately authorized owner/admin session or Supabase support path. Do not claim that the full default-ACL issue is fixed by the existing proposal.

## Performance advisor findings

- 13 foreign keys have no covering index. Catalog inspection confirmed these child columns:
  - `candidate_consents(candidate_user_id)`
  - `candidate_contact_requests(employer_job_id)`
  - `candidate_contact_requests(requested_by)`
  - `candidate_disclosure_audit(disclosed_by)`
  - `candidate_disclosure_audit(organization_id)`
  - `candidate_disclosure_audit(request_id)`
  - `employer_complaint_audit(actor_user_id)`
  - `employer_complaints(employer_job_id)`
  - `employer_complaints(reviewed_by)`
  - `employer_jobs(created_by)`
  - `employer_organizations(created_by)`
  - `employer_review_audit(actor_user_id)`
  - `employer_terms_acceptances(user_id)`
  Review and add indexes after checking existing index definitions and query plans.
- 30 indexes are currently reported unused. Do not drop them based on this snapshot alone; the project is young and production query volume may be low.
- One table, `public.candidate_contact_requests`, has two permissive SELECT policies for authenticated users. Review whether they can be consolidated without changing candidate/employer visibility.

## Release actions

- [ ] Add and verify the paid entitlement check inside `search_jobs_ai` before release.
- [ ] Apply the four-per-day reservation limit only after the migration/replay gate.
- [ ] Enable leaked-password protection and test sign-up/reset.
- [ ] Verify each no-policy table is intentionally service/admin-only.
- [ ] Resolve `supabase_admin` default ACLs using an authorized role.
- [ ] Review and apply the draft index proposal at `docs/sql-proposals/20261204_foreign_key_indexes.sql` with workload-aware index design.
- [ ] Reassess unused indexes after meaningful production traffic.
- [ ] Review the overlapping candidate-contact SELECT policies.
- [ ] Re-run Supabase security and performance advisors after reviewed fixes.

## Safety boundary

This document is a read-only audit record. No production SQL was executed for mutation, no policies or grants were changed, and no secrets or Auth settings were changed. The SQL proposal remains a review artifact outside the historical migration directory.

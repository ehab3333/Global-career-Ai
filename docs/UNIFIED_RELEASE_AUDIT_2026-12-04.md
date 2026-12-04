# Global Career AI — Unified Integration Audit

**Date:** 2026-12-04  
**Repository:** `ehab3333/Global-career-Ai`  
**Integration branch:** `unified-template-integration`  
**Review base:** `release-readiness`  
**Vercel project:** `global-career-ai`  
**Supabase project:** `wnmyermxwujdgfqmlngx`

## Scope and safety

This is a staged integration, not a production frontend release. The production Vercel alias remains attached to `main`. Changes are isolated in the integration branch and pull request #5. No user rows, job rows, subscription rows, payment records, or database schema were changed during this integration pass.

## Repository consolidation

- Repository tree: 119 tracked entries.
- No duplicate root `index*.html` entrypoints remain.
- 29 checked-in SQL migration files match the 29 migrations currently recorded as applied in the live Supabase project.
- The latest release-readiness branch is the baseline; older main-only UI files were not used to overwrite the newer release template.
- Duplicate declarations of `renderJobsPagination` and `changeJobsPageSize` were removed. The retained implementation uses the local page renderer rather than accidentally issuing a new page-1 search.
- Static regression checks now detect duplicate HTML IDs and duplicate named function declarations.

## Frontend changes in the integration branch

- Per-job AI buttons now own their own loading state; one click no longer disables every AI button.
- Job-card AI output and errors are rendered inside the card that initiated the action.
- Separate explicit consent for each AI action is preserved.
- Career Advisor, CV Builder, and standalone job AI buttons now expose independent busy/error/success states.
- Responsive header, navigation overflow, mobile width constraints, safe-area spacing, keyboard focus, touch feedback, and reduced-motion behavior were consolidated in one CSS layer.
- No working search, profile, employer, saved-job, tracker, subscription, or PWA sections were removed.

## Supabase source alignment

There are 13 active Edge Functions in the live project.

- `smooth-endpoint`: source was refreshed from deployed version 133 before editing, avoiding rollback to an older repository copy. Cached job descriptions are now loaded in 100-ID chunks only for the final ranked result set; the cache scan is bounded to two 1,000-row pages and excludes empty descriptions. Deployed as version 134 after Deno checks passed.
- `ai-career-tools`: repository source retains the same temporary, server-verified super-admin test access window as deployed version 55; no user-editable metadata is trusted.
- `job-report-review`: repository source was synchronized with deployed version 14, including restricted-origin handling, scheduled link-check authentication, and employer complaint submission. A Deno type error in the optional complaint amount input was corrected; version 15 is deployed and verified against the repository source.
- `create-checkout-session`: integration source preserves the approved 30-day first-time monthly trial and checks recent subscription history rather than relying on an unordered single row. Deployed as version 13 after Deno checks passed.
- `create-billing-portal`: return URL points back to the single-page account section (`/#account`). Deployed as version 13.
- The remaining active functions were verified as source-identical to the live project at audit time.

Four Edge Functions were deployed after successful Deno type checks: `smooth-endpoint` v134, `job-report-review` v15, `create-billing-portal` v13, and `create-checkout-session` v13. Deployed source was re-fetched and matched the integration branch exactly.

## Production log findings

- Historical `smooth-endpoint` failures were traced to old deployed versions: versions 109–112 hit memory limits, and version 120 logged an undefined `titleDomainHit` reference. Versions 121–133 returned successful sampled requests; version 133 returned 4/4 successful POSTs. Version 134 now includes bounded/lazy-description hydration; recheck live requests after the next user search.
- Earlier `employer-admin-review` permission errors occurred before the current `service_role` SELECT grants were present. The current grants are present and later version-6 requests returned HTTP 200.
- Some employer checkout and Stripe webhook requests returned HTTP 503. These flows still require confirmed provider secrets/price configuration and end-to-end test-mode verification; they were not activated or changed here.
- A small number of `job-report-review` HTTP 503 responses appeared in the logs without a matching application-level error message. Recheck after the next release before treating them as persistent code failures.

## Current Supabase advisor findings

- 19 RLS-enabled tables have no direct policies. These include private/service-only tables and admin/audit tables; access must continue to be controlled through grants and reviewed server functions. Do not add broad policies.
- 8 authenticated SECURITY DEFINER RPC warnings remain. These functions are intentional server-checked workflows for quota, save/track, employer registration/terms, candidate search, and AI search; review each contract rather than revoking all execution.
- Leaked-password protection is disabled and should be enabled in Supabase Auth settings, followed by signup/reset testing.
- 44 indexes are currently reported unused, and 3 tables have multiple permissive policies. Low traffic and recently added tables make blanket index deletion or policy consolidation unsafe without query/policy-specific review.
- Supabase health lints returned no health findings.

## Release gates still required

1. Keep the successful web and Deno checks green after any further source changes.
2. Complete Android debug APK/AAB and iOS simulator builds; signed store artifacts still require signing credentials.
3. Verify the latest Vercel preview in an authenticated browser, including Arabic/English switching, job pagination, per-card AI button behavior, and mobile layout.
4. Deploy only the reviewed Edge Function source changes after checks pass, then recheck Supabase logs.
5. Merge the integration PR into `release-readiness`, and promote to production only after live search and account/AI workflows pass.
6. Keep database policy/index cleanup separate from this UI/backend release so no user access or records are affected.

## Latest CI follow-up

- GitHub Actions run #14 completed successfully: web syntax/policy/PWA checks and Deno type checks for all 13 Edge Functions passed.
- Android debug build in the first current-head mobile run failed while Maven Central returned HTTP 429 for dependency downloads; project preparation and web validation had already passed. This is a repository rate-limit failure, not an application compile diagnostic.
- The mobile workflow now limits Gradle parallel downloads and retries APK/AAB builds up to three times with backoff. The rerun is pending.
- iOS simulator build was still running when this note was written. Signed IPA/AAB jobs remain skipped until signing credentials are configured.

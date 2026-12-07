# Global Career AI — Monetization and Access Model

Updated: 2026-12-07
Repository: `ehab3333/Global-career-Ai`
Production site: https://global-career-ai.vercel.app/
Supabase project: `wnmyermxwujdgfqmlngx`
Vercel project: `global-career-ai`

## Product rules

### Candidates

Free:
- Create an account and maintain a career profile.
- Search and browse global public and employer-posted jobs without a search quota.
- Open job details and apply through the employer's application flow or original application URL.
- Build, edit, upload/parse locally, review and export a CV without AI. Original uploaded CV files are not stored by the platform.
- Receive a notification that a verified employer is interested.

Subscription-gated:
- See the verified company name and vacancy title in the interest inbox for free.
- Use an active candidate subscription to view the detailed invitation message and accept/open the protected contact request.
- AI career tools remain subscription-gated and retain explicit per-service consent plus confirmed-profile requirements.

The candidate must be able to decline an invitation without paying. A paid entitlement must never force a candidate to share contact details or a CV; disclosure still requires the candidate's explicit action/consent.

### Employers

Free:
- Create an employer account and register a company.
- Complete company verification and mandatory company declaration.
- Create, edit and manage job drafts/listings; submit verified listings for moderation and publication.
- Receive and manage applications to their own published jobs.
- Search for opted-in candidates and see only an anonymized, limited preview.

Subscription-gated:
- Open a candidate's full CV/profile and contact details, including details beyond the anonymized preview.
- Access protected candidate contact details only where the candidate has separately consented and platform privacy rules permit it.

An employer subscription must not be required merely to register, publish/manage vacancies, receive applications, search for opted-in candidates, send consent requests, or perform ordinary company administration. Company verification, anti-fraud rules, moderation and tenant isolation remain mandatory regardless of payment.

## Ads

- Non-subscribed users may see clearly identified, non-obstructive ad placements.
- Active subscribers should not see ads.
- Never use forced pop-ups, timed interstitials, auto-refresh, or an ad gate that blocks search results or application actions.
- AdSense remains disabled until the required consent-management configuration and publisher approval are complete. Ad placement and consent must comply with Google's current policies.

## Billing provider handoff

The production code currently contains Stripe candidate/employer checkout and billing-portal functions plus a Stripe webhook. The user has registered for Paymob and is awaiting account confirmation. Do not assume Paymob credentials, integration IDs, HMAC secret, iframe ID, or webhook configuration. Do not enable a Paymob payment path or replace the existing Stripe path until the user supplies the confirmed Paymob configuration through a secure secret-entry workflow.

Required Paymob integration boundaries:
- Server-side checkout/session creation only; never expose secret API keys in the browser.
- Verify Paymob webhook/HMAC signatures against the raw request payload.
- Idempotently process provider events and reconcile candidate and employer entitlements in the database.
- Verify the resulting entitlement server-side on every protected action.
- Store provider-neutral customer/subscription/payment references where practical; preserve provider event audit and retry safety.
- Do not grant access based on a browser success redirect or a client-supplied payment status.

The existing 30-day introductory-trial rules must be preserved unless explicitly changed: candidate monthly first-subscription trial and employer first-eligible monthly trial are currently represented in the existing billing implementation. Confirm provider support and final commercial terms before activating a replacement provider.

## Canonical architecture boundaries

1. `index.html`: current static frontend and browser orchestration.
2. `smooth-endpoint` + `public.search_jobs_unified`: single canonical public free-job search path.
3. Employer portal RPCs/tables: company tenancy, verification, job moderation, applications and candidate discovery.
4. Candidate privacy/contact flow: opt-in visibility, anonymized discovery, candidate-controlled consent and protected identity disclosure.
5. Billing provider adapter + webhook: provider communication, verified payment events and entitlement reconciliation.
6. Server-side entitlement checks: one authoritative policy for candidate and employer paid features.
7. Vercel: static frontend deployment from GitHub `main`; Supabase: auth, database, RLS, RPCs and Edge Functions.

Do not create a second job-search endpoint or parallel entitlement implementation. Keep UI visibility consistent with server-side authorization; hiding a button is never a security boundary.

## Audit findings recorded before implementation

- Candidate checkout Edge Function exists, but the current frontend does not yet expose a candidate subscription checkout/management entry point; this remains pending Paymob account confirmation.
- Employer checkout and portal Edge Functions exist.
- `employer-job-submit` and `public.submit_employer_job_for_review` currently enforce an active employer subscription before job submission; this conflicts with the new free employer job-posting rule.
- `public.search_employer_candidates` currently requires an active employer subscription; it must be changed to return a safe anonymized preview for verified employers without payment, with a separate paid full-profile disclosure path.
- Candidate invitation UI currently hides employer identity and offers accept/decline without a paid identity-unlock flow.
- Employer application UI currently reads `profile_snapshot` directly; full-profile access must be moved behind a server-side entitlement and consent check before employer subscriptions are limited to full CV/contact access.
- Production has a migration-history gap: Supabase reports 32 applied migrations, while the repository currently has only one migration SQL file. Do not run `db push`, reset production, or invent a baseline. Recover migration sources or establish a reviewed schema baseline before using migration-history operations.
- Current Stripe functions and secrets must be preserved until Paymob is confirmed and tested end-to-end.

## Cleanup rule

Only remove a file, function, table, index, policy or scheduled task after checking all call sites, foreign keys, RLS policies, triggers, cron jobs, deployment references and audit requirements. Preserve historical/audit records. Prefer eliminating duplicate network requests and unused client-side code before any destructive database cleanup.

## Implementation status

- This document records the requested commercial model and verified architecture findings.
- One confirmed frontend redundancy is being removed: the duplicate Supabase JS CDN script include. The jsDelivr include remains the single browser client library source.
- Database entitlements, employer job-posting rules, candidate disclosure, employer CV access, ad rendering and Paymob integration still require coordinated server/frontend changes and end-to-end verification; they are not considered complete merely because the policy is documented.


## Additional production hardening

- Application RLS policies were consolidated by table/action, and authenticated application updates were restricted to status fields only.
- Direct access to the full application CV snapshot remains blocked; full access is only through the paid, consent-aware RPCs described above.
- Paymob checkout and webhook are still pending account confirmation and secure credentials.

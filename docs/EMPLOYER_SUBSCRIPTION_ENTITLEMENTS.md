# Employer subscription entitlement design

Status: design only; not deployed and not applied to the live database.

## Findings from the live schema review (2026-12-04)

- Employer tenancy already exists through `employer_organizations`, `employer_members`, and `employer_jobs`.
- Membership roles and active membership are checked by existing RLS policies.
- Organization verification is required by the draft-job insert policy.
- Existing job update policy checks creator, draft state, and active membership, but does not check organization verification or a paid entitlement.
- The current employer job select policy permits active members to read their organization's jobs. This is reasonable for tenant workspace visibility, but must not be mistaken for public job visibility.
- No organization-level subscription table or entitlement function exists.
- The user-level `subscriptions` table is not a safe substitute for organization billing: one person's subscription does not define which company owns the service entitlement or who can administer it.

## Recommended model

Create an organization-scoped billing record in a private schema, not directly writable by browser clients. Suggested fields:

- `organization_id` (unique FK to employer_organizations)
- `provider` (Stripe or future provider)
- `provider_customer_id`
- `provider_subscription_id` (unique)
- `provider_price_id`
- `plan_code`
- `status`
- `trial_start`, `trial_end`
- `current_period_start`, `current_period_end`
- `cancel_at_period_end`
- `last_provider_event_created`
- `created_at`, `updated_at`

Keep provider event idempotency records in a private schema. Only the verified payment webhook/service role may mutate billing state.

## Entitlement rules

- An organization may register and complete verification before paying, but paid recruitment actions remain locked.
- Paid actions include publishing/activating vacancies, viewing or contacting candidate leads, and other employer recruitment services selected for the plan.
- Read-only access to the organization's own drafts, billing status, and declaration records remains available to its active members.
- The entitlement is checked server-side on every paid operation; never trust a frontend flag or a user-supplied organization ID alone.
- Resolve the organization from the authenticated user's active membership and verify the requested role (owner/admin or narrower role as appropriate).
- Require verified organization status and a subscription status of active/trialing with a valid future period end. If the billing lookup fails, fail closed for paid actions.
- The first employer subscription can receive the agreed 30-day trial only after payment method and cancellation/renewal behavior are confirmed.
- A subscription belongs to the organization, not to the individual member who initiated checkout. Owners/admins manage it; ordinary members cannot change billing.
- Handle webhook replay, out-of-order events, payment failure, cancellation at period end, immediate cancellation, refunds, and subscription replacement.

## Current enforcement gap confirmed by live RLS review

- The browser currently inserts employer job records as `draft`, then directly updates the row to `pending_review` when the employer submits it.
- The live insert policy checks active membership and verified organization status, but does not check a paid organization entitlement.
- The live update policy allows a creator's draft to become `pending_review` with active membership, but does not re-check that the organization remains verified and does not check a paid entitlement.
- Therefore a frontend-only subscription lock would be bypassable through the Data API. Before employer billing launches, block direct browser transitions into paid states and route submission/publishing/contact actions through a server-side entitlement check. Keep draft creation/read-only workspace operations separate if they remain free.
- Re-check organization verification on every paid operation, not only at initial job insertion.

## Branch implementation prepared (not deployed)

- `create-employer-checkout-session` accepts only an organization ID and monthly/annual plan; the Stripe price ID is selected server-side from `STRIPE_EMPLOYER_PRICE_MONTHLY` or `STRIPE_EMPLOYER_PRICE_ANNUAL`.
- `create-employer-billing-portal` opens the Stripe portal only for an active owner/admin member of the verified organization and its mapped Stripe customer.
- `stripe-webhook` now has a separate organization-subscription path using `subscription_data.metadata.organization_id`, dedicated employer price IDs, event ordering, and idempotent event records.
- `employer-job-submit` authenticates the user JWT and calls the service-role-only `submit_employer_job_for_review` RPC. The RPC rechecks active owner/admin membership, company verification, current declaration acceptance, and active organization entitlement.
- The browser employer workspace now includes monthly/annual checkout and existing-subscription management controls. Direct browser transition from draft to pending review is removed.
- These flows depend on the SQL proposals under `docs/sql-proposals/`; they are not operational until the proposal is reviewed, added as a new forward migration after the recovered 24-migration history, applied, and tested. Required deployment variables include `STRIPE_EMPLOYER_PRICE_MONTHLY` and `STRIPE_EMPLOYER_PRICE_ANNUAL`.

## Required tests before release

1. Non-member cannot read or mutate any organization resources.
2. Active member can read permitted workspace data only.
3. Unverified organization cannot publish jobs.
4. Verified organization without active/trialing paid entitlement cannot perform paid actions.
5. Valid trial/paid organization can perform plan-allowed actions.
6. Expired, canceled, unpaid, or suspended organization is denied immediately after authoritative state update.
7. Member cannot attach another organization's subscription or change the billing owner.
8. Webhook signature, replay, duplicate event, and out-of-order event tests pass.
9. Billing state and audit trail are visible only to authorized company owners/admins and trusted server processes.

## Migration and deployment gate

All 24 original applied migration files have been recovered and verified byte-for-byte against the database's stored migration statements. A clean replay on a disposable database is still outstanding. Do not add the employer billing proposal to the historical migration sequence; add it as a separately reviewed forward migration only after replay and schema comparison. Rehearse the combined migration set before production.


## Additional release-gate review (2026-12-04)

- Confirmed against the live database that `private` exists and the employer tables/columns referenced by this proposal exist.
- The live `employer_terms_acceptances` table currently contains zero rows. No existing employer should be grandfathered into paid actions without an explicit current acceptance.
- The branch frontend checks declaration version `2026-12-03-v1`, and the submission RPC checks the same version. The checkout/billing context RPC must also enforce this declaration server-side; the SQL proposal now includes that check.
- The privileged RPC guard now checks the JWT role claim for `service_role` rather than relying on the deprecated `auth.role()` helper.
- **Trial concurrency remains a release blocker:** the current checkout handler decides trial eligibility from the existence of a subscription row, but that row is normally written only after Stripe sends a subscription webhook. Two owner/admin requests can therefore create separate checkout sessions before either webhook is processed. Add a database-backed, atomic one-time trial reservation/claim with expiry and reconciliation before enabling monthly trials. A frontend button-disable or a random Stripe idempotency key is not sufficient across tabs or multiple company admins.
- The live `employer_jobs` update policy still permits `draft` to `pending_review` through the Data API. The replacement policy and server submission RPC remain unapplied until the coordinated Edge Function + frontend rollout is ready.

- The live `private` schema intentionally has no `USAGE` grant for `service_role` or `authenticated`. The proposal now keeps employer billing tables and the entitlement helper inaccessible to API roles; only the owner-controlled SECURITY DEFINER RPCs expose the narrow required operations. The Stripe webhook's direct database connection remains server-side.


## Atomic one-time monthly trial reservation (branch implementation)

- Added a private organization-keyed trial-claim table and service-role-only acquire/release RPCs to the SQL proposal.
- The monthly checkout Edge Function now atomically reserves the organization's only trial before creating a Stripe session; annual plans never reserve or receive a trial.
- Stripe Checkout sessions are configured to expire after 31 minutes (approximately 30 minutes, with a one-minute API-arrival safety buffer); the database reservation lease is 24 hours as a recovery backstop. A definitive Stripe 4xx rejection releases the reservation. Network timeouts, malformed success responses, and Stripe 5xx responses retain the lease because the session-creation outcome may be ambiguous.
- The trial claim ID is attached to signed Stripe subscription metadata. The webhook consumes the matching claim transactionally and rejects a trial subscription whose claim does not match the organization.
- These are branch/source changes only. The SQL remains a proposal; no production schema, Stripe configuration, checkout or webhook deployment was changed.

- Reservation recovery was tightened: the database claim lease is 24 hours, Stripe Checkout expires after 30 minutes, and signed `checkout.session.completed` / `checkout.session.expired` events consume or release the claim. The subscription webhook independently validates and consumes the matching claim, with Stripe event idempotency preserved.
- Static source review confirms the reservation occurs before the Stripe API call, annual plans do not receive a trial, ambiguous network outcomes retain the reservation, and API roles have no direct access to the private claim table.

- Stripe Dashboard webhook configuration must subscribe to `checkout.session.completed` and `checkout.session.expired` in addition to the existing subscription lifecycle events; otherwise abandoned trial reservations are reclaimed only by the 24-hour lease. This event configuration has not been changed in production.
- CI run #114 was cancelled before jobs were created/started. Do not count it as a passing build; the previous complete pass remains run #109 (3/3).


## CI reliability adjustment (2026-12-04)

- The mobile validation workflow previously used `cancel-in-progress: true` for all updates to the same PR. Rapid commits therefore canceled Android/iOS build steps even after setup and Capacitor sync succeeded.
- The workflow now queues newer commits instead of canceling an in-progress mobile build (`cancel-in-progress: false`). A complete Android/iOS build on the updated head is still pending; do not count canceled runs as passing.


## Checkout session-to-trial claim binding

- After Stripe returns a valid Checkout Session, the Edge Function attaches its session ID to the reserved organization trial claim through a service-role-only RPC.
- Signed `checkout.session.completed` and `checkout.session.expired` events reconcile only the matching session ID (or attach it when the response-to-database step was interrupted). This prevents a different session carrying stale or mismatched metadata from consuming or releasing a claim.
- If Stripe created a session but the attachment RPC fails, the endpoint does not release the claim; it returns a reconciliation-pending error and relies on the signed lifecycle webhook / lease recovery.

- Session attachment is idempotent for both reserved and already-consumed claims, covering the race where Stripe's signed completion webhook arrives before the checkout endpoint finishes its post-response database update.

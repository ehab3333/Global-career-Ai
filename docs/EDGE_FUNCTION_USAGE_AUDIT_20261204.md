# Supabase Edge Function Usage Audit — 2026-12-04

**Project:** `wnmyermxwujdgfqmlngx`  
**Window:** latest 24 hours available in Supabase unified function logs  
**Purpose:** identify dormant/demo endpoints before considering cleanup.

## Observed request volume

| Edge Function | Calls | Last observed | Interpretation |
|---|---:|---|---|
| `job-report-review` | 848 | 20:50 UTC | Active scheduled link/moderation work; logs show `pg_net` caller. Keep. |
| `employer-admin-review` | 248 | 20:17 UTC | Active employer-admin workflow. Keep. |
| `smooth-endpoint` | 221 | 20:17 UTC | Active job search endpoint. Keep. |
| `admin-management` | 211 | 20:17 UTC | Active admin workflow. Keep. |
| `create-employer-checkout-session` | 6 | 13:49 UTC | Active employer billing flow. Keep. |
| `ai-career-tools` | 4 | 11:42 UTC | Active AI workflow. Keep. |
| `create-employer-billing-portal` | 3 | 13:49 UTC | Active employer billing portal. Keep. |
| `stripe-webhook` | 2 | 09:56 UTC | Active Stripe webhook. Keep. |
| `employer-job-submit` | 1 | 09:56 UTC | Active employer job submission. Keep. |

## No calls observed in this 24-hour window

- `hyper-handler`
- `ai-job-match`
- `create-billing-portal`
- `create-checkout-session`

A missing 24-hour log entry is not proof that an endpoint has no historical or external consumers.

### Review disposition

- **`hyper-handler`:** strongest cleanup candidate. Its checked-in source is the generic Supabase starter/demo endpoint that returns a greeting, and no reference to it was found in the canonical frontend. Keep it deployed until a wider historical/external-consumer check and explicit removal approval are complete.
- **`ai-job-match`:** no direct canonical frontend invocation or recent log entry was found. Preserve for now because its subscription-aware matching/indexing implementation may be a planned backend capability; confirm the product decision before removal.
- **`create-billing-portal` and `create-checkout-session`:** no recent calls or canonical frontend references were found. Preserve because these are the candidate-user subscription lifecycle endpoints and may be intentionally dormant until normal-user billing is activated.
- Employer billing endpoints are separate from candidate billing endpoints. Do not combine them merely because their names are similar; their entitlement, organization and Stripe flows differ.
- `stripe-webhook` must remain separate from authenticated browser endpoints because Stripe authenticates via signed webhook payloads rather than a Supabase user JWT.

## Cleanup rule

No production Edge Function was deleted or redeployed as part of this audit. Before removing any endpoint, verify its invocation history, scheduled jobs, external webhook/API consumers, database triggers and product requirements. Remove its repository source and deployed endpoint together in a controlled change only after that review.

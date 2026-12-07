# Global Career AI

**Your Career. Your World.**

Production website: https://global-career-ai.vercel.app/

## Canonical project documentation

- [Project Source of Truth](docs/PROJECT_SOURCE_OF_TRUTH.md) — the current frontend/backend entry points, Edge Function responsibilities, search contract, and intentional retention/removal decisions.
- [Monetization Access Model](docs/MONETIZATION_ACCESS_MODEL.md) — approved free/paid boundaries for candidates and employers, ads, billing-provider handoff, and enforcement requirements.
- [Production Architecture Audit](docs/PRODUCTION_ARCHITECTURE_AUDIT_2026-12-06.md) — current architecture and validation status.
- [Supabase Production Sync Inventory](SUPABASE_PRODUCTION_SYNC.md) — deployed Edge Function versions, source parity, and migration-history status.

## Runtime entry points

- Website: `index.html`
- Public job search: `supabase/functions/smooth-endpoint/index.ts`
- AI career tools: `supabase/functions/ai-career-tools/index.ts`
- Advanced semantic matching: `supabase/functions/ai-job-match/index.ts`

Do not create parallel job-search endpoints or stored-job readers. Keep public browsing free; enforce save/track quotas and AI subscription/consent checks on the server.

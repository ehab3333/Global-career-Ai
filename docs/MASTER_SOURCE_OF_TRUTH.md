# Global Career AI — Master Source of Truth

**Status:** Canonical architecture baseline  
**Repository:** `ehab3333/Global-career-Ai`  
**Supabase project:** `wnmyermxwujdgfqmlngx`  
**Vercel project:** `global-career-ai`

## 1. One product, one deployment project

The current inventory identifies one Vercel project. The product has multiple delivery shells, not separate independent web applications:

- Public web application: Vercel static site.
- PWA: the same web application plus manifest and service worker.
- Android and iOS: Capacitor shells generated from the same web source.
- Desktop: Electron shell loading the canonical production web URL.

All UI and business-logic changes must originate in the canonical web source. Generated mobile output is disposable build output, not an editable source.

## 2. Canonical frontend files

| Responsibility | Only runtime source |
|---|---|
| Page structure, semantic markup, forms and section IDs | `index.html` |
| Shared site styles and responsive rules | `assets/css/app.css` |
| Static language dictionaries and translation additions | `assets/js/translations-data.js` |
| Translation engine, persistence, direction and dynamic DOM translation | `assets/js/translations.js` |
| Application logic, API calls, state and AI interactions | `assets/js/app.js` |
| Theme and section navigation | `assets/js/theme.js` |
| PWA install prompt and service-worker registration | `assets/js/install.js` |
| Offline shell and cache policy | `sw.js` |
| PWA metadata | `manifest.webmanifest` |

Runtime CSS and application JavaScript are external, cacheable assets. Static translation data is separated from the translation engine and core application logic. The runtime HTML must not grow new inline CSS or duplicate application scripts. The small conditional Supabase SDK fallback is retained so the second CDN is requested only if the primary CDN fails.

## 3. Mobile and desktop

- `scripts/prepare-mobile.mjs` copies the canonical HTML, CSS, JavaScript, legal pages, PWA files and icons into generated `www/`.
- `www/` is generated and ignored by Git. Never edit it directly.
- Capacitor Android/iOS projects consume that generated bundle.
- `desktop/main.cjs` remains a thin, sandboxed Electron wrapper around the production web application. It must not contain a second copy of application logic.

Any new static asset required by the web app must also be copied by `mobile:prepare` and included in the mobile/release workflow path filters.

## 4. Supabase backend

The active project currently exposes 13 Edge Functions. Their canonical source files are the matching entrypoints under `supabase/functions/`:

`admin-management`, `ai-career-tools`, `ai-job-match`, `create-billing-portal`, `create-checkout-session`, `create-employer-billing-portal`, `create-employer-checkout-session`, `employer-admin-review`, `employer-job-submit`, `hyper-handler`, `job-report-review`, `smooth-endpoint`, and `stripe-webhook`.

Each function is a separate security and deployment boundary. Similar names do not make their responsibilities interchangeable. Do not merge billing, webhook, admin, job moderation, search, or AI endpoints into a single handler merely to reduce file count.

### Deployed snapshots

`supabase/deployed-snapshots/` contains historical deployment snapshots for audit and recovery only. These are not runtime sources and must never be deployed in place of `supabase/functions/<name>/index.ts`.

At the baseline review, 12 of the 13 deployed function sources matched the canonical branch byte-for-byte. `ai-career-tools` differed: the live v55 source still had over-escaped interview-section parsing regular expressions while the repository source had the corrected expressions. The repository fix must pass Deno type checks and runtime regression tests before deploying it.

### Database migrations

- Existing applied migrations are immutable history. Never merge several old migrations into one, rename them, or delete them to make the folder shorter.
- New schema changes use new forward-only migration files after a reviewed database comparison.
- `docs/sql-proposals/` contains proposals, not automatically approved or applied migrations.
- Do not reset user data, subscription state, AI quotas, or migration history as part of source cleanup.

## 5. Historical and duplicate files

- Numbered/alternate root index pages are not valid application entrypoints. Keep exactly one root app page: `index.html`.
- The old root `test` page was an earlier standalone prototype and is removed from the canonical branch after checking that no build or runtime configuration references it. Its Git history remains available.
- The old source integration audit is retained under `docs/archive/` and marked historical; it must not be treated as a current runtime inventory.
- Legal drafts and audit records are documentation, not alternate live application pages.
- Do not delete deployed snapshots, migration history, or legal records solely because their contents look similar.

## 6. Branch and release discipline

The repository has multiple open, overlapping pull requests and the production branch is behind the integrated application source. The canonical integration branch is the starting point for future work; it is not automatically production-approved.

- Do not merge the older mobile, UI, readiness and project-completion PRs independently in arbitrary order.
- Reconcile the integration branch with `main` using a reviewed merge/rebase plan before release.
- Vercel production remains controlled by `main`; preview validation must not change the production alias.
- Supabase deployments, database migrations, Stripe settings and production Vercel promotion remain separate controlled operations.

## 7. Quality gates

Before a source change is accepted:

1. `npm run test:web` validates canonical HTML, CSS, JavaScript, unique IDs/functions and required AI/consent controls.
2. The PWA manifest parses and `node --check sw.js` passes.
3. `mobile:prepare` creates a complete `www/` bundle including assets.
4. Deno type-check passes for every active Edge Function.
5. Relevant functional tests cover search, pagination, account flows, language switching, AI consent, subscription entitlements, AI quota reservation/finalization, employer controls and mobile navigation.
6. A Vercel preview and authenticated end-to-end tests pass before any production promotion.

## 8. Edge Function usage and cleanup decisions

See [EDGE_FUNCTION_USAGE_AUDIT_20261204.md](EDGE_FUNCTION_USAGE_AUDIT_20261204.md) for the last-24-hour usage inventory. It identifies a generic demo endpoint and three dormant candidate endpoints. None were removed because a 24-hour absence does not prove there are no external or historical consumers.

## 9. Known follow-up items from the baseline audit

- Generate and commit a package lockfile so CI/mobile builds use reproducible dependency resolution.
- Verify the deployed `ai-career-tools` source after the regex correction is deployed.
- Run the full authenticated search and AI regression suite; source-level checks are not runtime proof.
- Review the large frontend application module for further safe, responsibility-based module boundaries. Do not split it by arbitrary line ranges or duplicate business logic.


## 8. Job search engine source of truth

The public search pipeline, source registry, subscriber-only semantic matcher, current inventory snapshot, confirmed search inconsistencies, and approved improvement sequence are documented in [JOB_SEARCH_ENGINE_AUDIT_20261204.md](JOB_SEARCH_ENGINE_AUDIT_20261204.md). Keep `smooth-endpoint` as the single public search entrypoint unless a reviewed architecture change explicitly replaces it. Keep `ai-job-match` as a separate subscriber-only semantic capability; do not create a competing public search path. Any new provider must use the `job_sources` registry and shared normalization, eligibility, ranking, deduplication, and provenance rules.

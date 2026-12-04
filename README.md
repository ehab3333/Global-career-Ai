# Global Career AI

**Your Career. Your World.**

Global Career AI is one global career platform delivered through a canonical web application, with PWA, Android, iOS and desktop shells.

## Canonical source map

Read [docs/MASTER_SOURCE_OF_TRUTH.md](docs/MASTER_SOURCE_OF_TRUTH.md) before changing application code.

- Page structure: `index.html`
- Shared styles: `assets/css/app.css`
- Translation dictionaries: `assets/js/translations-data.js`
- Translation engine and language persistence: `assets/js/translations.js`
- Frontend business logic and AI interactions: `assets/js/app.js`
- Theme and section navigation: `assets/js/theme.js`
- PWA install and service-worker registration: `assets/js/install.js`
- Supabase runtime functions: one `supabase/functions/<name>/index.ts` per active function
- Database history: immutable files in `supabase/migrations/`
- Android/iOS web bundle: generated from the canonical web source into `www/`; never edit `www/` directly
- Desktop shell: `desktop/main.cjs`, loading the canonical production web application

## Validation

```bash
npm install
npm run test:web
npm run mobile:prepare
```

The release workflow also validates the PWA manifest, service worker and every Supabase Edge Function entrypoint with Deno.

## Change policy

Do not create parallel `index-v2.html`, numbered copies, backup runtime functions or independently edited mobile web bundles. Change the canonical files above, run validation and test a preview before production release.

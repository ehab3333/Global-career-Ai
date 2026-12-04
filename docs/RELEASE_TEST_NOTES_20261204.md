# Release test notes — 2026-12-04

## Web smoke checks

All returned HTTP 200 from the currently deployed site:

- `/`
- `/privacy.html`
- `/terms.html`
- `/about.html`
- `/contact.html`
- `/ads.txt`
- `/robots.txt`
- `/sitemap.xml`

## Public job-search API checks

Direct guest requests to the production `smooth-endpoint` returned HTTP 200 and `success: true`:

| Keyword | Country / mode | Results | Warnings |
|---|---|---:|---:|
| Software Engineer | Germany | 43 | 0 |
| Accountant | Egypt | 12 | 0 |
| Software Engineer | Remote | 109 | 0 |

The checks used public guest access and did not sign in as a user, change any account quota, or test private account entitlements.

## PWA and mobile preparation

- Inline JavaScript syntax validation: passed (3 inline blocks).
- PWA manifest JSON validation: passed.
- Service-worker JavaScript syntax validation: passed.
- PNG app icon dimensions: 192×192, 512×512 and 180×180; passed.
- Capacitor 9 Android platform generation: passed.
- Capacitor 9 iOS platform generation: passed.
- Capacitor web asset sync to both native platforms: passed.
- Both preview and production deployments served the root page, manifest, service worker, offline fallback and all three PNG icons with HTTP 200 and expected content types.

The service worker is deliberately limited to the public app shell and static icons. Supabase authentication, REST and Edge Function requests are not cached.

## Not yet verified / release blockers

- No physical Android or iPhone device/browser automation was available in this build environment. The install prompts and WebView runtime still need device testing.
- Android APK/AAB was not compiled because this environment has no Java/JDK or Android SDK tools.
- iOS archive was not compiled because Xcode is unavailable on this Linux environment.
- Store signing, store disclosures, screenshots, review and publication have not been completed.
- Authenticated sign-in, password reset, passkeys, private workspace, employer flows, subscription entitlements and CV file parsing were not re-tested as part of this PWA/mobile preparation.

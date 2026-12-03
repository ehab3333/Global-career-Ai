# Global Career AI — Mobile App Foundation

This repository serves the web product from one canonical root file: `index.html`.
The obsolete `index-v2.html` and `index (3).html` copies have been removed. The mobile
shell uses Capacitor and copies the canonical page into generated `www/index.html` at
build time; never maintain or edit a second product UI.

## Current architecture

- Web source of truth: `index.html`
- Generated Capacitor web bundle: `www/` (generated from root `index.html`; do not edit directly)
- Build guard: `mobile:prepare` fails if another root `index*.html` file is added
- Native app ID: `com.globalcareerai.app`
- Display name: `Global Career AI`
- Backend: the existing Supabase project and Edge Functions

## Requirements

- Node.js 24 or newer (required by the current Capacitor 9 setup)
- Android Studio for Android builds
- macOS with Xcode for iOS builds and App Store submission

## Prepare and synchronize

```bash
npm install
npm run mobile:prepare
npx cap add android
npx cap add ios
npm run mobile:sync
```

After native platforms have been added:

```bash
npm run android:open
npm run ios:open
```

iOS builds and App Store uploads require macOS/Xcode. Android release builds require
Android Studio/Android SDK and a properly protected signing key.

## Important release work still required

1. Test authentication, redirects, password reset, passkeys and file parsing inside
   native WebViews on physical Android and iOS devices.
2. Add native push notifications and test their permission flows.
3. Add platform-aware deep links and app lifecycle handling.
4. Review third-party sign-in and external links for native compatibility.
5. Configure store privacy disclosures, screenshots, icons, age rating and review notes.
6. Implement the appropriate in-app purchase rules before selling digital subscriptions
   inside either store. Do not assume website checkout is permitted in every storefront.
7. Complete accessibility, performance, security and store-policy review.

The first mobile foundation does not claim store readiness. It establishes a repeatable
build path while keeping the existing website unchanged.

# Global Career AI — Web, PWA, Android and iOS

The product has one canonical interface: the root `index.html`. The web site and installable PWA use it directly; Capacitor packages the same page for Android and iOS. Do not maintain separate product UIs.

## Web and installable PWA

- Production URL: https://global-career-ai.vercel.app/
- PWA manifest: `manifest.webmanifest`
- Service worker: `sw.js`
- Offline fallback: `offline.html`
- App icons: `icons/`
- Install is available from the site's Install control. Android browsers may show the native install prompt. On iPhone/iPad, open the site in Safari, tap Share, then Add to Home Screen.
- The service worker caches only the public app shell, manifest and icons. It never caches Supabase authentication, REST, Edge Function requests or private account data. Live job search and account features still require internet access.

## Native app foundation

- App ID: `com.globalcareerai.app`
- App name: `Global Career AI`
- Capacitor: 9
- Web source: `index.html`
- Generated mobile bundle: `www/` (do not edit directly)
- Backend: existing Supabase project and Edge Functions

## Prepare native platforms

Requirements: Node.js 24+, Android Studio/Android SDK for Android, and macOS with Xcode for iOS.

```bash
npm install
npm run mobile:init   # generates Android/iOS projects if missing, then syncs
npm run test:web
npm run mobile:sync   # repeat after changing index.html
npx cap doctor
```

Open the projects:

```bash
npm run android:open
npm run ios:open
```

Build Android debug APK from Android Studio or run `cd android && ./gradlew assembleDebug` on a machine with a configured JDK and Android SDK. Configure a protected signing key before a release AAB. Build iOS in Xcode on macOS with a valid Apple signing team and provisioning profile.

## Release validation still required on physical devices

1. Test signup/sign-in, password reset, session restoration, passkeys and deep links.
2. Test search, pagination, job links, save/tracker entitlements and employer portal flows.
3. Test local PDF/DOCX parsing and CV export; confirm uploaded CV files are not sent to the server.
4. Test keyboard/safe areas, external links, app lifecycle and accessibility.
5. Add and test native push notifications only if they are required and consented to.
6. Complete store privacy disclosures, screenshots, age rating, review notes and digital-subscription payment policy review.

## Current preparation status

- Web JavaScript syntax validation: passed.
- PWA manifest, service worker syntax and icon dimensions: passed.
- Capacitor Android and iOS project generation: passed.
- Capacitor asset sync to both platforms: passed.
- Live website pages and public job-search API smoke test: passed (see release test notes).
- Signed Android APK/AAB and iOS archive: not built in this Linux environment because Android JDK/SDK and macOS/Xcode are unavailable here. Store submission is not performed.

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


## Cloud builds (no local Android SDK or Mac required)

The repository includes `.github/workflows/mobile-build.yml`. It builds on GitHub-hosted runners:

- Android: a debug APK (installable for device testing) and an unsigned release AAB.
- iOS: an unsigned iOS Simulator app for build validation. This is not an IPA and cannot be installed on a physical iPhone.
- Artifacts are retained for 14 days. Open the repository's **Actions** tab, choose **Mobile cloud builds**, and open the latest run to download its artifacts.

The workflow runs automatically when mobile-related files are pushed to `project-completion` or `main`, and can also be started manually with **Run workflow**.

### Release signing prerequisites

A Play Store-ready AAB requires a persistent Android upload keystore. Add these GitHub Actions repository secrets only after creating and securely backing up your own keystore:

- `ANDROID_KEYSTORE_BASE64`: base64-encoded keystore file
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

A distributable iPhone IPA requires an Apple Developer account, an Apple Distribution certificate exported as a password-protected `.p12`, and an App Store provisioning profile for `com.globalcareerai.app`. Add these repository secrets:

- `APPLE_CERTIFICATE_BASE64`
- `APPLE_CERTIFICATE_PASSWORD`
- `APPLE_PROVISIONING_PROFILE_BASE64`
- `APPLE_TEAM_ID`
- `APPLE_KEYCHAIN_PASSWORD`

Never commit certificates, provisioning profiles, keystores, passwords, or private keys to the repository or send them in chat. Without the corresponding signing secrets, the workflow intentionally skips signed store-release artifacts; it does not create throwaway signing keys that would prevent future app updates.

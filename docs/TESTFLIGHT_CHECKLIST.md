# Sparzi Mobile — TestFlight & Google Play Readiness Checklist

This repository is pre-configured for **iOS TestFlight** and **Android Internal Testing** using **Expo EAS Build & Submit** (no Mac required).

## Already Prepared in Repo
- `assets/icon.png` — `1024×1024` opaque RGB PNG (meets Apple & Google Play icon requirements).
- `eas.json` — `development`, `preview` (Android APK + iOS ad-hoc), and `production` (`autoIncrement: true`) build profiles.
- `app.json` — configured for `v5.19.0-beta.1` (`com.sparzi.mobile.v2`, `buildNumber: "4"`, `versionCode: 4`):
  - `ios.infoPlist`: `ITSAppUsesNonExemptEncryption: false` + Camera, Photo Library, and Microphone usage descriptions.
  - `ios.privacyManifests`: `NSPrivacyTracking: false`, non-tracking `NSPrivacyCollectedDataTypes` aligned with Supabase schema.
  - `android.permissions`: Camera, `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `RECORD_AUDIO`, `POST_NOTIFICATIONS` (zero Ad ID).
- **Supabase Backend (`main`):**
  - Migrations `0001_initial_schema.sql`, `0002_admin_monitoring.sql`, `0003_cloud_sync_and_storage.sql`.
  - Permanent account deletion Edge Function: `supabase/functions/delete-account/index.ts`.
- **Live Legal & Store Docs (`gh-pages` + `docs/`):**
  - `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html` (`#privacy`, `#terms`, `#guidelines`, `#delete-account`, `#support`).
  - [`docs/PRIVACY_POLICY.md`](./PRIVACY_POLICY.md), [`docs/TERMS_OF_SERVICE.md`](./TERMS_OF_SERVICE.md), [`docs/STORE_LISTING_METADATA.md`](./STORE_LISTING_METADATA.md).

## Before Your First Store Build
1. **Run Supabase Migrations & Function:**
   - Run `0001`, `0002`, and `0003` in Supabase SQL Editor.
   - Deploy permanent deletion: `supabase functions deploy delete-account`.
   - Before public launch, switch handle-only beta login to real email verification and turn **Confirm email** back **ON** in Supabase Auth.
2. **Developer Accounts:**
   - **Apple Developer Program** (\$99/year) for TestFlight & App Store.
   - **Google Play Console** (\$25 one-time) for Android Internal/Closed Testing & Play Store.
   - **Free Expo account** at https://expo.dev.
3. **Sync UI parity check:**
   - Confirm the React Native app in `src/` matches the features you want native testers to see from the live PWA (`preview.html` `v5.19.0-beta.1`).
4. **Set live EAS Secrets** (public anon key only — **never** `service_role`):
   ```bash
   eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://xmgtvxfbkjvwvbkvlhch.supabase.co"
   eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<public-anon-key>"
   ```
5. **Replace placeholder support email** in `legal.html` and `docs/STORE_LISTING_METADATA.md` with your real support email before final App Store / Play Store submission.

## Build & Upload Commands
```bash
npm install -g eas-cli
eas login
eas build:configure                        # writes real extra.eas.projectId into app.json
eas build --platform ios --profile production
eas build --platform android --profile preview   # APK for quick Android testing
eas build --platform android --profile production # AAB for Google Play
eas submit --platform ios --latest
```

## Invite Testers
- **iOS TestFlight:** App Store Connect → **Sparzi** → **TestFlight** → **Internal Testing** (up to 100, instant) or **External Testing** (up to 10,000, ~1–2 day review).
- **Android Play Console:** **Testing → Internal testing** (up to 100, instant) or **Closed testing** (required for new personal developer accounts before production release).
- **Review Notes:** Copy directly from [`docs/STORE_LISTING_METADATA.md`](./STORE_LISTING_METADATA.md) §7.

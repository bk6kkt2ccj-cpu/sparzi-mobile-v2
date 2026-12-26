# Sparzi Mobile 2.0 — TestFlight Checklist

This repository is pre-configured for **iOS TestFlight** using **Expo EAS Build & Submit** (no Mac required).

## Already Prepared in Repo
- `assets/icon.png` — `1024×1024` opaque RGB PNG rendered from `public/icon.svg` (meets Apple's App Store / TestFlight icon requirements).
- `eas.json` — `development`, `preview`, and `production` build profiles plus `submit.production.ios`.
- `app.json` — includes:
  - `ios.bundleIdentifier`: `"com.sparzi.mobile.v2"`
  - `ios.supportsTablet`: `true`
  - `ios.buildNumber`: `"1"`
  - `ios.infoPlist.ITSAppUsesNonExemptEncryption`: `false` (skips export-compliance prompts on every upload)
  - `ios.privacyManifests`: `NSPrivacyTracking: false`, empty `NSPrivacyCollectedDataTypes` (update if enabling real Supabase user accounts or native analytics)
  - `splash`: dark navy `#04091A` launch screen

## Before Your First TestFlight Build
1. **Apple Developer Program** (\$99/year, paid directly to Apple) — activate before building for TestFlight.
2. **Free Expo account** — sign up at https://expo.dev.
3. **Sync UI & backend decision:**
   - The live HTML/PWA demo (`preview.html` on `gh-pages`, `v2.1.1`) is separate from the React Native app on `main`.
   - If you want TestFlight testers to see the unified Facebook/Instagram/YouTube redesign, realistic portraits, and `v2.1.1` safety updates, port those updates into `src/` before submitting.
   - Review and commit your pending local edits on `main` before running `eas build`.
4. **Optional live Supabase environment variables** (do **not** commit real keys):
   ```bash
   eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://<project>.supabase.co"
   eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<anon-key>"
   ```

## Build & Upload Commands
```bash
npm install -g eas-cli
eas login
eas build:configure                        # writes real extra.eas.projectId into app.json
eas build --platform ios --profile production
eas submit --platform ios --latest
```

## Invite Testers in App Store Connect
1. Open https://appstoreconnect.apple.com → **Apps** → **Sparzi** → **TestFlight**.
2. Wait for the build status to move from *Processing* to **Ready to Submit**.
3. Choose **Internal Testing** (up to 100 team members, instant, no Apple review) or **External Testing** (up to 10,000 testers via email/public link, requires ~1–2 day Beta App Review).
4. **Beta App Review notes:** Mention that demo mode uses fictional accounts, highlight **Report / Block / Mute** controls and the **Under-13 Youth Safety Gate**, and point reviewers to **Explore Demo** so they can enter right away.

## Important Privacy & Permission Reminders
- If you later add native camera/photo libraries (e.g., `expo-image-picker`), add `NSPhotoLibraryUsageDescription` and `NSCameraUsageDescription` under `app.json` → `expo.ios.infoPlist`, and update `privacyManifests` / App Store Connect *App Privacy* nutrition labels accordingly before publishing.

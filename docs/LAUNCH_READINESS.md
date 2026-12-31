# Sparzi Mobile — Complete Launch Readiness Summary

All 6 post-beta engineering steps are complete, verified, and live across GitHub Pages and `main`.

---

## Completed Engineering Roadmap (Steps 1–6)

| Step | Deliverable | Live / Repo Location | Status |
|---|---|---|---|
| **1. Cloud Backend** | Supabase migrations `0001`–`0003` (`profiles`, `posts`, `friendships`, `conversations`, `direct_messages`, `circle_messages`, `feedback_items`, Storage buckets + RLS) & safe anon-key setup modal | [`0003_cloud_sync_and_storage.sql`](../supabase/migrations/0003_cloud_sync_and_storage.sql) · `preview.html` `v5.19.0-beta.1` | Done |
| **2. Account Deletion & Admin Sync** | Server-side `delete-account` Edge Function (App Store & Play Store compliant) + **Sparzi Admin `v1.4.0`** (`SW v11`) with Cloud Beta Feedback Queue, `friendships` count & JWT secret-key guard | [`delete-account/index.ts`](../supabase/functions/delete-account/index.ts) · [admin.html](https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/admin.html) | Done |
| **3. Legal & Store Config** | Public [`legal.html`](https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html) (`#privacy`, `#terms`, `#guidelines`, `#delete-account`, `#support`), `PRIVACY_POLICY.md`, `TERMS_OF_SERVICE.md`, `STORE_LISTING_METADATA.md`, updated `app.json` Privacy Manifest & permissions (`AD_ID` blocked) | [`docs/`](./) · [`app.json`](../app.json) | Done |
| **4. Live Links & CI Gate** | Wired live `legal.html` links across Welcome modals, Terms, Guidelines & Settings (`v5.19.1-beta.1`), plus automated `npm run check:store` (including secret-key leak scan) in GitHub Actions | [`store-readiness-check.mjs`](../scripts/store-readiness-check.mjs) · [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml) | Done |
| **5. Cloud Media Uploads** | Per-user isolated Supabase Storage uploads (`avatars`, `covers`, `media`) with MIME/size guards, cloud feed media rendering, and profile deactivation sync (`v5.20.0-beta.1`) | `preview.html` | Done |
| **6. Live Sync & Launch Prep** | Battery-friendly 20s live cloud sync pulse (pauses when backgrounded, refreshes on resume), Circle cloud chat push/pull helpers, and this launch checklist (`v5.21.0-beta.1`, `SW v168`) | [preview.html](https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/preview.html) | Done |

---

## Owner Actions Remaining to Go Public

1. **Activate Supabase (`https://xmgtvxfbkjvwvbkvlhch.supabase.co`):**
   - Run `0001_initial_schema.sql`, `0002_admin_monitoring.sql`, and `0003_cloud_sync_and_storage.sql` in **SQL Editor**.
   - Deploy permanent account deletion:
     ```bash
     supabase functions deploy delete-account
     ```
   - Paste your **public `anon` / publishable key** (never `service_role`) inside **Settings → Account Storage & Recovery → Connect Supabase Cloud** (and **Sparzi Admin → Cloud**) — or store it as GitHub/EAS secret `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
   - Grant your Owner account Admin access by inserting your user UUID into `public.admin_users`.
   - Before public launch, unify handle email login (`@users.sparzi.demo` / `@sparzi.app`) to real email verification and turn **Confirm email** ON in Supabase Auth.
2. **Replace Support Email:**
   - Replace the placeholder note in `legal.html` and [`docs/STORE_LISTING_METADATA.md`](./STORE_LISTING_METADATA.md) with your active support mailbox (e.g., `support@yourdomain.com`).
3. **Publish Native Builds (No Mac Required):**
   - Activate **Apple Developer Program** (\$99/yr) and/or **Google Play Console** (\$25 one-time).
   - Run:
     ```bash
     npm install -g eas-cli
     eas login
     eas build:configure
     eas build --platform ios --profile production
     eas build --platform android --profile production
     eas submit --platform ios --latest
     ```
   - Paste metadata, Privacy/Data Safety answers, and Review Notes directly from [`docs/STORE_LISTING_METADATA.md`](./STORE_LISTING_METADATA.md).

---

## Live URLs
- **Sparzi Beta:** https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/preview.html
- **Sparzi Admin:** https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/admin.html
- **Legal, Privacy & Deletion:** https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html

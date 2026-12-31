# Sparzi — App Store Connect & Google Play Store Metadata

Ready-to-paste copy, legal URLs, age ratings, and privacy declarations for launching **Sparzi Mobile (`com.sparzi.mobile.v2`)**.

> Replace placeholder support email (`support@sparzi.app` once your domain mailbox is active) before final submission.

---

## 1. Core App Identity
- **App Name:** Sparzi
- **Subtitle (iOS, max 30 chars):** `Your World. People. Spark.`
- **Short Description (Android, max 80 chars):** `A creative, youth-safe social app with Circles, Videos, Reels & Sierra AI.`
- **Bundle ID (iOS) / Package Name (Android):** `com.sparzi.mobile.v2`
- **Primary Category:** Social Networking (iOS) / Social (Android)
- **Secondary Category:** Photo & Video
- **Current Version:** `5.19.0-beta.1` (iOS `buildNumber`: `4`, Android `versionCode`: `4`)

## 2. Required Live URLs
- **Privacy Policy URL:** `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#privacy`
- **Terms of Service URL:** `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#terms`
- **Community Guidelines URL:** `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#guidelines`
- **Account Deletion URL (Google Play required):** `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#delete-account`
- **Support URL:** `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#support`

## 3. Store Description (Copy-Paste Ready)
> **Sparzi — Your World. Your People. Your Spark.**
>
> Connect with friends, discover fresh Reels & 3-minute videos, join topic-based Circles with seasonal pins, and spark new post ideas with **Sierra AI** — all inside a fast, modern, youth-safe social space.
>
> **What makes Sparzi different:**
> - **Home Feed & Spark Engine:** Personalized posts, polls, photos, and videos with crisp Dark & Light themes and flat colorful icons.
> - **Watch & Reels:** Smooth video viewing, translucent controls, playlists, and daily Watch streaks.
> - **Circles & Seasonal Pins:** Join interest communities, collect colorful monthly holiday pins, and chat in real time.
> - **Sierra AI (with Kids Mode):** Ask for post ideas, hashtags, and Circle picks — plus a PIN-locked Kids Mode designed for ages 17 and under.
> - **Built-In Youth Safety:** Fail-safe 13+ age gate, Parent/Guardian PIN controls, automated PII/threat/grooming blocking, Friends-Only DMs, Report/Block/Mute, and two-step account deactivation.
> - **Privacy First:** Zero ad tracking, zero cross-app profiling, and no selling of personal data.

## 4. Keywords (iOS, max 100 chars)
`social,friends,circles,reels,video,community,ai assistant,safe social,creative,chat,photos,polls`

## 5. Age Rating & UGC Declarations
- **Target Age:** **13+** (iOS) / **Teen** (Google Play)
- **User-Generated Content (UGC):** YES — includes:
  - In-app **Terms & Community Guidelines acceptance** during signup
  - In-app **automated content filtering** (blocks threats, doxxing, PII, grooming, self-harm)
  - One-tap **Report, Block & Mute** on every post and user profile
  - **2-step Deactivate Account** + server-side **permanent deletion** (`delete-account` Edge Function)
  - **13+ age gate** + **Parent/Guardian PIN controls** & **Kids Mode PIN**
- **Advertising / Tracking:** NO (`NSPrivacyTracking: false`)
- **In-App Purchases:** None at launch

## 6. App Store *App Privacy* & Play Store *Data Safety* Checklist
Declare only the data actually collected when **Supabase Cloud** is enabled (all **App Functionality only**, **NOT used for tracking**, **NOT linked to ad networks**):
- **Contact Info:** None required for handle-only beta (add *Email Address* once real email verification is enabled).
- **Identifiers:** User ID (Supabase Auth UUID).
- **User Content:** Photos/Videos, Other User Content (posts, comments, DMs, Circle chats, feedback).
- **Diagnostics:** Performance Data / Crash Data (only when server health monitoring is active).
- **Encryption:** HTTPS/TLS in transit; salted password & PIN hashes; RLS per-user isolation; `ITSAppUsesNonExemptEncryption: false`.

## 7. App Review Notes (Paste into App Store Connect / Play Console)
> Thank you for reviewing **Sparzi**!
> - During beta, reviewers can create a new fictional account (`13+` age gate enforced; users under 13 are blocked) or test with demo data right on device.
> - User-generated content safeguards are active throughout the app: mandatory Terms & Community Guidelines acceptance at signup, automated safety filter blocking PII/threats/grooming, Report/Block/Mute controls on posts and profiles, Parent/Guardian 4-digit PIN lock, and Kids Mode for users 17 & under.
> - Account deactivation (2-step verification) is located in **My Space → Settings → Deactivate Account**. Permanent deletion is backed by the Supabase Edge Function `delete-account` and documented at `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#delete-account`.

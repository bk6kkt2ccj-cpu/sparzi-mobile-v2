# Sparzi Privacy Policy

**Effective Date:** December 31, 2026  
**App Name:** Sparzi Mobile (`com.sparzi.mobile.v2`)  
**Public URL:** `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#privacy`

> **Beta Mode Notice:** When Supabase Cloud is not connected, Sparzi runs strictly on your device using local browser/app storage. No personal data is sent to Sparzi servers in local-only mode.

---

## 1. Information We Collect
When you enable **Supabase Cloud** or register for a real account, we collect only what is needed to operate Sparzi:
- **Account Information:** Display name, username/handle, salted password hash (handled by Supabase Auth — never stored in plain text), birth date/age band (`13–15`, `16–17`, or `18+`), bio, and interests.
- **User Content:** Posts, comments, reactions, Circle memberships & chats, direct messages, polls, beta feedback, and optional uploaded photos/videos/covers/avatars.
- **Safety & Moderation Data:** Safety reports you submit, blocked/muted user lists, and youth-safety/Parent Controls settings (Parent Monitor PINs are stored only as salted PBKDF2-SHA256 hashes — never plain text).
- **Basic Technical Diagnostics:** App version, platform label, and error/latency health metrics needed to keep Sparzi fast and reliable.

## 2. What We Do **Not** Do
- We do **not** sell or rent your personal information.
- We do **not** track you across other apps or websites (`NSPrivacyTracking = false`).
- We do **not** run third-party advertising SDKs or ad-targeting profiles.
- We do **not** permit accounts for users **under 13 years old**.

## 3. Youth Safety & Users Aged 13–17
- Under-13 registration is blocked by our age verification gate.
- Users aged **13–17** receive safer defaults: Private profile & media, Friends-Only DMs, Strict content filtering, screen-time reminders, and optional **Parent/Guardian PIN Lock** on **Sierra AI Kids Mode** and safety settings.
- Automated on-device checks block phone numbers, emails, passwords, threats, self-harm encouragement, and grooming phrases inside posts, comments, Circle chats, and DMs.

## 4. Sierra AI Privacy
- **Sierra AI** assists with creative ideas, post drafts, hashtags, and Circle discovery.
- Ask Sierra AI sessions automatically reset when you leave the tab or close the app so conversations do not persist unnecessarily.
- When **Kids Mode** is active, responses are strictly filtered to stay age-appropriate for users 17 and younger.

## 5. How Data Is Stored & Protected
- **Cloud Infrastructure:** Supabase (`https://xmgtvxfbkjvwvbkvlhch.supabase.co`) with **Row-Level Security (RLS)** on every table so users can only access their own private records, direct messages, and friend-scoped posts.
- **Media Storage:** User uploads are isolated in per-user folders (`avatars/<uid>/`, `covers/<uid>/`, `media/<uid>/`).
- **Encryption:** All network traffic uses HTTPS/TLS. Client apps use **public anon keys only** — privileged `service_role` keys remain strictly server-side.

## 6. Your Rights: Deactivation, Export & Permanent Deletion
- **Export:** Download a JSON backup snapshot anytime in **Settings & Privacy → Account Storage & Recovery**.
- **Deactivate:** Temporarily deactivate your account with two-step verification inside **Settings & Privacy → Deactivate Account**.
- **Permanent Account Deletion:** Permanently delete your account and all associated cloud data & uploaded media via the server-side `delete-account` endpoint (or by contacting Sparzi Support at the link below). All linked database records cascade-delete immediately from `auth.users`.

## 7. Data Retention & Contact
- Active accounts retain data until deleted by you or removed for policy violations.
- Safety reports may be retained only as required to protect community safety or comply with applicable law.
- For privacy questions, data export help, or manual deletion requests during beta, visit: `https://bk6kkt2ccj-cpu.github.io/sparzi-mobile-v2/legal.html#support` (replace with your dedicated `@yourdomain.com` support email before public App Store / Play Store launch).

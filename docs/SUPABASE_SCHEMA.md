# Sparzi Mobile 2.0 — Future Supabase Schema & Security Plan

> **Status:** Inactive blueprint. No live Supabase project is connected, and no paid services are provisioned.

## Repository Mapping (`src/services/api.ts`)

| `SparziRepository` action | Local Demo Mode | Future Supabase Target |
|---|---|---|
| `registerDemo` / `loginDemo` | Fictional local personas | Supabase Auth + server-side age-band policy enforcement |
| `publishPost`, `votePoll`, `togglePostLike`, `togglePostRespark`, `addComment` | `localDemoRepository` | `posts`, `post_polls`, `poll_votes`, `post_likes`, `post_resparks`, `post_comments` |
| `markStorySeen` | In-memory seen flags | `spark_stories`, `story_views` (24h TTL cleanup job) |
| `toggleCircleJoin` | In-memory memberships | `circles`, `circle_channels`, `circle_memberships` |
| `toggleWatchLike`, `toggleWatchSave`, `toggleWatchFollow` | In-memory watch items | `watch_videos`, `watch_interactions`, `creator_follows` |
| `sendMessage`, `toggleMessageReaction` | In-memory threads | `conversations`, `conversation_participants`, `messages`, `message_reactions` + Realtime |
| `submitReport` | Local report log | `safety_reports` (insert-only for reporters; moderator-only read/resolve) |

## RLS & Client Security Guardrails

- Client bundles may only receive `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- **Never** expose `service_role` keys in client code.
- Enforce `is_private`, `dm_policy`, youth-safety DM guards, and block-list exclusions inside PostgreSQL RLS policies.

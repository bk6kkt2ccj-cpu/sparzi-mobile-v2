-- Sparzi Mobile 2.0 — Cloud Sync, Messaging, Friendships, Beta Feedback & Storage
-- Project: https://xmgtvxfbkjvwvbkvlhch.supabase.co
-- Run this once in Supabase Dashboard -> SQL Editor -> Run
-- (after 0001_initial_schema.sql and 0002_admin_monitoring.sql).
-- Safe & idempotent. Never place service_role keys in any browser/mobile client.

-- 1. Extend existing profiles table with media, deactivation & supervision fields
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists cover_url text;
alter table public.profiles add column if not exists is_deactivated boolean not null default false;
alter table public.profiles add column if not exists deactivated_at timestamptz;
alter table public.profiles add column if not exists kids_mode_locked boolean not null default false;
-- Stores non-secret supervision flags & salted PBKDF2 PIN hash only (never plaintext PINs)
alter table public.profiles add column if not exists parent_controls_meta jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- 2. Extend user_settings with modern Beta preferences
alter table public.user_settings add column if not exists private_posts_and_media boolean not null default true;
alter table public.user_settings add column if not exists sound_effects_enabled boolean not null default true;
alter table public.user_settings add column if not exists auto_play_next boolean not null default true;
alter table public.user_settings add column if not exists theme text not null default 'dark' check (theme in ('auto', 'dark', 'light'));

-- 3. Extend posts with real media, Reels, privacy, channel & poll fields
alter table public.posts add column if not exists media_url text;
alter table public.posts add column if not exists media_type text not null default 'none' check (media_type in ('none', 'image', 'video'));
alter table public.posts add column if not exists duration_sec int check (duration_sec is null or duration_sec >= 0);
alter table public.posts add column if not exists is_reel boolean not null default false;
alter table public.posts add column if not exists is_private boolean not null default false;
alter table public.posts add column if not exists channel text not null default '#general';
alter table public.posts add column if not exists poll_json jsonb;
alter table public.posts add column if not exists updated_at timestamptz not null default now();

-- Tighten posts SELECT policy: hide blocked users AND keep private/friends posts private
drop policy if exists "Feed hides blocked users" on public.posts;
drop policy if exists "Posts visible respecting blocks and privacy" on public.posts;

-- 4. Friendships & Friend Requests
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

create index if not exists idx_friendships_requester on public.friendships(requester_id);
create index if not exists idx_friendships_addressee on public.friendships(addressee_id);

alter table public.friendships enable row level security;

drop policy if exists "Users view own friendships" on public.friendships;
create policy "Users view own friendships" on public.friendships
  for select using (auth.uid() = requester_id or auth.uid() = addressee_id or public.is_admin());

drop policy if exists "Users send friend requests" on public.friendships;
create policy "Users send friend requests" on public.friendships
  for insert with check (
    auth.uid() = requester_id
    and status = 'pending'
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = requester_id and b.blocked_id = addressee_id)
         or (b.blocker_id = addressee_id and b.blocked_id = requester_id)
    )
  );

drop policy if exists "Addressee responds to friend request" on public.friendships;
create policy "Addressee responds to friend request" on public.friendships
  for update using (auth.uid() = addressee_id)
  with check (auth.uid() = addressee_id and status in ('accepted', 'declined'));

drop policy if exists "Participants remove friendships" on public.friendships;
create policy "Participants remove friendships" on public.friendships
  for delete using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- Now create the tightened posts SELECT policy referencing friendships
create policy "Posts visible respecting blocks and privacy" on public.posts
  for select using (
    not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = posts.author_id)
         or (b.blocker_id = posts.author_id and b.blocked_id = auth.uid())
    )
    and (
      author_id = auth.uid()
      or public.is_admin()
      or (not is_private and audience = 'public')
      or (
        audience = 'circles'
        and not is_private
        and circle_id is not null
        and exists (
          select 1 from public.circle_memberships cm
          where cm.circle_id = posts.circle_id and cm.user_id = auth.uid()
        )
      )
      or (
        (is_private or audience = 'friends')
        and exists (
          select 1 from public.friendships f
          where f.status = 'accepted'
            and ((f.requester_id = auth.uid() and f.addressee_id = posts.author_id)
              or (f.addressee_id = auth.uid() and f.requester_id = posts.author_id))
        )
      )
    )
  );

drop policy if exists "Users update own posts" on public.posts;
create policy "Users update own posts" on public.posts
  for update using (auth.uid() = author_id) with check (auth.uid() = author_id);

-- 5. Direct Messaging (strict participant-only RLS)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  last_message_preview text not null default '',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_dm_conv_created on public.direct_messages(conversation_id, created_at desc);

alter table public.conversations enable row level security;
alter table public.direct_messages enable row level security;

drop policy if exists "Participants view own conversations" on public.conversations;
create policy "Participants view own conversations" on public.conversations
  for select using (auth.uid() = user_a or auth.uid() = user_b);

drop policy if exists "Participants create own conversations" on public.conversations;
create policy "Participants create own conversations" on public.conversations
  for insert with check (
    (auth.uid() = user_a or auth.uid() = user_b)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = user_a and b.blocked_id = user_b)
         or (b.blocker_id = user_b and b.blocked_id = user_a)
    )
  );

drop policy if exists "Participants update own conversations" on public.conversations;
create policy "Participants update own conversations" on public.conversations
  for update using (auth.uid() = user_a or auth.uid() = user_b);

drop policy if exists "Participants read own DMs" on public.direct_messages;
create policy "Participants read own DMs" on public.direct_messages
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = direct_messages.conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
  );

drop policy if exists "Participants send own DMs" on public.direct_messages;
create policy "Participants send own DMs" on public.direct_messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = direct_messages.conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
        and not exists (
          select 1 from public.blocks b
          where (b.blocker_id = c.user_a and b.blocked_id = c.user_b)
             or (b.blocker_id = c.user_b and b.blocked_id = c.user_a)
        )
    )
  );

-- 6. Circle Chat Messages
create table if not exists public.circle_messages (
  id uuid primary key default gen_random_uuid(),
  circle_id text not null references public.circles(id) on delete cascade,
  channel text not null default '#general',
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_circle_msgs_circle_created on public.circle_messages(circle_id, created_at desc);

alter table public.circle_messages enable row level security;

drop policy if exists "Circle messages readable by members or admins" on public.circle_messages;
create policy "Circle messages readable by members or admins" on public.circle_messages
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.circle_memberships cm
      where cm.circle_id = circle_messages.circle_id and cm.user_id = auth.uid()
    )
  );

drop policy if exists "Circle members post messages" on public.circle_messages;
create policy "Circle members post messages" on public.circle_messages
  for insert with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.circle_memberships cm
      where cm.circle_id = circle_messages.circle_id and cm.user_id = auth.uid()
    )
  );

drop policy if exists "Admins delete unsafe circle messages" on public.circle_messages;
create policy "Admins delete unsafe circle messages" on public.circle_messages
  for delete using (auth.uid() = author_id or public.is_admin());

-- 7. Beta Feedback & Bug Reports (synced from Sparzi Beta -> Sparzi Admin)
create table if not exists public.feedback_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  category text not null default 'General' check (category in ('Feature', 'Bug', 'Design', 'General')),
  rating int check (rating is null or (rating between 1 and 5)),
  body text not null check (char_length(body) between 4 and 600),
  app_version text not null default '',
  platform text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.feedback_items enable row level security;

drop policy if exists "Users submit own feedback" on public.feedback_items;
create policy "Users submit own feedback" on public.feedback_items
  for insert with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Users read own feedback" on public.feedback_items;
create policy "Users read own feedback" on public.feedback_items
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins update feedback status" on public.feedback_items;
create policy "Admins update feedback status" on public.feedback_items
  for update using (public.is_admin()) with check (public.is_admin());

-- 8. Storage buckets for user avatars, My Space covers, and post photos/videos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif']),
  ('covers', 'covers', true, 8388608, array['image/jpeg','image/png','image/webp']),
  ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

-- Per-user folder isolation: uploads must go to <uid>/<filename>
drop policy if exists "Public read avatars covers media" on storage.objects;
create policy "Public read avatars covers media" on storage.objects
  for select using (bucket_id in ('avatars', 'covers', 'media'));

drop policy if exists "Users upload to own folder" on storage.objects;
create policy "Users upload to own folder" on storage.objects
  for insert with check (
    bucket_id in ('avatars', 'covers', 'media')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update own uploads" on storage.objects;
create policy "Users update own uploads" on storage.objects
  for update using (
    bucket_id in ('avatars', 'covers', 'media')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own uploads" on storage.objects;
create policy "Users delete own uploads" on storage.objects
  for delete using (
    bucket_id in ('avatars', 'covers', 'media')
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- Note on Email Confirmation for username-only beta accounts:
-- In Supabase Dashboard -> Authentication -> Providers -> Email:
-- If using handle-based login without real email verification during closed beta,
-- temporarily turn OFF "Confirm email". Before public launch, switch to real email
-- verification (and turn Confirm email back ON) + configure SMTP.
--
-- Note on Permanent Account Deletion (App Store & Google Play requirement):
-- All tables above use ON DELETE CASCADE from auth.users(id). Create a Supabase
-- Edge Function (`delete-account`) that verifies the caller's JWT and calls
-- `supabaseAdmin.auth.admin.deleteUser(user.id)` server-side (never in client code).

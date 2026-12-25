-- Sparzi Mobile 2.0 — Complete Multi-User Supabase PostgreSQL + RLS Schema
-- Project: https://xmgtvxfbkjvwvbkvlhch.supabase.co
-- Run this entire file once inside Supabase Dashboard -> SQL Editor -> Run.
-- Safe & idempotent (uses IF NOT EXISTS and ON CONFLICT DO NOTHING).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  handle text not null unique check (handle ~ '^[a-z0-9._]{3,24}$'),
  bio text not null default '' check (char_length(bio) <= 160),
  initials text not null,
  avatar_color text not null default '#16A34A',
  interests text[] not null default '{"Community","Design"}',
  age_band text not null check (age_band in ('teen_13_15', 'teen_16_17', 'adult_18_plus')),
  pinned_post_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  private_profile boolean not null default true,
  dm_policy text not null default 'friends_only' check (dm_policy in ('friends_only', 'circles_and_friends', 'off')),
  content_filter text not null default 'strict' check (content_filter in ('strict', 'standard', 'relaxed')),
  restrict_unknown_mentions boolean not null default true,
  hide_online_status boolean not null default true,
  screen_time_reminder_mins int check (screen_time_reminder_mins is null or screen_time_reminder_mins in (30, 45, 60, 90)),
  reduced_motion boolean not null default false,
  high_contrast_boost boolean not null default false,
  captions_always_on boolean not null default true,
  youth_safety_mode boolean not null default true,
  audio_muted_by_default boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.circles (
  id text primary key,
  name text not null,
  category text not null,
  description text not null,
  is_youth_safe_moderated boolean not null default true,
  accent_tone text not null default 'orbital',
  rules text[] not null default '{}',
  channels jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.circle_memberships (
  circle_id text not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  circle_id text references public.circles(id) on delete set null,
  body text not null check (char_length(body) between 2 and 500),
  tags text[] not null default '{}',
  media_tone text,
  media_label text,
  audience text not null default 'public' check (audience in ('public', 'circles', 'friends')),
  poll_question text,
  created_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_resparks (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_saves (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now()
);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table if not exists public.mutes (
  muter_id uuid not null references public.profiles(id) on delete cascade,
  muted_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (muter_id, muted_id)
);

create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id text not null,
  target_label text not null,
  reason text not null,
  status text not null default 'queued',
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.circles enable row level security;
alter table public.circle_memberships enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_resparks enable row level security;
alter table public.post_saves enable row level security;
alter table public.post_comments enable row level security;
alter table public.blocks enable row level security;
alter table public.mutes enable row level security;
alter table public.safety_reports enable row level security;

-- Drop & recreate policies idempotently
drop policy if exists "Public profiles readable" on public.profiles;
create policy "Public profiles readable" on public.profiles for select using (true);
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users manage own settings" on public.user_settings;
create policy "Users manage own settings" on public.user_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Circles readable by all" on public.circles;
create policy "Circles readable by all" on public.circles for select using (true);

drop policy if exists "Memberships readable by all" on public.circle_memberships;
create policy "Memberships readable by all" on public.circle_memberships for select using (true);
drop policy if exists "Users manage own memberships" on public.circle_memberships;
create policy "Users manage own memberships" on public.circle_memberships for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Feed hides blocked users" on public.posts;
create policy "Feed hides blocked users" on public.posts for select using (
  not exists (
    select 1 from public.blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = posts.author_id)
       or (b.blocker_id = posts.author_id and b.blocked_id = auth.uid())
  )
);
drop policy if exists "Users insert own posts" on public.posts;
create policy "Users insert own posts" on public.posts for insert with check (auth.uid() = author_id);
drop policy if exists "Users delete own posts" on public.posts;
create policy "Users delete own posts" on public.posts for delete using (auth.uid() = author_id);

drop policy if exists "Post likes readable" on public.post_likes;
create policy "Post likes readable" on public.post_likes for select using (true);
drop policy if exists "Users manage own post likes" on public.post_likes;
create policy "Users manage own post likes" on public.post_likes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Post resparks readable" on public.post_resparks;
create policy "Post resparks readable" on public.post_resparks for select using (true);
drop policy if exists "Users manage own post resparks" on public.post_resparks;
create policy "Users manage own post resparks" on public.post_resparks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own post saves" on public.post_saves;
create policy "Users manage own post saves" on public.post_saves for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Comments readable" on public.post_comments;
create policy "Comments readable" on public.post_comments for select using (true);
drop policy if exists "Users insert own comments" on public.post_comments;
create policy "Users insert own comments" on public.post_comments for insert with check (auth.uid() = author_id);

drop policy if exists "Users manage own blocks" on public.blocks;
create policy "Users manage own blocks" on public.blocks for all using (auth.uid() = blocker_id) with check (auth.uid() = blocker_id);

drop policy if exists "Users manage own mutes" on public.mutes;
create policy "Users manage own mutes" on public.mutes for all using (auth.uid() = muter_id) with check (auth.uid() = muter_id);

drop policy if exists "Users insert own safety reports" on public.safety_reports;
create policy "Users insert own safety reports" on public.safety_reports for insert with check (auth.uid() = reporter_id);

-- Seed starter Circles (idempotent)
insert into public.circles (id, name, category, description, is_youth_safe_moderated, accent_tone, rules, channels) values
  ('circle-builders', 'Indie Builders', 'Tech & Design', 'Accessible mobile craft, honest feedback, and calm product design for independent makers.', true, 'studio', '{"Lead with constructive feedback","Credit original creators","No spam"}', '[{"id":"ch-ui","name":"#ui-critiques","topic":"Share screens & contrast reviews"},{"id":"ch-a11y","name":"#accessibility","topic":"Screen readers, captions & touch targets"}]'::jsonb),
  ('circle-cosmos', 'Orbital & Night Sky', 'Science & Space', 'Astrophotography, launch schedules, and beginner telescope tips across every hemisphere.', true, 'orbital', '{"Share location only broadly","Welcome newcomers"}', '[{"id":"ch-moon","name":"#moon-watch","topic":"Tonight''s phase & visibility"}]'::jsonb),
  ('circle-soundlab', 'Spark Sound Lab', 'Music & Audio', 'Acoustic jams, ambient loops, and friendly synth walkthroughs.', true, 'cobalt', '{"Only share audio you own","Tag volume spikes clearly"}', '[{"id":"ch-loops","name":"#60s-loops","topic":"Quick creative sketches"}]'::jsonb),
  ('circle-green', 'Green Horizon', 'Nature & Climate', 'Urban gardens, trail cleanups, and grounded climate optimism.', true, 'forest', '{"Share actionable local wins","Respect wildlife"}', '[{"id":"ch-garden","name":"#balcony-gardens","topic":"Small-space herbs & compost"}]'::jsonb),
  ('circle-aurora', 'Calm Creators', 'Wellbeing', 'Slow-web photography, mindful screen habits, and zero-algorithm journaling.', true, 'aurora', '{"Supportive tone always"}', '[{"id":"ch-reset","name":"#weekly-wins","topic":"Celebrate tiny creative steps"}]'::jsonb)
on conflict (id) do nothing;

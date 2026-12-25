-- Sparzi Mobile 2.0 — Production PostgreSQL / Supabase Migration Blueprint
-- Run in Supabase SQL Editor only after approving a live Supabase project.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  handle text not null unique check (handle ~ '^[a-z0-9._]{3,24}$'),
  bio text not null default '' check (char_length(bio) <= 160),
  initials text not null,
  avatar_color text not null default '#16A34A',
  interests text[] not null default '{}',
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
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null,
  is_youth_safe_moderated boolean not null default true,
  accent_tone text not null default 'orbital',
  rules text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.circle_memberships (
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  circle_id uuid references public.circles(id) on delete set null,
  body text not null check (char_length(body) between 2 and 500),
  tags text[] not null default '{}',
  media_tone text,
  media_label text,
  audience text not null default 'circles' check (audience in ('public', 'circles', 'friends')),
  poll_question text,
  created_at timestamptz not null default now()
);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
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

-- Enable Row Level Security on every user table
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.circle_memberships enable row level security;
alter table public.posts enable row level security;
alter table public.blocks enable row level security;
alter table public.safety_reports enable row level security;

-- Core policies
create policy "Users manage own settings" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own memberships" on public.circle_memberships
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own blocks" on public.blocks
  for all using (auth.uid() = blocker_id) with check (auth.uid() = blocker_id);

create policy "Users insert own safety reports" on public.safety_reports
  for insert with check (auth.uid() = reporter_id);

create policy "Feed hides blocked users" on public.posts
  for select using (
    not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = posts.author_id)
         or (b.blocker_id = posts.author_id and b.blocked_id = auth.uid())
    )
  );

create policy "Users insert own posts" on public.posts
  for insert with check (auth.uid() = author_id);

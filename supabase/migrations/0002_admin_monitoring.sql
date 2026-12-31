-- Sparzi Admin — Cross-Device Platform Monitoring & RLS Admin Policies
-- Project: https://xmgtvxfbkjvwvbkvlhch.supabase.co
-- Run this once in Supabase Dashboard -> SQL Editor -> Run (after 0001_initial_schema.sql).
-- Safe & idempotent. Never place service_role keys in any browser app.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'moderator')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users au
    where au.user_id = auth.uid()
  );
$$;

drop policy if exists "Admins view own admin row" on public.admin_users;
create policy "Admins view own admin row"
  on public.admin_users for select
  using (auth.uid() = user_id);

-- Audit log for admin moderation actions
create table if not exists public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  target_id text,
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.admin_actions enable row level security;

drop policy if exists "Admins read audit log" on public.admin_actions;
create policy "Admins read audit log"
  on public.admin_actions for select
  using (public.is_admin());

drop policy if exists "Admins insert audit log" on public.admin_actions;
create policy "Admins insert audit log"
  on public.admin_actions for insert
  with check (public.is_admin() and auth.uid() = admin_id);

-- Allow verified admins to read youth-safety & privacy settings (no passwords/secrets stored here)
drop policy if exists "Admins read user settings" on public.user_settings;
create policy "Admins read user settings"
  on public.user_settings for select
  using (public.is_admin());

-- Allow verified admins to read and resolve safety reports across all devices
drop policy if exists "Admins read safety reports" on public.safety_reports;
create policy "Admins read safety reports"
  on public.safety_reports for select
  using (public.is_admin());

drop policy if exists "Admins update safety reports" on public.safety_reports;
create policy "Admins update safety reports"
  on public.safety_reports for update
  using (public.is_admin())
  with check (public.is_admin());

-- Allow verified admins to review all posts for safety moderation
drop policy if exists "Admins read all posts" on public.posts;
create policy "Admins read all posts"
  on public.posts for select
  using (public.is_admin());

-- Allow verified admins to remove unsafe posts when required by Community Guidelines
drop policy if exists "Admins delete unsafe posts" on public.posts;
create policy "Admins delete unsafe posts"
  on public.posts for delete
  using (public.is_admin());

-- IMPORTANT: After creating your own owner account inside Sparzi / Supabase Auth,
-- grant yourself admin access by running (replace the email with yours):
--
--   insert into public.admin_users (user_id, role)
--   select id, 'owner' from auth.users where email = 'you@example.com'
--   on conflict (user_id) do nothing;

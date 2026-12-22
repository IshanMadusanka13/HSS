-- ============================================================================
-- Holy Shit Squad — ChangeSet03.sql
-- Adds Shit Members (editable avatars) and Shit Quotes (quote wall).
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run
-- Safe to re-run (idempotent)
-- ============================================================================

-- 1. Squad Members table (Elder Shit, Middle Shit, Younger Shitty)
create table if not exists public.squad_members (
  id text primary key,
  name text not null,
  role_label text not null default '',
  avatar_url text not null,
  default_avatar_url text not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Seed the three squad members with their default public profile pictures
insert into public.squad_members (id, name, role_label, avatar_url, default_avatar_url, sort_order)
values
  ('elder-shit', 'Elder Shit', 'Elder Brother', '/Elder Shit Animated.jpeg', '/Elder Shit Animated.jpeg', 0),
  ('middle-shit', 'Middle Shit', 'Younger Brother', '/Middle Shit Animated.jpeg', '/Middle Shit Animated.jpeg', 1),
  ('younger-shitty', 'Younger Shitty', 'Youngest Sister', '/Younger Shitty Animated.jpeg', '/Younger Shitty Animated.jpeg', 2)
on conflict (id) do nothing;

-- Keep updated_at current
drop trigger if exists trg_squad_members_updated_at on public.squad_members;
create trigger trg_squad_members_updated_at
  before update on public.squad_members
  for each row execute function public.set_updated_at();

-- 2. Squad Quotes table
create table if not exists public.squad_quotes (
  id uuid primary key default gen_random_uuid(),
  quote text not null,
  speaker_type text not null,
  speaker_name text not null,
  added_by text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_squad_quotes_created_at
  on public.squad_quotes (created_at desc);

-- 3. Row Level Security (RLS)
alter table public.squad_members enable row level security;
alter table public.squad_quotes enable row level security;

drop policy if exists "Public can read squad members" on public.squad_members;
create policy "Public can read squad members"
  on public.squad_members for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read squad quotes" on public.squad_quotes;
create policy "Public can read squad quotes"
  on public.squad_quotes for select
  to anon, authenticated
  using (true);

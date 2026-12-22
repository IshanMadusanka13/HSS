-- ============================================================================
-- Holy Shit Squad — ChangeSet02.sql
-- Switches Shit Gallery to Google Photos Shared Album Links (zero OAuth,
-- zero re-upload — works with ALL existing Google Photos albums).
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run
-- Safe to re-run (idempotent)
-- ============================================================================

-- 1. Remove unused OAuth token table from ChangeSet01
drop table if exists public.gallery_auth;

-- 2. Ensure gallery_albums table exists with share_url support
create table if not exists public.gallery_albums (
  album_id text primary key,
  title text not null,
  share_url text not null default '',
  media_items_count integer not null default 0,
  cover_photo_base_url text not null default '',
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Add share_url column if upgrading from ChangeSet01
alter table public.gallery_albums
  add column if not exists share_url text not null default '';

-- Remove any legacy rows without a share_url (if upgrading from ChangeSet01)
delete from public.gallery_albums where share_url = '';

-- 3. Helpful indexes
create index if not exists idx_gallery_albums_visible_order
  on public.gallery_albums (is_visible, sort_order asc, created_at desc);

create unique index if not exists idx_gallery_albums_share_url
  on public.gallery_albums (share_url)
  where share_url <> '';

-- 4. Keep updated_at current
drop trigger if exists trg_gallery_albums_updated_at on public.gallery_albums;
create trigger trg_gallery_albums_updated_at
  before update on public.gallery_albums
  for each row execute function public.set_updated_at();

-- 5. Row Level Security (RLS)
alter table public.gallery_albums enable row level security;

drop policy if exists "Public can read visible gallery albums" on public.gallery_albums;
create policy "Public can read visible gallery albums"
  on public.gallery_albums for select
  to anon, authenticated
  using (is_visible = true);

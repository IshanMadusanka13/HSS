-- ============================================================================
-- Holy Shit Squad — ChangeSet01.sql
-- Adds Google Photos OAuth token storage and Shit Gallery album visibility
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run
-- Safe to re-run (idempotent)
-- ============================================================================

-- 1. Google Photos OAuth token storage (strictly server-only via RLS)
create table if not exists public.gallery_auth (
  id integer primary key default 1,
  access_token text,
  refresh_token text not null,
  expires_at timestamptz,
  account_email text not null default '',
  updated_at timestamptz not null default now(),
  constraint gallery_auth_single_row check (id = 1)
);

-- 2. Google Photos albums & admin visibility selections
create table if not exists public.gallery_albums (
  album_id text primary key,
  title text not null,
  media_items_count integer not null default 0,
  cover_photo_base_url text not null default '',
  is_visible boolean not null default false,
  sort_order integer not null default 0,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Helpful index for public gallery queries
create index if not exists idx_gallery_albums_visible_order
  on public.gallery_albums (is_visible, sort_order asc, title asc);

-- 4. Keep updated_at current on gallery_albums
drop trigger if exists trg_gallery_albums_updated_at on public.gallery_albums;
create trigger trg_gallery_albums_updated_at
  before update on public.gallery_albums
  for each row execute function public.set_updated_at();

-- 5. Row Level Security (RLS)
-- gallery_auth has NO public policies — accessible strictly server-side via SUPABASE_SECRET_KEY.
-- gallery_albums allows public SELECT only on admin-approved albums (is_visible = true).
alter table public.gallery_auth enable row level security;
alter table public.gallery_albums enable row level security;

drop policy if exists "Public can read visible gallery albums" on public.gallery_albums;
create policy "Public can read visible gallery albums"
  on public.gallery_albums for select
  to anon, authenticated
  using (is_visible = true);

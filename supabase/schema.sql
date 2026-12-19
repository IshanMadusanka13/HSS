-- ============================================================================
-- Holy Shit Squad — Supabase Database & Storage Setup Script
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run
-- Safe to re-run (idempotent)
-- ============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Books table
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  cover_image_url text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Chapters table (heading stored verbatim; blocks store exact text + inline images)
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  heading text not null,
  sort_order integer not null default 0,
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Feedbacks table (auto-captured book & chapter names + reader username & message)
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  book_name text not null,
  chapter_name text not null,
  username text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- 5. Keep-alive heartbeat table (used by twice-weekly Wed & Sat cron ping)
create table if not exists public.keep_alive (
  id integer primary key default 1,
  last_ping_at timestamptz not null default now(),
  constraint single_row check (id = 1)
);

insert into public.keep_alive (id, last_ping_at)
values (1, now())
on conflict (id) do nothing;

-- 6. Helpful Indexes
create index if not exists idx_books_created_at
  on public.books (created_at desc);

create index if not exists idx_chapters_book_order
  on public.chapters (book_id, sort_order asc, created_at asc);

create index if not exists idx_feedbacks_created_at
  on public.feedbacks (created_at desc);

create index if not exists idx_feedbacks_book_id
  on public.feedbacks (book_id);

-- 7. Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_books_updated_at on public.books;
create trigger trg_books_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

drop trigger if exists trg_chapters_updated_at on public.chapters;
create trigger trg_chapters_updated_at
  before update on public.chapters
  for each row execute function public.set_updated_at();

-- 8. Row Level Security (RLS)
-- Public readers can read books & chapters; all writes happen strictly server-side
-- through Next.js using SUPABASE_SECRET_KEY.
alter table public.books enable row level security;
alter table public.chapters enable row level security;
alter table public.feedbacks enable row level security;
alter table public.keep_alive enable row level security;

drop policy if exists "Public can read books" on public.books;
create policy "Public can read books"
  on public.books for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read chapters" on public.chapters;
create policy "Public can read chapters"
  on public.chapters for select
  to anon, authenticated
  using (true);

-- 9. Supabase Storage Bucket for book covers and inline chapter images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'story-images',
  'story-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view story images" on storage.objects;
create policy "Public can view story images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'story-images');

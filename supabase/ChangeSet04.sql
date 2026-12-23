-- ============================================================================
-- Holy Shit Squad — ChangeSet04.sql
-- Adds Shit of the Month (asynchronous 3-player Rock Paper Scissors contest,
-- one winner per calendar month).
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run
-- Safe to re-run (idempotent)
-- ============================================================================

-- 1. Monthly Contests (one contest per calendar month YYYY-MM)
create table if not exists public.sotm_contests (
  month_key text primary key,
  status text not null default 'active' check (status in ('active', 'completed')),
  winner_id text null,
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_sotm_contests_updated_at on public.sotm_contests;
create trigger trg_sotm_contests_updated_at
  before update on public.sotm_contests
  for each row execute function public.set_updated_at();

-- 2. Rounds within each monthly contest
create table if not exists public.sotm_rounds (
  id uuid primary key default gen_random_uuid(),
  month_key text not null references public.sotm_contests(month_key) on delete cascade,
  round_number integer not null,
  contenders text[] not null,
  status text not null default 'active' check (status in ('active', 'completed')),
  outcome text null check (outcome in ('winner', 'tiebreaker', 'draw')),
  winner_id text null,
  advancing_ids text[] not null default '{}',
  eliminated_ids text[] not null default '{}',
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  unique (month_key, round_number)
);

create index if not exists idx_sotm_rounds_month_number
  on public.sotm_rounds (month_key, round_number asc);

-- 3. Individual Member Moves per Round (kept private on server until round completes)
create table if not exists public.sotm_moves (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.sotm_rounds(id) on delete cascade,
  member_id text not null,
  move text not null check (move in ('rock', 'paper', 'scissors')),
  created_at timestamptz not null default now(),
  unique (round_id, member_id)
);

create index if not exists idx_sotm_moves_round
  on public.sotm_moves (round_id);

-- 4. Row Level Security (RLS)
-- All reads & writes go through Next.js server using SUPABASE_SECRET_KEY so
-- unrevealed moves cannot be read directly from the client.
alter table public.sotm_contests enable row level security;
alter table public.sotm_rounds enable row level security;
alter table public.sotm_moves enable row level security;

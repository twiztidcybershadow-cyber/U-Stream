-- U Stream — Supabase setup
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- It is idempotent: safe to run more than once.
--
-- Tables:
--   accounts  — manual sign-in accounts (username + salted scrypt hash)
--   titles    — movies, TV shows, books, music
--   seasons   — seasons belonging to a TV show title
--   episodes  — episodes belonging to a season
--   my_list   — personal My List rows, one per account
--   sessions  — 30-day server-side sessions (httpOnly cookie tokens)
--
-- Storage: a public "media" bucket for posters, backdrops, videos, PDFs,
-- and audio. The policies below are permissive on purpose for this demo
-- library: anyone can read, and the service role key (server only) writes.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Titles (movies, TV shows, books, music)
-- ---------------------------------------------------------------------------
create table if not exists public.titles (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('movie', 'tv', 'book', 'music')),
  title text not null,
  description text,
  genre text,
  year int,
  rating text,
  runtime_minutes int,
  poster_url text,
  backdrop_url text,
  video_url text,
  pdf_url text,
  audio_url text,
  artist text,
  author text,
  featured boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Seasons & episodes (TV shows)
-- ---------------------------------------------------------------------------
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  title_id uuid not null references public.titles (id) on delete cascade,
  season_number int not null,
  title text,
  created_at timestamptz not null default now(),
  unique (title_id, season_number)
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  episode_number int not null,
  title text not null,
  description text,
  runtime_minutes int,
  video_url text,
  created_at timestamptz not null default now(),
  unique (season_id, episode_number)
);

-- ---------------------------------------------------------------------------
-- My List (personal per account)
-- ---------------------------------------------------------------------------
create table if not exists public.my_list (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts (id) on delete cascade,
  title_id uuid not null references public.titles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (account_id, title_id)
);

-- ---------------------------------------------------------------------------
-- Sessions (30-day server-side sessions)
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts (id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row level security: permissive demo policies.
-- Reads are open to everyone (this is a public library). Writes go through
-- the server only, using the service role key, which bypasses RLS.
-- ---------------------------------------------------------------------------
alter table public.accounts enable row level security;
alter table public.titles enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.my_list enable row level security;
alter table public.sessions enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'accounts' and policyname = 'public read accounts') then
    create policy "public read accounts" on public.accounts for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'titles' and policyname = 'public read titles') then
    create policy "public read titles" on public.titles for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'seasons' and policyname = 'public read seasons') then
    create policy "public read seasons" on public.seasons for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'episodes' and policyname = 'public read episodes') then
    create policy "public read episodes" on public.episodes for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'my_list' and policyname = 'public read my_list') then
    create policy "public read my_list" on public.my_list for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'sessions' and policyname = 'public read sessions') then
    create policy "public read sessions" on public.sessions for select using (true);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Storage bucket "media" (public, for posters / videos / PDFs / audio)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'public read media') then
    create policy "public read media"
      on storage.objects for select
      using (bucket_id = 'media');
  end if;
  if not exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'public write media') then
    create policy "public write media"
      on storage.objects for insert
      with check (bucket_id = 'media');
  end if;
  if not exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'public update media') then
    create policy "public update media"
      on storage.objects for update
      using (bucket_id = 'media');
  end if;
  if not exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'public delete media') then
    create policy "public delete media"
      on storage.objects for delete
      using (bucket_id = 'media');
  end if;
end $$;

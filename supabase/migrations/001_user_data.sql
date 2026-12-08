-- Run in Supabase SQL editor if you already applied the base schema.
-- App workspace sync (no Angel tokens).

create table if not exists public.user_data (
  user_id uuid primary key references auth.users on delete cascade,
  onboarded boolean not null default false,
  watchlists jsonb not null default '[]'::jsonb,
  active_watchlist_id text,
  alerts jsonb not null default '[]'::jsonb,
  journal jsonb not null default '[]'::jsonb,
  paper jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

drop policy if exists "user_data_own" on public.user_data;
create policy "user_data_own" on public.user_data for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- TRADER — Supabase schema
-- Run in Supabase SQL editor

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'disabled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  theme text not null default 'dark' check (theme in ('light', 'dark')),
  density text not null default 'pit' check (density in ('beginner', 'pro', 'pit')),
  trade_mode text not null default 'paper' check (trade_mode in ('paper', 'live')),
  notification_prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.risk_limits (
  user_id uuid primary key references auth.users on delete cascade,
  max_daily_loss numeric not null default 10000,
  max_risk_pct numeric not null default 1,
  max_positions int not null default 6,
  strict_stop_loss boolean not null default true,
  kill_switch boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Non-secret Angel link only (client code + flags). NEVER store jwt/refresh/feed tokens, PIN, or TOTP here.
create table if not exists public.broker_sessions (
  user_id uuid primary key references auth.users on delete cascade,
  broker text not null default 'angelone',
  client_code text,
  session_meta jsonb not null default '{}'::jsonb,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

-- App workspace blob synced across devices (watchlists, alerts, journal, paper, onboarded).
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

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.watchlist_symbols (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.watchlists on delete cascade,
  symbol text not null,
  exchange text not null default 'NSE',
  unique (watchlist_id, symbol, exchange)
);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null,
  symbol text,
  rule text not null,
  status text not null default 'Active',
  created_at timestamptz not null default now()
);

create table if not exists public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  condition jsonb not null,
  action jsonb not null,
  armed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders_audit (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  symbol text not null,
  side text not null,
  payload jsonb not null,
  broker_response jsonb,
  status text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.trade_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  symbol text not null,
  thesis text,
  tags text[] default '{}',
  news_id text,
  r_multiple numeric,
  outcome text,
  created_at timestamptz not null default now()
);

create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  external_id text unique,
  source text,
  headline text not null,
  summary text,
  url text,
  published_at timestamptz,
  raw jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.news_impacts (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.news_articles on delete cascade,
  impact text,
  confidence numeric,
  entities text[] default '{}',
  sectors text[] default '{}',
  helped text[] default '{}',
  hurt text[] default '{}',
  related jsonb default '[]'::jsonb
);

create table if not exists public.intelligence_packs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.macro_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_at timestamptz not null,
  region text,
  importance text,
  meta jsonb default '{}'::jsonb
);

create table if not exists public.workspace_layouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  density text,
  widgets jsonb not null default '[]'::jsonb,
  unique (user_id, name)
);

create table if not exists public.daily_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  score_date date not null,
  score int not null,
  notes text,
  unique (user_id, score_date)
);

create table if not exists public.paper_fills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  symbol text not null,
  side text not null,
  qty numeric not null,
  price numeric not null,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.risk_limits enable row level security;
alter table public.broker_sessions enable row level security;
alter table public.user_data enable row level security;
alter table public.watchlists enable row level security;
alter table public.watchlist_symbols enable row level security;
alter table public.alerts enable row level security;
alter table public.automation_rules enable row level security;
alter table public.orders_audit enable row level security;
alter table public.trade_journal enable row level security;
alter table public.intelligence_packs enable row level security;
alter table public.workspace_layouts enable row level security;
alter table public.daily_scores enable row level security;
alter table public.paper_fills enable row level security;

drop policy if exists "profiles_own" on public.profiles;
drop policy if exists "settings_own" on public.user_settings;
drop policy if exists "risk_own" on public.risk_limits;
drop policy if exists "broker_own" on public.broker_sessions;
drop policy if exists "user_data_own" on public.user_data;
drop policy if exists "watchlists_own" on public.watchlists;
drop policy if exists "alerts_own" on public.alerts;
drop policy if exists "automation_own" on public.automation_rules;
drop policy if exists "audit_own" on public.orders_audit;
drop policy if exists "journal_own" on public.trade_journal;
drop policy if exists "packs_own" on public.intelligence_packs;
drop policy if exists "layouts_own" on public.workspace_layouts;
drop policy if exists "scores_own" on public.daily_scores;
drop policy if exists "paper_own" on public.paper_fills;
drop policy if exists "watchlist_symbols_own" on public.watchlist_symbols;
drop policy if exists "news_read" on public.news_articles;
drop policy if exists "news_impacts_read" on public.news_impacts;
drop policy if exists "macro_read" on public.macro_events;

create policy "profiles_own" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "settings_own" on public.user_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "risk_own" on public.risk_limits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "broker_own" on public.broker_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_data_own" on public.user_data for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "watchlists_own" on public.watchlists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "alerts_own" on public.alerts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "automation_own" on public.automation_rules for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "audit_own" on public.orders_audit for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "journal_own" on public.trade_journal for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "packs_own" on public.intelligence_packs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "layouts_own" on public.workspace_layouts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "scores_own" on public.daily_scores for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "paper_own" on public.paper_fills for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "watchlist_symbols_own" on public.watchlist_symbols for all using (
  exists (
    select 1 from public.watchlists w
    where w.id = watchlist_id and w.user_id = auth.uid()
  )
) with check (
  exists (
    select 1 from public.watchlists w
    where w.id = watchlist_id and w.user_id = auth.uid()
  )
);

-- News tables readable by authenticated users
alter table public.news_articles enable row level security;
alter table public.news_impacts enable row level security;
alter table public.macro_events enable row level security;

create policy "news_read" on public.news_articles for select to authenticated using (true);
create policy "news_impacts_read" on public.news_impacts for select to authenticated using (true);
create policy "macro_read" on public.macro_events for select to authenticated using (true);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role, status, updated_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    'user',
    'active',
    now()
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

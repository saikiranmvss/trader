-- Roles, account status, auto-profile on signup. Run in Supabase SQL editor.

alter table public.profiles
  add column if not exists role text not null default 'user',
  add column if not exists status text not null default 'active',
  add column if not exists notes text,
  add column if not exists updated_at timestamptz not null default now();

do $$ begin
  alter table public.profiles drop constraint if exists profiles_role_check;
  alter table public.profiles add constraint profiles_role_check check (role in ('user', 'admin'));
exception when others then null;
end $$;

do $$ begin
  alter table public.profiles drop constraint if exists profiles_status_check;
  alter table public.profiles add constraint profiles_status_check check (status in ('active', 'disabled'));
exception when others then null;
end $$;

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

-- Backfill profiles for existing auth users
insert into public.profiles (id, display_name, role, status, updated_at)
select
  u.id,
  split_part(u.email, '@', 1),
  'user',
  'active',
  now()
from auth.users u
on conflict (id) do nothing;

-- Short links for shared routines (Routines > a routine > ⋮ > Share).
-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Each share saves a frozen copy of the routine. Only the person who shared it can add or remove it,
-- and anyone with the link's code can read that one copy (but can't list or search the others).

create table if not exists public.shared_routines (
  id text primary key check (id ~ '^[A-Za-z0-9]{8,16}$'),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null check (octet_length(data::text) < 100000),
  created_at timestamptz not null default now()
);

alter table public.shared_routines enable row level security;

drop policy if exists "share: owner adds" on public.shared_routines;
create policy "share: owner adds" on public.shared_routines
  for insert to authenticated with check (owner = auth.uid());

drop policy if exists "share: owner sees own" on public.shared_routines;
create policy "share: owner sees own" on public.shared_routines
  for select to authenticated using (owner = auth.uid());

drop policy if exists "share: owner removes" on public.shared_routines;
create policy "share: owner removes" on public.shared_routines
  for delete to authenticated using (owner = auth.uid());

-- Opening a link: read one routine by its code, without being able to list the table.
create or replace function public.get_shared_routine(code text)
returns jsonb language sql stable security definer set search_path = public
as $$ select data from public.shared_routines where id = code $$;

revoke all on function public.get_shared_routine(text) from public;
grant execute on function public.get_shared_routine(text) to anon, authenticated;

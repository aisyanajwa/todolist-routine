-- Rutinku: one row per user that holds all their app data
create table if not exists public.rutinku_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Only the signed-in owner can read or change their own row
alter table public.rutinku_state enable row level security;

create policy "Read own data" on public.rutinku_state
  for select using (auth.uid() = user_id);

create policy "Insert own data" on public.rutinku_state
  for insert with check (auth.uid() = user_id);

create policy "Update own data" on public.rutinku_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Let signed-in users reach the table through the Data API
-- (needed when "Grant API access to new tables automatically" is off)
grant select, insert, update on public.rutinku_state to authenticated;

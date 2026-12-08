-- MyRoutine: stores each user's Google refresh token.
-- RLS on with no policies = only the server function can read it, never the browser.
create table if not exists public.google_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);
alter table public.google_tokens enable row level security;

-- MyRoutine: keep the timer background photo in its own columns,
-- so the app downloads it only when the photo changes (not with every sync).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
alter table public.rutinku_state
  add column if not exists photo text,
  add column if not exists photo_v bigint not null default 0;

-- Forkcast: the pantry, the shopping list (ticks, answers, extras) and cooking progress, kept in your account
-- as well as on the phone, so they're there on a new phone and nothing is lost if the phone is.
-- Paste this into Supabase → SQL Editor → New query, and press Run. Running it twice is harmless.
-- Until it's run, the app keeps working exactly as before, with all of this on the phone only.

create table if not exists public.saved_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Which thing this is: 'pantry', 'list', 'cooking' or 'cooked'.
  name text not null check (name in ('pantry', 'list', 'cooking', 'cooked')),
  -- null means "nothing saved" (for example, not cooking anything right now).
  data jsonb,
  -- When it last changed, so the newest copy wins when two phones disagree.
  updated_at timestamptz not null default now(),
  primary key (user_id, name)
);

-- Row Level Security: each person can only see and change their own.
alter table public.saved_data enable row level security;

drop policy if exists "Read my own saved data" on public.saved_data;
create policy "Read my own saved data" on public.saved_data
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Add my own saved data" on public.saved_data;
create policy "Add my own saved data" on public.saved_data
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Change my own saved data" on public.saved_data;
create policy "Change my own saved data" on public.saved_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Delete my own saved data" on public.saved_data;
create policy "Delete my own saved data" on public.saved_data
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Let signed-in people use it (Supabase no longer does this by itself for new tables). See 0005.
grant select, insert, update, delete on public.saved_data to authenticated;

-- Forkcast: let the app read and write your plan and saved things.
-- Supabase stopped opening new tables to apps automatically in 2026: a table now needs a "grant"
-- before signed-in people can use it, even with the Row Level Security rules in place. Without it,
-- saving fails quietly with "permission denied" and the tables stay empty.
-- Paste this into Supabase → SQL Editor → New query, and press Run. Running it twice is harmless.
-- It also makes the plans table if 0001 was never run in this project.

create table if not exists public.plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.plans enable row level security;

drop policy if exists "Read my own plan" on public.plans;
create policy "Read my own plan" on public.plans
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Add my own plan" on public.plans;
create policy "Add my own plan" on public.plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Change my own plan" on public.plans;
create policy "Change my own plan" on public.plans
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Delete my own plan" on public.plans;
create policy "Delete my own plan" on public.plans
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Only signed-in people, and the rules above still mean each person only sees their own rows.
grant select, insert, update, delete on public.plans to authenticated;
grant select, insert, update, delete on public.saved_data to authenticated;

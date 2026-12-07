-- Forkcast: where each person's plan is kept.
-- Paste this into Supabase → SQL Editor → New query, and press Run. Running it twice is harmless.

create table if not exists public.plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan jsonb not null,
  updated_at timestamptz not null default now()
);

-- Row Level Security: each person can only see and change their own plan.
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

-- Let signed-in people use it (Supabase no longer does this by itself for new tables). See 0005.
grant select, insert, update, delete on public.plans to authenticated;

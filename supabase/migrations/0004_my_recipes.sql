-- Forkcast: keep the recipes you add yourself (from a link, typed in, or step by step) in your account,
-- in the same table as the pantry and shopping list (0002, 0003).
-- Paste this into Supabase → SQL Editor → New query, and press Run. Running it twice is harmless.
-- Until it's run, the app keeps working, with your recipes on the phone only. They go up to your
-- account the next time you open the app after it's run.

alter table public.saved_data drop constraint if exists saved_data_name_check;
alter table public.saved_data
  add constraint saved_data_name_check
  check (name in ('pantry', 'list', 'cooking', 'cooked', 'preferences', 'samples', 'recipes'));

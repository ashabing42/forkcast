-- Forkcast: also keep your getting-started answers (diet, kitchen, number of people) and the sample recipes
-- you deleted in your account, in the same table as the pantry and shopping list (0002).
-- Paste this into Supabase → SQL Editor → New query, and press Run. Running it twice is harmless.
-- Until it's run, the app keeps working, with these two on the phone only.

alter table public.saved_data drop constraint if exists saved_data_name_check;
alter table public.saved_data
  add constraint saved_data_name_check
  check (name in ('pantry', 'list', 'cooking', 'cooked', 'preferences', 'samples'));

-- Stage 8e: first-run welcome. onboarded_at is set when the user finishes or skips the welcome,
-- so it doesn't pop up again on another device. Safe to run more than once: only adds.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'onboarded_at'
  ) then
    alter table public.profiles add column onboarded_at timestamptz;
    -- People who already use the app don't need the welcome: mark them once, when the column is born.
    update public.profiles set onboarded_at = now() where onboarded_at is null;
  end if;
end $$;

grant update (onboarded_at) on public.profiles to authenticated;

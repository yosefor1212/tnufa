-- שלב 9ג: שעות עבודה בפרופיל, בשביל "סדר לי את היום". ברירת מחדל 09:00–18:00.
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

alter table public.profiles add column if not exists work_start time not null default '09:00';
alter table public.profiles add column if not exists work_end time not null default '18:00';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_work_hours_valid') then
    alter table public.profiles add constraint profiles_work_hours_valid check (work_end > work_start);
  end if;
end $$;

grant update (work_start, work_end) on public.profiles to authenticated;

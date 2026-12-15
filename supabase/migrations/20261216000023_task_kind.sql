-- שלב 11ב: סוג למשימה: משימה (ברירת מחדל), פגישה או תזכורת. משפיע על התצוגה, על הסינון ועל היומן.
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.
alter table public.tasks add column if not exists kind text not null default 'task';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_kind_valid') then
    alter table public.tasks add constraint tasks_kind_valid check (kind in ('task', 'meeting', 'reminder'));
  end if;
end $$;

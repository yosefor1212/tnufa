-- שלב 9א: שדות תכנון אופציונליים למשימה.
-- דחיפות (urgent / medium / general), יום ושעה לביצוע (נפרדים מתאריך היעד due_on) ומשך בדקות.
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

alter table public.tasks add column if not exists urgency text;
alter table public.tasks add column if not exists scheduled_on date;
alter table public.tasks add column if not exists scheduled_at time;
alter table public.tasks add column if not exists duration_min smallint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_planning_valid') then
    alter table public.tasks add constraint tasks_planning_valid check (
      (urgency is null or urgency in ('urgent', 'medium', 'general'))
      and (duration_min is null or duration_min between 5 and 600)
      -- שעה בלי יום לא אומרת כלום
      and (scheduled_at is null or scheduled_on is not null)
    );
  end if;
end $$;

-- "היום" מציג גם משימות שתוכננו להיום או לפני כן
create index if not exists tasks_scheduled_open_idx
  on public.tasks (scheduled_on) where status = 'open' and scheduled_on is not null;

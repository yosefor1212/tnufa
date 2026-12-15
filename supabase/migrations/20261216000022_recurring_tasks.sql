-- שלב 11א: משימות חוזרות. החוק והתבנית (שם, דחיפות, משך, תזכורת) נשמרים על המשימה עצמה ב־recurrence,
-- כך ש"רק הפעם" משנה את המשימה, ו"כל הבאות" משנה גם את התבנית. כל המופעים של סדרה חולקים series_id.
-- סימון "בוצע" יוצר את המופע הבא (בשרת), ו־prev_task_id מונע יצירה כפולה.
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

alter table public.tasks add column if not exists recurrence jsonb;
alter table public.tasks add column if not exists series_id uuid;
alter table public.tasks add column if not exists prev_task_id uuid references public.tasks (id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_recurrence_valid') then
    alter table public.tasks add constraint tasks_recurrence_valid check (
      recurrence is null or (
        jsonb_typeof(recurrence) = 'object'
        and recurrence ->> 'freq' in ('daily', 'weekly', 'monthly', 'yearly')
        and coalesce((recurrence ->> 'interval')::int, 1) between 1 and 365
        and series_id is not null
      )
    );
  end if;
end $$;

create unique index if not exists tasks_prev_task_idx on public.tasks (prev_task_id) where prev_task_id is not null;
create index if not exists tasks_series_idx on public.tasks (series_id) where series_id is not null;

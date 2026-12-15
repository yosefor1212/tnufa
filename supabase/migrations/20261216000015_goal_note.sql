-- תיקון טופס המטרה: הערה חופשית למצב הנוכחי (למשל "25 לידים פוטנציאליים"),
-- נפרדת מהמספר "איפה אנחנו עכשיו". לא חובה. בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

alter table public.items add column if not exists goal_note text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'items_goal_note_length') then
    alter table public.items add constraint items_goal_note_length
      check (goal_note is null or char_length(goal_note) <= 200);
  end if;
end $$;

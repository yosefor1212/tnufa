-- שלב 9ו: הגדרות הנגישות של המשתמש (גודל טקסט, ניגודיות, הדגשת קישורים...), כדי שיחזרו בכל מכשיר.
-- נשמר גם במכשיר; כאן רק למי שמחובר. בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

alter table public.profiles add column if not exists a11y_prefs jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_a11y_prefs_object') then
    alter table public.profiles add constraint profiles_a11y_prefs_object
      check (jsonb_typeof(a11y_prefs) = 'object' and pg_column_size(a11y_prefs) < 1000);
  end if;
end $$;

grant update (a11y_prefs) on public.profiles to authenticated;

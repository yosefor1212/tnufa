-- שלב 9ב: תזכורת למשימה בטלפון (Web Push).
-- remind: 'at' (בזמן), 'before10' / 'before15' (דקות לפני), 'morning' (בבוקר של יום הביצוע).
-- remind_user_id: מי ביקש את התזכורת (נקבע בשרת). reminded_at: מתי נשלחה (נקבע רק ע"י ה־cron).
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

alter table public.tasks add column if not exists remind text;
alter table public.tasks add column if not exists remind_user_id uuid references public.profiles(id) on delete set null;
alter table public.tasks add column if not exists reminded_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_remind_valid') then
    alter table public.tasks add constraint tasks_remind_valid
      check (remind is null or remind in ('at', 'before10', 'before15', 'morning'));
  end if;
end $$;

-- The reminder follows the plan: no day = no reminder; "at"/"before" need an hour.
-- The person who turns it on gets it. Only the server (no auth.uid()) marks it as sent.
create or replace function public.tasks_reminder_normalize()
returns trigger
language plpgsql set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_changed boolean;
begin
  if new.remind is not null
     and (new.scheduled_on is null or (new.remind <> 'morning' and new.scheduled_at is null)) then
    new.remind := null;
  end if;

  if new.remind is null then
    new.remind_user_id := null;
    new.reminded_at := null;
    return new;
  end if;

  v_changed := tg_op = 'INSERT'
    or new.remind is distinct from old.remind
    or new.scheduled_on is distinct from old.scheduled_on
    or new.scheduled_at is distinct from old.scheduled_at;

  if v_user is not null then
    if tg_op = 'INSERT' or new.remind is distinct from old.remind
       or new.remind_user_id is distinct from old.remind_user_id then
      new.remind_user_id := v_user;
    end if;
    new.reminded_at := case when v_changed or tg_op = 'INSERT' then null else old.reminded_at end;
  elsif v_changed and tg_op = 'UPDATE' and new.reminded_at is not distinct from old.reminded_at then
    new.reminded_at := null;
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'tasks_reminder_normalize') then
    create trigger tasks_reminder_normalize
      before insert or update on public.tasks
      for each row execute function public.tasks_reminder_normalize();
  end if;
end $$;

-- The reminders job scans only pending reminders
create index if not exists tasks_remind_pending_idx
  on public.tasks (scheduled_on) where remind is not null and reminded_at is null and status = 'open';

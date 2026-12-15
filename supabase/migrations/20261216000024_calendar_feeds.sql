-- שלב 11ג: קישור יומן אישי (ICS) לכל משתמש. הקישור הוא הסוד: מי שיש לו אותו רואה את המשימות שלי ביומן.
-- אפשר לחדש (הישן מפסיק לעבוד מיד) או לבטל. ה־feed עצמו נקרא בשרת עם המפתח הסודי, לפי הטוקן.
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

create table if not exists public.calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index if not exists calendar_feeds_one_active_idx
  on public.calendar_feeds (user_id) where revoked_at is null;

alter table public.calendar_feeds enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'calendar_feeds' and policyname = 'calendar_feeds_read_own') then
    create policy calendar_feeds_read_own on public.calendar_feeds for select to authenticated
      using (user_id = auth.uid());
  end if;
end $$;
grant select on public.calendar_feeds to authenticated;
grant select, insert, update on public.calendar_feeds to service_role;

-- A new link: the old one stops working at once.
create or replace function public.renew_calendar_feed()
returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  t uuid;
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  update public.calendar_feeds set revoked_at = now() where user_id = me and revoked_at is null;
  insert into public.calendar_feeds (user_id) values (me) returning token into t;
  return t;
end;
$$;

create or replace function public.revoke_calendar_feed()
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.calendar_feeds set revoked_at = now() where user_id = auth.uid() and revoked_at is null;
end;
$$;

revoke all on function public.renew_calendar_feed() from public;
revoke all on function public.revoke_calendar_feed() from public;
grant execute on function public.renew_calendar_feed() to authenticated;
grant execute on function public.revoke_calendar_feed() to authenticated;

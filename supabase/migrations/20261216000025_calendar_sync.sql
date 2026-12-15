-- שלב 11ד: תשתית לסנכרון דו־כיווני עם Google Calendar. כבוי (GOOGLE_CALENDAR_SYNC_ENABLED).
-- החיבור נפרד מהכניסה עם Google: הרשאת היומן לא נוספת ל־OAuth של ההתחברות.
-- הטוקנים נשמרים רק לשרת (המפתח הסודי): למשתמש אין גישה לטבלאות, רק לסטטוס דרך פונקציה.
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

create table if not exists public.calendar_connections (
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('google')),
  calendar_id text not null default 'primary',
  -- encrypted by the app (CALENDAR_TOKEN_KEY) before it is stored
  refresh_token_enc text,
  sync_token text,
  connected_at timestamptz not null default now(),
  last_synced_at timestamptz,
  last_error text,
  primary key (user_id, provider)
);

-- which Tnufa task is which calendar event
create table if not exists public.task_calendar_links (
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('google')),
  external_id text not null,
  etag text,
  synced_at timestamptz not null default now(),
  primary key (task_id, user_id, provider)
);
create unique index if not exists task_calendar_links_external_idx
  on public.task_calendar_links (user_id, provider, external_id);

alter table public.calendar_connections enable row level security;
alter table public.task_calendar_links enable row level security;
grant select, insert, update, delete on public.calendar_connections, public.task_calendar_links to service_role;

-- What the settings screen may know: connected or not, and when it last synced. No tokens.
create or replace function public.my_calendar_connection()
returns table (provider text, connected_at timestamptz, last_synced_at timestamptz, last_error text)
language sql stable security definer set search_path = public as $$
  select c.provider, c.connected_at, c.last_synced_at, c.last_error
  from public.calendar_connections c
  where c.user_id = auth.uid();
$$;
revoke all on function public.my_calendar_connection() from public;
grant execute on function public.my_calendar_connection() to authenticated;

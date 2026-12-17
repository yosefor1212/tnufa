-- Stage 3 part 6: monthly quota of AI assistant requests. One row per user per month.
-- The limit is decided here, not by the caller: the free plan gets a small trial quota, a paid
-- plan (or the free month) a larger one. Numbers are in docs/decisions.md and can be changed
-- by replacing ai_monthly_limit(). Adds objects only. Safe to run again.

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  used integer not null default 0 check (used >= 0),
  primary key (user_id, month)
);

alter table public.ai_usage enable row level security;

drop policy if exists ai_usage_select on public.ai_usage;
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (user_id = auth.uid());

grant select on public.ai_usage to authenticated;
grant select, insert, update, delete on public.ai_usage to service_role;

-- How many assistant requests a user may make in a month.
create or replace function public.ai_monthly_limit(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p.plan <> 'free' or coalesce(p.trial_ends_at > now(), false) then 100
    else 5
  end
  from public.profiles p
  where p.id = p_user;
$$;

-- Uses one request from my quota. Returns the number left after it, or -1 when none was left
-- (nothing is counted then). The month is in Israel time.
create or replace function public.consume_ai_request()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  m text := to_char(now() at time zone 'Asia/Jerusalem', 'YYYY-MM');
  lim integer;
  now_used integer;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  lim := coalesce(public.ai_monthly_limit(uid), 5);
  insert into public.ai_usage (user_id, month, used) values (uid, m, 0)
    on conflict (user_id, month) do nothing;
  update public.ai_usage set used = used + 1
    where user_id = uid and month = m and used < lim
    returning used into now_used;
  if now_used is null then
    return -1;
  end if;
  return lim - now_used;
end;
$$;

revoke all on function public.consume_ai_request() from public;
grant execute on function public.consume_ai_request() to authenticated;
revoke all on function public.ai_monthly_limit(uuid) from public;
grant execute on function public.ai_monthly_limit(uuid) to service_role;

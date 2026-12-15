-- שלב 8: כל קובצי ה-SQL ברצף אחד (0007 עד 0012). בטוח להריץ יותר מפעם אחת. בלי drop ובלי מחיקת נתונים.

-- ===== 20261215000007_goals_and_due_dates.sql =====
-- Stage 8a: a measurable goal per item (all optional) and a due date per task.
-- Safe to run more than once: only adds, never drops or deletes.

alter type public.item_event_kind add value if not exists 'goal';
alter type public.item_event_kind add value if not exists 'goal_progress';
alter type public.item_event_kind add value if not exists 'task_due';

alter table public.items add column if not exists goal_text text;
alter table public.items add column if not exists goal_target numeric;
alter table public.items add column if not exists goal_current numeric;
alter table public.items add column if not exists goal_unit text;
alter table public.items add column if not exists goal_due_on date;

alter table public.tasks add column if not exists due_on date;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'items_goal_valid') then
    alter table public.items add constraint items_goal_valid check (
      (goal_text is null or length(goal_text) <= 300)
      and (goal_unit is null or length(goal_unit) <= 30)
      and (goal_target is null or goal_target > 0)
      and (goal_current is null or goal_current >= 0)
    );
  end if;
end $$;

create index if not exists tasks_due_open_idx on public.tasks (due_on) where status = 'open' and due_on is not null;

-- History: the item trigger now also logs goal changes ('goal') and progress updates ('goal_progress').
create or replace function public.items_after_update()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
begin
  if new.stage <> old.stage then
    insert into public.item_events (item_id, kind, from_value, to_value, user_id)
    values (new.id, 'stage', old.stage::text, new.stage::text, v_user);
  end if;
  if new.type <> old.type then
    insert into public.item_events (item_id, kind, from_value, to_value, user_id)
    values (new.id, 'type', old.type::text, new.type::text, v_user);
  end if;
  if new.is_paused and not old.is_paused then
    insert into public.item_events (item_id, kind, from_value, user_id)
    values (new.id, 'pause', new.stage::text, v_user);
  elsif old.is_paused and not new.is_paused then
    insert into public.item_events (item_id, kind, to_value, user_id)
    values (new.id, 'resume', new.stage::text, v_user);
  end if;
  if new.archived_at is not null and old.archived_at is null then
    insert into public.item_events (item_id, kind, user_id) values (new.id, 'archive', v_user);
  elsif new.archived_at is null and old.archived_at is not null then
    insert into public.item_events (item_id, kind, user_id) values (new.id, 'restore', v_user);
  end if;
  if new.name <> old.name then
    insert into public.item_events (item_id, kind, from_value, to_value, user_id)
    values (new.id, 'rename', old.name, new.name, v_user);
  end if;
  if new.description is distinct from old.description or new.notes is distinct from old.notes then
    insert into public.item_events (item_id, kind, user_id) values (new.id, 'details', v_user);
  end if;
  if new.next_task_id is distinct from old.next_task_id and new.next_task_id is not null then
    insert into public.item_events (item_id, kind, to_value, task_id, user_id)
    select new.id, 'next_task', t.title, t.id, v_user from public.tasks t where t.id = new.next_task_id;
  end if;
  if new.goal_text is distinct from old.goal_text
     or new.goal_target is distinct from old.goal_target
     or new.goal_unit is distinct from old.goal_unit
     or new.goal_due_on is distinct from old.goal_due_on then
    insert into public.item_events (item_id, kind, to_value, user_id)
    values (new.id, 'goal', new.goal_text, v_user);
  elsif new.goal_current is distinct from old.goal_current then
    insert into public.item_events (item_id, kind, from_value, to_value, user_id)
    values (new.id, 'goal_progress', old.goal_current::text, new.goal_current::text, v_user);
  end if;
  return new;
end;
$$;

-- History: the task trigger now also logs due-date changes ('task_due', from/to as YYYY-MM-DD).
create or replace function public.tasks_log_activity()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.item_events (item_id, kind, to_value, task_id, user_id)
    values (new.item_id, 'task_create', new.title, new.id, coalesce(v_user, new.created_by));
    return new;
  end if;

  if tg_op = 'DELETE' then
    if exists (select 1 from public.items where id = old.item_id) then
      insert into public.item_events (item_id, kind, to_value, task_id, user_id)
      values (old.item_id, 'task_delete', old.title, old.id, v_user);
    end if;
    return old;
  end if;

  if new.status = 'done' and old.status = 'open' then
    insert into public.item_events (item_id, kind, to_value, task_id, user_id)
    values (new.item_id, 'task_complete', new.title, new.id, coalesce(v_user, new.completed_by));
  elsif new.status = 'open' and old.status = 'done' then
    insert into public.item_events (item_id, kind, to_value, task_id, user_id)
    values (new.item_id, 'task_reopen', new.title, new.id, v_user);
  end if;
  if new.title <> old.title then
    insert into public.item_events (item_id, kind, from_value, to_value, task_id, user_id)
    values (new.item_id, 'task_rename', old.title, new.title, new.id, v_user);
  end if;
  if new.assignee_id is distinct from old.assignee_id then
    insert into public.item_events (item_id, kind, from_value, to_value, task_id, user_id)
    values (new.item_id, 'task_assign', old.assignee_id::text, new.assignee_id::text, new.id, v_user);
  end if;
  if new.due_on is distinct from old.due_on then
    insert into public.item_events (item_id, kind, from_value, to_value, task_id, user_id)
    values (new.item_id, 'task_due', old.due_on::text, new.due_on::text, new.id, v_user);
  end if;
  return new;
end;
$$;

-- ===== 20261215000008_scorecard.sql =====
-- Stage 8b: a scorecard per item, 7 questions scored 1–5 (all optional until filled in).
-- "cost" is reversed by its wording: cheap to reach the market = 5.
-- Safe to run more than once: only adds, never drops or deletes.

alter type public.item_event_kind add value if not exists 'score';

alter table public.items add column if not exists score_need smallint;
alter table public.items add column if not exists score_payer smallint;
alter table public.items add column if not exists score_cost smallint;
alter table public.items add column if not exists score_profit smallint;
alter table public.items add column if not exists score_edge smallint;
alter table public.items add column if not exists score_scale smallint;
alter table public.items add column if not exists score_independence smallint;
alter table public.items add column if not exists scored_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'items_scores_range') then
    alter table public.items add constraint items_scores_range check (
      coalesce(score_need, 1) between 1 and 5
      and coalesce(score_payer, 1) between 1 and 5
      and coalesce(score_cost, 1) between 1 and 5
      and coalesce(score_profit, 1) between 1 and 5
      and coalesce(score_edge, 1) between 1 and 5
      and coalesce(score_scale, 1) between 1 and 5
      and coalesce(score_independence, 1) between 1 and 5
    );
  end if;
end $$;

-- Total out of 35 when all 7 are answered, otherwise null.
create or replace function public.item_score_total(i public.items)
returns integer
language sql immutable as $$
  select case
    when i.score_need is null or i.score_payer is null or i.score_cost is null
      or i.score_profit is null or i.score_edge is null or i.score_scale is null
      or i.score_independence is null then null
    else i.score_need + i.score_payer + i.score_cost + i.score_profit
      + i.score_edge + i.score_scale + i.score_independence
  end
$$;
grant execute on function public.item_score_total(public.items) to authenticated;

-- Log a scorecard change once per update ('score', to_value = the new total or empty), and stamp scored_at.
create or replace function public.items_score_before_update()
returns trigger
language plpgsql as $$
begin
  if (new.score_need, new.score_payer, new.score_cost, new.score_profit, new.score_edge,
      new.score_scale, new.score_independence)
     is distinct from
     (old.score_need, old.score_payer, old.score_cost, old.score_profit, old.score_edge,
      old.score_scale, old.score_independence) then
    new.scored_at := now();
  end if;
  return new;
end;
$$;

create or replace function public.items_score_after_update()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.scored_at is distinct from old.scored_at then
    insert into public.item_events (item_id, kind, to_value, user_id)
    values (new.id, 'score', public.item_score_total(new)::text, auth.uid());
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'items_score_before_update') then
    create trigger items_score_before_update before update on public.items
      for each row execute function public.items_score_before_update();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'items_score_after_update') then
    create trigger items_score_after_update after update on public.items
      for each row execute function public.items_score_after_update();
  end if;
end $$;

-- ===== 20261215000009_parking.sql =====
-- Stage 8c: "parking". A NEW item starts parked (outside the active list) and can be activated
-- after N days (default 7) or once its scorecard is complete (both configurable per user).
-- Existing items stay active. A gentle limit on active items (default 3) is shown in the app.
-- Safe to run more than once: only adds, never drops or deletes.

alter type public.item_event_kind add value if not exists 'park';
alter type public.item_event_kind add value if not exists 'unpark';

-- Existing rows get false (stay active); from now on new rows default to parked.
alter table public.items add column if not exists parked boolean not null default false;
alter table public.items alter column parked set default true;

alter table public.profiles add column if not exists parking_days integer not null default 7;
alter table public.profiles add column if not exists parking_score_unlock boolean not null default true;
alter table public.profiles add column if not exists active_limit integer not null default 3;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_parking_valid') then
    alter table public.profiles add constraint profiles_parking_valid check (
      parking_days between 0 and 90 and active_limit between 1 and 50
    );
  end if;
end $$;

-- When can a parked item be activated? (the app shows the same rule)
create or replace function public.item_can_unpark(i public.items)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select now() >= i.created_at + make_interval(days => p.parking_days)
         or (p.parking_score_unlock and public.item_score_total(i) is not null)
     from public.profiles p where p.id = i.owner_id),
    true)
$$;
revoke all on function public.item_can_unpark(public.items) from public;
grant execute on function public.item_can_unpark(public.items) to authenticated;

create or replace function public.items_parking_guard()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.parked and not new.parked and not public.item_can_unpark(new) then
    raise exception 'parking_locked' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function public.items_parking_log()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.parked and not old.parked then
    insert into public.item_events (item_id, kind, user_id) values (new.id, 'park', auth.uid());
  elsif old.parked and not new.parked then
    insert into public.item_events (item_id, kind, user_id) values (new.id, 'unpark', auth.uid());
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'items_parking_guard') then
    create trigger items_parking_guard before update of parked on public.items
      for each row execute function public.items_parking_guard();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'items_parking_log') then
    create trigger items_parking_log after update of parked on public.items
      for each row execute function public.items_parking_log();
  end if;
end $$;

-- New profile settings are editable by the user (column-level grant, like 0005).
grant update (parking_days, parking_score_unlock, active_limit) on public.profiles to authenticated;

-- ===== 20261215000010_weekly_review.sql =====
-- Stage 8d: weekly review. Up to 3 focus items per week, and an optional weekly summary email.
-- Safe to run more than once: only adds, never drops or deletes.

create table if not exists public.weekly_focus (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- first day of the week the focus is for (by the user's week start)
  week_of date not null,
  item_id uuid not null references public.items (id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  created_at timestamptz not null default now(),
  primary key (user_id, week_of, position),
  unique (user_id, week_of, item_id)
);
create index if not exists weekly_focus_item_idx on public.weekly_focus (item_id);

alter table public.weekly_focus enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'weekly_focus' and policyname = 'weekly_focus_select_own') then
    create policy weekly_focus_select_own on public.weekly_focus
      for select to authenticated using (user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'weekly_focus' and policyname = 'weekly_focus_insert_own') then
    create policy weekly_focus_insert_own on public.weekly_focus
      for insert to authenticated
      with check (user_id = auth.uid() and public.is_item_member(item_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'weekly_focus' and policyname = 'weekly_focus_delete_own') then
    create policy weekly_focus_delete_own on public.weekly_focus
      for delete to authenticated using (user_id = auth.uid());
  end if;
end $$;

grant select, insert, delete on public.weekly_focus to authenticated;

-- Weekly summary email (Friday morning, Israel time). Off unless the user turns it on.
alter table public.profiles add column if not exists weekly_email boolean not null default false;
grant update (weekly_email) on public.profiles to authenticated;

-- ===== 20261215000011_onboarding.sql =====
-- Stage 8e: first-run welcome. onboarded_at is set when the user finishes or skips the welcome,
-- so it doesn't pop up again on another device. Safe to run more than once: only adds.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'onboarded_at'
  ) then
    alter table public.profiles add column onboarded_at timestamptz;
    -- People who already use the app don't need the welcome: mark them once, when the column is born.
    update public.profiles set onboarded_at = now() where onboarded_at is null;
  end if;
end $$;

grant update (onboarded_at) on public.profiles to authenticated;

-- ===== 20261215000012_push.sql =====
-- Stage 8f: Web Push notifications to the installed app (phone or computer).
-- A subscription per device, saved only when the user turns notifications on.
-- Safe to run more than once: only adds, never drops or deletes.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_select_own') then
    create policy push_select_own on public.push_subscriptions
      for select to authenticated using (user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_insert_own') then
    create policy push_insert_own on public.push_subscriptions
      for insert to authenticated with check (user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_delete_own') then
    create policy push_delete_own on public.push_subscriptions
      for delete to authenticated using (user_id = auth.uid());
  end if;
end $$;

grant select, insert, delete on public.push_subscriptions to authenticated;

-- What to send (both on by default; nothing is sent until a device is subscribed).
alter table public.profiles add column if not exists push_morning boolean not null default true;
alter table public.profiles add column if not exists push_overdue boolean not null default true;
grant update (push_morning, push_overdue) on public.profiles to authenticated;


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

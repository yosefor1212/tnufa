-- Tnufa: full activity log for items — who did what, and when.
-- In addition to stage/type/pause/archive, record task actions and edits,
-- so on a shared item every participant sees who completed, reopened,
-- added or deleted what.

alter type public.item_event_kind add value if not exists 'rename';
alter type public.item_event_kind add value if not exists 'details';
alter type public.item_event_kind add value if not exists 'next_task';
alter type public.item_event_kind add value if not exists 'task_create';
alter type public.item_event_kind add value if not exists 'task_complete';
alter type public.item_event_kind add value if not exists 'task_reopen';
alter type public.item_event_kind add value if not exists 'task_rename';
alter type public.item_event_kind add value if not exists 'task_assign';
alter type public.item_event_kind add value if not exists 'task_delete';

-- The task an event is about. No foreign key: the log outlives deleted tasks.
alter table public.item_events add column if not exists task_id uuid;

-- ---------------------------------------------------------------------------
-- Item edits: name, description/notes, next step
-- ---------------------------------------------------------------------------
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
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Task actions
-- ---------------------------------------------------------------------------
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
    -- skip when the whole item is being deleted (cascade)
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
    -- from/to hold the user ids; the app shows their names
    insert into public.item_events (item_id, kind, from_value, to_value, task_id, user_id)
    values (new.item_id, 'task_assign', old.assignee_id::text, new.assignee_id::text, new.id, v_user);
  end if;
  return new;
end;
$$;

create trigger tasks_log_activity
  after insert or update or delete on public.tasks
  for each row execute function public.tasks_log_activity();

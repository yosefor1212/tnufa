-- 18 (stage 2 part 1): task states and dependencies. Re-runnable; nothing is dropped or deleted.
--   לביצוע = open, no work_state        בתהליך = open + work_state 'doing'
--   ממתינה = open + 'waiting' (+ reason)  הושלמה = done        בוטלה = cancelled (a new status value)
-- A cancelled task is neither open nor done, so every existing "open" / "done" query ignores it.

alter type public.task_status add value if not exists 'cancelled';

alter table public.tasks add column if not exists work_state text;
alter table public.tasks add column if not exists waiting_reason text;
alter table public.tasks add column if not exists waiting_note text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_work_state_valid') then
    alter table public.tasks add constraint tasks_work_state_valid
      check (work_state is null or work_state in ('doing', 'waiting'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'tasks_waiting_reason_valid') then
    alter table public.tasks add constraint tasks_waiting_reason_valid
      check (waiting_reason is null or waiting_reason in ('answer', 'partner', 'blocked'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'tasks_waiting_note_length') then
    alter table public.tasks add constraint tasks_waiting_note_length
      check (waiting_note is null or char_length(waiting_note) <= 300);
  end if;
end
$$;

-- The completion rule now also knows "cancelled" (compared as text: a new enum value cannot be used
-- in the transaction that adds it).
alter table public.tasks drop constraint if exists tasks_completion_consistent;
alter table public.tasks add constraint tasks_completion_consistent check (
  (status::text = 'open' and completed_at is null and completed_by is null)
  or (status::text = 'done' and completed_at is not null)
  or (status::text = 'cancelled' and completed_at is null and completed_by is null)
);

-- A reason and a note belong only to a waiting task; a finished or cancelled task has no work state.
create or replace function public.tasks_before_write()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.item_id <> old.item_id then
      raise exception 'task cannot move to another item' using errcode = '42501';
    end if;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;

  if new.assignee_id is not null and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id)
     and not exists (
       select 1 from public.item_members where item_id = new.item_id and user_id = new.assignee_id
     ) then
    raise exception 'assignee must be a member of the item' using errcode = '23514';
  end if;

  if new.status::text <> 'open' then
    new.work_state := null;
  end if;
  if new.work_state is distinct from 'waiting' then
    new.waiting_reason := null;
    new.waiting_note := null;
  end if;

  if new.status::text = 'done' and (tg_op = 'INSERT' or old.status::text <> 'done') then
    new.completed_at := now();
    new.completed_by := coalesce(auth.uid(), new.completed_by);
  elsif new.status::text in ('open', 'cancelled') then
    new.completed_at := null;
    new.completed_by := null;
  elsif tg_op = 'UPDATE' then
    -- still done: keep the original completion data
    new.completed_at := old.completed_at;
    new.completed_by := old.completed_by;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Dependencies: "this task waits for that one" (same item only, no cycles)
-- ---------------------------------------------------------------------------
create table if not exists public.task_dependencies (
  task_id uuid not null references public.tasks (id) on delete cascade,
  depends_on_id uuid not null references public.tasks (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (task_id, depends_on_id),
  check (task_id <> depends_on_id)
);

create index if not exists task_dependencies_depends_on on public.task_dependencies (depends_on_id);

create or replace function public.task_dependencies_check()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select item_id from public.tasks where id = new.task_id)
     is distinct from (select item_id from public.tasks where id = new.depends_on_id) then
    raise exception 'dependency must be inside one item' using errcode = '23514';
  end if;
  -- no cycle: the task we depend on must not (even through others) depend on this task
  if exists (
    with recursive chain(id) as (
      select d.depends_on_id from public.task_dependencies d where d.task_id = new.depends_on_id
      union
      select d.depends_on_id from public.task_dependencies d join chain c on d.task_id = c.id
    )
    select 1 from chain where id = new.task_id
  ) then
    raise exception 'dependency cycle' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists task_dependencies_check on public.task_dependencies;
create trigger task_dependencies_check before insert on public.task_dependencies
  for each row execute function public.task_dependencies_check();

alter table public.task_dependencies enable row level security;

drop policy if exists task_dependencies_select on public.task_dependencies;
create policy task_dependencies_select on public.task_dependencies for select to authenticated
  using (public.is_item_member(public.task_item_id(task_id)));

drop policy if exists task_dependencies_insert on public.task_dependencies;
create policy task_dependencies_insert on public.task_dependencies for insert to authenticated
  with check (public.can_edit_item(public.task_item_id(task_id)));

drop policy if exists task_dependencies_delete on public.task_dependencies;
create policy task_dependencies_delete on public.task_dependencies for delete to authenticated
  using (public.can_edit_item(public.task_item_id(task_id)));

grant select, insert, delete on public.task_dependencies to authenticated;
grant select, insert, update, delete on public.task_dependencies to service_role;

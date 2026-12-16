-- 18 (stage 1, data layer only, no UI yet): projects inside an item, a manual importance order,
-- "in focus now" with an optional end date, and a "not relevant" state.
-- Re-runnable; nothing is dropped or deleted. Existing tasks move to a "כללי" project of their item.

-- ---------------------------------------------------------------------------
-- Items: manual order, focus now, not relevant
-- ---------------------------------------------------------------------------
alter table public.items add column if not exists importance_rank integer;
alter table public.items add column if not exists focus_now boolean not null default false;
alter table public.items add column if not exists focus_until date;
alter table public.items add column if not exists not_relevant_at timestamptz;

create index if not exists items_owner_rank on public.items (owner_id, importance_rank);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  is_default boolean not null default false,
  position integer not null default 0,
  archived_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists projects_item on public.projects (item_id, position);
-- One default ("כללי") project per item.
create unique index if not exists projects_one_default
  on public.projects (item_id) where is_default;

alter table public.projects enable row level security;

drop policy if exists projects_select on public.projects;
create policy projects_select on public.projects for select to authenticated
  using (public.is_item_member(item_id));

drop policy if exists projects_insert on public.projects;
create policy projects_insert on public.projects for insert to authenticated
  with check (public.can_edit_item(item_id));

drop policy if exists projects_update on public.projects;
create policy projects_update on public.projects for update to authenticated
  using (public.can_edit_item(item_id)) with check (public.can_edit_item(item_id));

-- The default project cannot be deleted by hand (it goes only with its item).
drop policy if exists projects_delete on public.projects;
create policy projects_delete on public.projects for delete to authenticated
  using (public.can_edit_item(item_id) and not is_default);

grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.projects to service_role;

-- ---------------------------------------------------------------------------
-- Tasks belong to a project (nullable: old code keeps working before and after)
-- ---------------------------------------------------------------------------
alter table public.tasks add column if not exists project_id uuid
  references public.projects (id) on delete set null;
create index if not exists tasks_project on public.tasks (project_id);

-- Returns the item's default project, creating it when missing.
create or replace function public.ensure_default_project(p_item uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  found_id uuid;
begin
  select id into found_id from public.projects where item_id = p_item and is_default limit 1;
  if found_id is not null then
    return found_id;
  end if;
  insert into public.projects (item_id, name, is_default)
    values (p_item, 'כללי', true)
    on conflict do nothing
    returning id into found_id;
  if found_id is null then
    select id into found_id from public.projects where item_id = p_item and is_default limit 1;
  end if;
  return found_id;
end;
$$;

revoke all on function public.ensure_default_project(uuid) from public;

-- A new item gets its "כללי" project.
create or replace function public.items_default_project()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.ensure_default_project(new.id);
  return new;
end;
$$;

drop trigger if exists items_default_project on public.items;
create trigger items_default_project after insert on public.items
  for each row execute function public.items_default_project();

-- A new task without a project goes to its item's "כללי" project, and a project must be of the
-- same item as the task.
create or replace function public.tasks_set_project()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.project_id is null
     or (tg_op = 'UPDATE' and new.item_id is distinct from old.item_id
         and new.project_id is not distinct from old.project_id) then
    new.project_id := public.ensure_default_project(new.item_id);
  elsif not exists (
    select 1 from public.projects p where p.id = new.project_id and p.item_id = new.item_id
  ) then
    raise exception 'project is not in the task item' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists tasks_set_project on public.tasks;
create trigger tasks_set_project before insert or update of project_id, item_id on public.tasks
  for each row execute function public.tasks_set_project();

-- ---------------------------------------------------------------------------
-- Backfill: every existing item gets "כללי", every existing task moves into it
-- ---------------------------------------------------------------------------
insert into public.projects (item_id, name, is_default)
  select i.id, 'כללי', true from public.items i
  where not exists (select 1 from public.projects p where p.item_id = i.id and p.is_default)
  on conflict do nothing;

update public.tasks t set project_id = p.id
  from public.projects p
  where p.item_id = t.item_id and p.is_default and t.project_id is null;

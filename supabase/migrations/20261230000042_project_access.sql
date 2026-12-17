-- Stage 3 completion: permissions per project. The item's owner can restrict a project (not the
-- default "כללי") to chosen participants. The tasks of a restricted project are then invisible and
-- untouchable, in the database itself, for every item participant who was not chosen. The owner
-- always has access. Item-level data (goals, finance, documents) is not affected.
-- Adds objects and replaces policies with stricter ones. No data is dropped. Safe to run again.

alter table public.projects add column if not exists restricted boolean not null default false;
alter table public.projects drop constraint if exists projects_default_not_restricted;
alter table public.projects
  add constraint projects_default_not_restricted check (not (is_default and restricted));

create table if not exists public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  added_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index if not exists project_members_user on public.project_members (user_id);

create or replace function public.project_item_id(p_project uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select item_id from public.projects where id = p_project
$$;

-- May I see (and, if I can edit the item, change) the tasks of this project?
create or replace function public.can_see_project(p_project uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select p_project is null or exists (
    select 1 from public.projects p
    where p.id = p_project
      and (
        not p.restricted
        or public.is_item_owner(p.item_id)
        or exists (select 1 from public.project_members m
                   where m.project_id = p.id and m.user_id = auth.uid())
      )
  )
$$;

-- Can I see every restricted project of this item? (False hides the item's task history.)
create or replace function public.sees_all_projects(p_item uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.projects p
    where p.item_id = p_item and p.restricted and not public.can_see_project(p.id)
  )
$$;

revoke execute on function public.project_item_id(uuid) from public, anon;
revoke execute on function public.can_see_project(uuid) from public, anon;
revoke execute on function public.sees_all_projects(uuid) from public, anon;
grant execute on function public.project_item_id(uuid) to authenticated;
grant execute on function public.can_see_project(uuid) to authenticated;
grant execute on function public.sees_all_projects(uuid) to authenticated;

-- Only the item's owner switches a project to or from restricted.
create or replace function public.projects_restrict_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.restricted is distinct from old.restricted
     and auth.uid() is not null
     and not public.is_item_owner(new.item_id) then
    raise exception 'only the owner can restrict a project' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists projects_restrict_guard on public.projects;
create trigger projects_restrict_guard before update of restricted on public.projects
  for each row execute function public.projects_restrict_guard();

-- A project member must take part in the item.
create or replace function public.project_members_check()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.item_members im
    where im.item_id = public.project_item_id(new.project_id) and im.user_id = new.user_id
  ) then
    raise exception 'user is not a participant of the item' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists project_members_check on public.project_members;
create trigger project_members_check before insert on public.project_members
  for each row execute function public.project_members_check();

alter table public.project_members enable row level security;

drop policy if exists project_members_select on public.project_members;
create policy project_members_select on public.project_members for select to authenticated
  using (public.is_item_owner(public.project_item_id(project_id)) or user_id = auth.uid());

drop policy if exists project_members_insert on public.project_members;
create policy project_members_insert on public.project_members for insert to authenticated
  with check (public.is_item_owner(public.project_item_id(project_id)));

drop policy if exists project_members_delete on public.project_members;
create policy project_members_delete on public.project_members for delete to authenticated
  using (public.is_item_owner(public.project_item_id(project_id)));

grant select, insert, delete on public.project_members to authenticated;
grant select, insert, update, delete on public.project_members to service_role;

-- Tasks: the same rules as before, plus "and I may see the project".
drop policy if exists tasks_select on public.tasks;
create policy tasks_select on public.tasks for select to authenticated
  using (public.is_item_member(item_id) and public.can_see_project(project_id));

drop policy if exists tasks_insert on public.tasks;
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.can_edit_item(item_id) and public.can_see_project(project_id));

drop policy if exists tasks_update on public.tasks;
create policy tasks_update on public.tasks for update to authenticated
  using (public.can_edit_item(item_id) and public.can_see_project(project_id))
  with check (public.can_edit_item(item_id) and public.can_see_project(project_id));

drop policy if exists tasks_delete on public.tasks;
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.can_edit_item(item_id) and public.can_see_project(project_id));

-- Things that point at a task follow the task: the subquery runs with my own access to tasks.
drop policy if exists task_dependencies_select on public.task_dependencies;
create policy task_dependencies_select on public.task_dependencies for select to authenticated
  using (
    public.is_item_member(public.task_item_id(task_id))
    and exists (select 1 from public.tasks t where t.id = task_id)
  );

drop policy if exists today_select on public.today_selections;
create policy today_select on public.today_selections for select to authenticated
  using (
    user_id = auth.uid()
    and public.is_item_member(public.task_item_id(task_id))
    and exists (select 1 from public.tasks t where t.id = task_id)
  );

-- The item's history names tasks, so someone who cannot see every project of the item does not
-- see its task events (a conservative rule; the rest of the history is unchanged).
drop policy if exists item_events_select on public.item_events;
create policy item_events_select on public.item_events for select to authenticated
  using (
    public.is_item_member(item_id)
    and (kind::text not like 'task\_%' or public.sees_all_projects(item_id))
  );

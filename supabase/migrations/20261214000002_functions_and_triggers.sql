-- Tnufa: permission helpers, triggers that keep data consistent, history logging.

-- ---------------------------------------------------------------------------
-- Permission helpers (security definer so they can be used inside RLS
-- policies without recursive policy evaluation)
-- ---------------------------------------------------------------------------
create or replace function public.item_role(p_item_id uuid)
returns public.member_role
language sql stable security definer set search_path = public as $$
  select role from public.item_members
  where item_id = p_item_id and user_id = auth.uid()
$$;

create or replace function public.is_item_member(p_item_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.item_members
    where item_id = p_item_id and user_id = auth.uid()
  )
$$;

create or replace function public.can_edit_item(p_item_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.item_role(p_item_id) in ('owner', 'editor'), false)
$$;

create or replace function public.is_item_owner(p_item_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.item_role(p_item_id) = 'owner', false)
$$;

create or replace function public.task_item_id(p_task_id uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select item_id from public.tasks where id = p_task_id
$$;

-- true when the current user shares at least one item with p_user_id
create or replace function public.shares_item_with(p_user_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.item_members mine
    join public.item_members theirs on theirs.item_id = mine.item_id
    where mine.user_id = auth.uid() and theirs.user_id = p_user_id
  )
$$;

-- ---------------------------------------------------------------------------
-- New auth user -> profile
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.validate_profile()
returns trigger
language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from pg_timezone_names where name = new.timezone) then
    raise exception 'invalid timezone: %', new.timezone using errcode = '22023';
  end if;
  new.display_name := btrim(new.display_name);
  return new;
end;
$$;

create trigger profiles_validate
  before insert or update on public.profiles
  for each row execute function public.validate_profile();

-- ---------------------------------------------------------------------------
-- Items
-- ---------------------------------------------------------------------------
create or replace function public.items_after_insert()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.item_members (item_id, user_id, role)
  values (new.id, new.owner_id, 'owner');

  insert into public.item_events (item_id, kind, to_value, user_id)
  values (new.id, 'create', new.type::text, coalesce(auth.uid(), new.owner_id));
  return new;
end;
$$;

create trigger items_after_insert
  after insert on public.items
  for each row execute function public.items_after_insert();

create or replace function public.items_before_update()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_is_owner boolean := auth.uid() is null or auth.uid() = old.owner_id;
begin
  if new.owner_id <> old.owner_id then
    raise exception 'owner cannot be changed' using errcode = '42501';
  end if;
  if new.created_at <> old.created_at then
    new.created_at := old.created_at;
  end if;
  if new.archived_at is distinct from old.archived_at and not v_is_owner then
    raise exception 'only the owner can archive or restore' using errcode = '42501';
  end if;
  if new.next_task_id is not null
     and new.next_task_id is distinct from old.next_task_id
     and not exists (select 1 from public.tasks where id = new.next_task_id and item_id = new.id) then
    raise exception 'next task must belong to the item' using errcode = '23514';
  end if;
  if new.stage <> old.stage then
    new.stage_changed_at := now();
  else
    new.stage_changed_at := old.stage_changed_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger items_before_update
  before update on public.items
  for each row execute function public.items_before_update();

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
  return new;
end;
$$;

create trigger items_after_update
  after update on public.items
  for each row execute function public.items_after_update();

-- ---------------------------------------------------------------------------
-- Tasks: completion time/by is always set by the server
-- ---------------------------------------------------------------------------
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

  if new.status = 'done' and (tg_op = 'INSERT' or old.status = 'open') then
    new.completed_at := now();
    new.completed_by := coalesce(auth.uid(), new.completed_by);
  elsif new.status = 'open' then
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

create trigger tasks_before_write
  before insert or update on public.tasks
  for each row execute function public.tasks_before_write();

-- ---------------------------------------------------------------------------
-- Members: leaving an item clears the user's "today" picks from it and
-- unassigns their open tasks there
-- ---------------------------------------------------------------------------
create or replace function public.item_members_after_delete()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.today_selections s
  using public.tasks t
  where s.task_id = t.id and t.item_id = old.item_id and s.user_id = old.user_id;

  update public.tasks set assignee_id = null
  where item_id = old.item_id and assignee_id = old.user_id;
  return old;
end;
$$;

create trigger item_members_after_delete
  after delete on public.item_members
  for each row execute function public.item_members_after_delete();

-- ---------------------------------------------------------------------------
-- Account deletion: removes owned items (cascade) and memberships elsewhere
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  delete from public.items where owner_id = v_user;
  delete from auth.users where id = v_user;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

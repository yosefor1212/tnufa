-- 17ב: a personal "כללי" (general) item for every user, for tasks that belong to no idea or
-- business. Quick add picks it by default. It starts parked like any new item, so it never counts
-- as an active item (focus limit, plan limits, "stuck").
-- Re-runnable; no drop, no data removed.

alter table public.items add column if not exists is_general boolean not null default false;

-- At most one live general item per owner (an archived one may stay beside a new one).
create unique index if not exists items_one_general
  on public.items (owner_id) where is_general and archived_at is null;

-- Returns my general item, creating it on first use. Runs as me (RLS applies as usual): the
-- usual insert trigger adds me as its owner.
create or replace function public.ensure_general_item()
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  me uuid := auth.uid();
  found_id uuid;
begin
  if me is null then
    return null;
  end if;
  select id into found_id from public.items
    where owner_id = me and is_general and archived_at is null
    limit 1;
  if found_id is not null then
    return found_id;
  end if;
  insert into public.items (owner_id, name, type, is_general)
    values (me, 'כללי', 'idea', true)
    on conflict do nothing
    returning id into found_id;
  if found_id is null then
    select id into found_id from public.items
      where owner_id = me and is_general and archived_at is null
      limit 1;
  end if;
  return found_id;
end;
$$;

revoke all on function public.ensure_general_item() from public;
grant execute on function public.ensure_general_item() to authenticated;

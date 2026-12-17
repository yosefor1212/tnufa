-- Stage 2 part 2: several goals per item (the existing single goal stays as the main one)
-- and fixed milestones (spec, setup, launch, first customer, profitability, expansion).
-- Adds tables only. Nothing is dropped or changed. Safe to run again.

create table if not exists public.item_goals (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  target numeric check (target is null or target > 0),
  current numeric not null default 0 check (current >= 0),
  unit text check (unit is null or char_length(unit) <= 30),
  due_on date,
  note text check (note is null or char_length(note) <= 500),
  position integer not null default 0,
  reached_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists item_goals_item on public.item_goals (item_id, position, created_at);

create or replace function public.item_goals_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.project_id is not null
     and not exists (select 1 from public.projects p where p.id = new.project_id and p.item_id = new.item_id) then
    raise exception 'project must belong to the same item' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.item_id <> old.item_id then
    raise exception 'goal cannot move between items' using errcode = '23514';
  end if;
  if new.target is not null and new.current >= new.target then
    new.reached_at := coalesce(new.reached_at, now());
  else
    new.reached_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists item_goals_before_write on public.item_goals;
create trigger item_goals_before_write before insert or update on public.item_goals
  for each row execute function public.item_goals_before_write();

alter table public.item_goals enable row level security;

drop policy if exists item_goals_select on public.item_goals;
create policy item_goals_select on public.item_goals for select to authenticated
  using (public.is_item_member(item_id));

drop policy if exists item_goals_insert on public.item_goals;
create policy item_goals_insert on public.item_goals for insert to authenticated
  with check (public.can_edit_item(item_id));

drop policy if exists item_goals_update on public.item_goals;
create policy item_goals_update on public.item_goals for update to authenticated
  using (public.can_edit_item(item_id)) with check (public.can_edit_item(item_id));

drop policy if exists item_goals_delete on public.item_goals;
create policy item_goals_delete on public.item_goals for delete to authenticated
  using (public.can_edit_item(item_id));

grant select, insert, update, delete on public.item_goals to authenticated;
grant select, insert, update, delete on public.item_goals to service_role;

create table if not exists public.item_milestones (
  item_id uuid not null references public.items (id) on delete cascade,
  kind text not null check (kind in ('spec', 'setup', 'launch', 'first_customer', 'profitability', 'expansion')),
  due_on date,
  done_on date,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (item_id, kind)
);

alter table public.item_milestones enable row level security;

drop policy if exists item_milestones_select on public.item_milestones;
create policy item_milestones_select on public.item_milestones for select to authenticated
  using (public.is_item_member(item_id));

drop policy if exists item_milestones_insert on public.item_milestones;
create policy item_milestones_insert on public.item_milestones for insert to authenticated
  with check (public.can_edit_item(item_id));

drop policy if exists item_milestones_update on public.item_milestones;
create policy item_milestones_update on public.item_milestones for update to authenticated
  using (public.can_edit_item(item_id)) with check (public.can_edit_item(item_id));

drop policy if exists item_milestones_delete on public.item_milestones;
create policy item_milestones_delete on public.item_milestones for delete to authenticated
  using (public.can_edit_item(item_id));

grant select, insert, update, delete on public.item_milestones to authenticated;
grant select, insert, update, delete on public.item_milestones to service_role;

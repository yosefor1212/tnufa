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

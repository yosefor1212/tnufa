-- Tnufa stage 5: sharing an item.
-- * Invitations are accepted through two functions (preview + accept), so an
--   invited person never needs read access to the invitations table.
-- * Member changes (invite, join, leave, remove, role) go into the item history.

alter type public.item_event_kind add value if not exists 'invite';
alter type public.item_event_kind add value if not exists 'member_join';
alter type public.item_event_kind add value if not exists 'member_leave';
alter type public.item_event_kind add value if not exists 'member_remove';
alter type public.item_event_kind add value if not exists 'member_role';

-- Name of the person an event is about (kept as text: it outlives membership).
alter table public.item_events add column if not exists target_name text;

-- A user's display name for history lines.
create or replace function public.profile_name(p_user uuid)
returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(display_name, ''), email) from public.profiles where id = p_user;
$$;
revoke all on function public.profile_name(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- History for invitations and memberships
-- ---------------------------------------------------------------------------
create or replace function public.invitations_after_insert()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.item_events (item_id, kind, from_value, to_value, user_id)
  values (new.item_id, 'invite', new.role::text, new.email, coalesce(auth.uid(), new.invited_by));
  return new;
end;
$$;

create trigger invitations_after_insert
  after insert on public.invitations
  for each row execute function public.invitations_after_insert();

create or replace function public.item_members_log()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.role <> 'owner' then -- the owner is added together with the item itself
      insert into public.item_events (item_id, kind, to_value, user_id, target_name)
      values (new.item_id, 'member_join', new.role::text, new.user_id, public.profile_name(new.user_id));
    end if;
    return new;
  elsif tg_op = 'UPDATE' then
    if new.role <> old.role then
      insert into public.item_events (item_id, kind, from_value, to_value, user_id, target_name)
      values (new.item_id, 'member_role', old.role::text, new.role::text, v_user,
              public.profile_name(new.user_id));
    end if;
    return new;
  else
    -- Skip when the whole item or the user's account is being deleted.
    if exists (select 1 from public.items where id = old.item_id)
       and exists (select 1 from public.profiles where id = old.user_id) then
      if v_user = old.user_id then
        insert into public.item_events (item_id, kind, user_id, target_name)
        values (old.item_id, 'member_leave', v_user, public.profile_name(old.user_id));
      else
        insert into public.item_events (item_id, kind, from_value, user_id, target_name)
        values (old.item_id, 'member_remove', old.role::text, v_user, public.profile_name(old.user_id));
      end if;
    end if;
    return old;
  end if;
end;
$$;

create trigger item_members_log
  after insert or update or delete on public.item_members
  for each row execute function public.item_members_log();

-- ---------------------------------------------------------------------------
-- Invitation preview (anyone holding the link) and acceptance
-- ---------------------------------------------------------------------------
create or replace function public.invitation_preview(p_token text)
returns table (
  item_name text,
  inviter_name text,
  role public.member_role,
  email text,
  status text -- valid | expired | accepted | not_found
)
language plpgsql stable security definer set search_path = public as $$
declare
  v public.invitations%rowtype;
begin
  select * into v from public.invitations where token = p_token;
  if not found then
    return query select null::text, null::text, null::public.member_role, null::text, 'not_found'::text;
    return;
  end if;
  return query
    select i.name, public.profile_name(v.invited_by), v.role, v.email,
           case when v.accepted_at is not null then 'accepted'
                when v.expires_at < now() then 'expired'
                else 'valid' end
    from public.items i where i.id = v.item_id;
end;
$$;

revoke all on function public.invitation_preview(text) from public;
grant execute on function public.invitation_preview(text) to anon, authenticated;

-- Joins the item. The signed-in user's email must match the invited address.
-- Errors (message): invite_not_found, invite_expired, invite_used, invite_wrong_email.
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v public.invitations%rowtype;
  v_email text;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into v from public.invitations where token = p_token for update;
  if not found then
    raise exception 'invite_not_found';
  end if;
  -- Already a member (e.g. clicked the link twice): just go to the item.
  if exists (select 1 from public.item_members where item_id = v.item_id and user_id = v_user) then
    return v.item_id;
  end if;
  if v.accepted_at is not null then
    raise exception 'invite_used';
  end if;
  if v.expires_at < now() then
    raise exception 'invite_expired';
  end if;
  select email into v_email from auth.users where id = v_user;
  if lower(coalesce(v_email, '')) <> lower(v.email) then
    raise exception 'invite_wrong_email';
  end if;

  insert into public.item_members (item_id, user_id, role) values (v.item_id, v_user, v.role);
  update public.invitations set accepted_at = now() where id = v.id;
  return v.item_id;
end;
$$;

revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Live updates between participants (Supabase Realtime respects RLS).
-- Skipped where the publication doesn't exist (local tests).
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['tasks', 'items', 'item_members'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

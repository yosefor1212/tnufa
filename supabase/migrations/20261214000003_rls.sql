-- Tnufa: Row Level Security on every table.
-- Rule of thumb: you see only items you are a member of, and only your own
-- "today" list. Writes follow the role table in spec section 5.

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.item_members enable row level security;
alter table public.invitations enable row level security;
alter table public.tasks enable row level security;
alter table public.today_selections enable row level security;
alter table public.item_events enable row level security;
alter table public.dismissed_alerts enable row level security;

-- Nothing is readable or writable without logging in.
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_item_with(id));

create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Users may change only their own preferences (not email, plan or id).
revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name, timezone, week_start, focus_limit, stuck_days)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- items
-- ---------------------------------------------------------------------------
create policy items_select on public.items for select to authenticated
  using (owner_id = auth.uid() or public.is_item_member(id));

create policy items_insert on public.items for insert to authenticated
  with check (owner_id = auth.uid());

create policy items_update on public.items for update to authenticated
  using (public.can_edit_item(id)) with check (public.can_edit_item(id));

create policy items_delete on public.items for delete to authenticated
  using (public.is_item_owner(id));

-- ---------------------------------------------------------------------------
-- item_members
-- ---------------------------------------------------------------------------
create policy item_members_select on public.item_members for select to authenticated
  using (public.is_item_member(item_id));

-- owner changes roles of other participants (never to/from owner)
create policy item_members_update on public.item_members for update to authenticated
  using (public.is_item_owner(item_id) and role <> 'owner')
  with check (public.is_item_owner(item_id) and role <> 'owner');

-- owner removes a participant, or a participant leaves by themselves
create policy item_members_delete on public.item_members for delete to authenticated
  using (
    role <> 'owner'
    and (public.is_item_owner(item_id) or user_id = auth.uid())
  );

revoke insert on public.item_members from authenticated; -- only via triggers / invitation RPC
revoke update on public.item_members from authenticated;
grant update (role) on public.item_members to authenticated;

-- ---------------------------------------------------------------------------
-- invitations (managed by the item owner; accepted via RPC in a later stage)
-- ---------------------------------------------------------------------------
create policy invitations_select on public.invitations for select to authenticated
  using (public.is_item_owner(item_id));

create policy invitations_insert on public.invitations for insert to authenticated
  with check (public.is_item_owner(item_id) and invited_by = auth.uid());

create policy invitations_delete on public.invitations for delete to authenticated
  using (public.is_item_owner(item_id));

revoke update on public.invitations from authenticated;

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create policy tasks_select on public.tasks for select to authenticated
  using (public.is_item_member(item_id));

create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.can_edit_item(item_id));

create policy tasks_update on public.tasks for update to authenticated
  using (public.can_edit_item(item_id)) with check (public.can_edit_item(item_id));

create policy tasks_delete on public.tasks for delete to authenticated
  using (public.can_edit_item(item_id));

-- ---------------------------------------------------------------------------
-- today_selections: strictly personal
-- ---------------------------------------------------------------------------
create policy today_select on public.today_selections for select to authenticated
  using (user_id = auth.uid() and public.is_item_member(public.task_item_id(task_id)));

create policy today_insert on public.today_selections for insert to authenticated
  with check (user_id = auth.uid() and public.can_edit_item(public.task_item_id(task_id)));

create policy today_update on public.today_selections for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy today_delete on public.today_selections for delete to authenticated
  using (user_id = auth.uid());

revoke update on public.today_selections from authenticated;
grant update (removed_at) on public.today_selections to authenticated;

-- ---------------------------------------------------------------------------
-- item_events: read-only history, written by triggers only
-- ---------------------------------------------------------------------------
create policy item_events_select on public.item_events for select to authenticated
  using (public.is_item_member(item_id));

revoke insert, update, delete on public.item_events from authenticated;

-- ---------------------------------------------------------------------------
-- dismissed_alerts: strictly personal
-- ---------------------------------------------------------------------------
create policy dismissed_alerts_all on public.dismissed_alerts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Helper functions are only for logged-in users.
revoke execute on function public.item_role(uuid) from public, anon;
revoke execute on function public.is_item_member(uuid) from public, anon;
revoke execute on function public.can_edit_item(uuid) from public, anon;
revoke execute on function public.is_item_owner(uuid) from public, anon;
revoke execute on function public.task_item_id(uuid) from public, anon;
revoke execute on function public.shares_item_with(uuid) from public, anon;
grant execute on function public.item_role(uuid) to authenticated;
grant execute on function public.is_item_member(uuid) to authenticated;
grant execute on function public.can_edit_item(uuid) to authenticated;
grant execute on function public.is_item_owner(uuid) to authenticated;
grant execute on function public.task_item_id(uuid) to authenticated;
grant execute on function public.shares_item_with(uuid) to authenticated;

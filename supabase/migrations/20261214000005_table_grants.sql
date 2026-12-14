-- Tnufa: explicit table privileges for logged-in users.
-- New Supabase projects no longer grant table access to `authenticated`
-- automatically. These grants are the outer gate; RLS policies (0003) and
-- triggers still decide row by row. `anon` gets nothing.

grant usage on schema public to authenticated;

-- profiles: read (own + co-members via RLS), update own preferences only
grant select on public.profiles to authenticated;
grant update (display_name, timezone, week_start, focus_limit, stuck_days)
  on public.profiles to authenticated;

-- items: full CRUD, filtered by RLS + triggers (owner-only archive etc.)
grant select, insert, update, delete on public.items to authenticated;

-- item_members: read; owner changes roles / removes, member leaves
grant select, delete on public.item_members to authenticated;
grant update (role) on public.item_members to authenticated;

-- invitations: owner manages (RLS)
grant select, insert, delete on public.invitations to authenticated;

-- tasks
grant select, insert, update, delete on public.tasks to authenticated;

-- today_selections: personal list
grant select, insert, delete on public.today_selections to authenticated;
grant update (removed_at) on public.today_selections to authenticated;

-- item_events: read-only (written by triggers)
grant select on public.item_events to authenticated;

-- dismissed_alerts: personal
grant select, insert, update, delete on public.dismissed_alerts to authenticated;

-- make sure nothing is open to anonymous visitors
revoke all on all tables in schema public from anon;

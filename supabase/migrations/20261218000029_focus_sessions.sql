-- 14א: focus timer. Each finished focus block (25/50 minutes, or stopped early) is one row:
-- personal, optionally tied to an item I'm a member of (and one of its tasks).
-- Re-runnable; no drop, no data removed.

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  item_id uuid references public.items (id) on delete set null,
  task_id uuid references public.tasks (id) on delete set null,
  started_at timestamptz not null,
  minutes integer not null check (minutes between 1 and 180),
  created_at timestamptz not null default now(),
  check (started_at <= now() + interval '5 minutes')
);

create index if not exists focus_sessions_user_started on public.focus_sessions (user_id, started_at);

alter table public.focus_sessions enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'focus_sessions' and policyname = 'focus_sessions_select') then
    create policy focus_sessions_select on public.focus_sessions for select to authenticated
      using (user_id = auth.uid());
  end if;
  -- Only my own rows, and only on items I can see.
  if not exists (select 1 from pg_policies where tablename = 'focus_sessions' and policyname = 'focus_sessions_insert') then
    create policy focus_sessions_insert on public.focus_sessions for insert to authenticated
      with check (
        user_id = auth.uid()
        and (item_id is null or public.is_item_member(item_id))
        and (task_id is null or exists (
          select 1 from public.tasks t where t.id = task_id and t.item_id = focus_sessions.item_id))
      );
  end if;
  if not exists (select 1 from pg_policies where tablename = 'focus_sessions' and policyname = 'focus_sessions_delete') then
    create policy focus_sessions_delete on public.focus_sessions for delete to authenticated
      using (user_id = auth.uid());
  end if;
end $$;
grant select, insert, delete on public.focus_sessions to authenticated;

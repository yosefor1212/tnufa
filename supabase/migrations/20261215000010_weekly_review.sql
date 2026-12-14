-- Stage 8d: weekly review. Up to 3 focus items per week, and an optional weekly summary email.
-- Safe to run more than once: only adds, never drops or deletes.

create table if not exists public.weekly_focus (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- first day of the week the focus is for (by the user's week start)
  week_of date not null,
  item_id uuid not null references public.items (id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  created_at timestamptz not null default now(),
  primary key (user_id, week_of, position),
  unique (user_id, week_of, item_id)
);
create index if not exists weekly_focus_item_idx on public.weekly_focus (item_id);

alter table public.weekly_focus enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'weekly_focus' and policyname = 'weekly_focus_select_own') then
    create policy weekly_focus_select_own on public.weekly_focus
      for select to authenticated using (user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'weekly_focus' and policyname = 'weekly_focus_insert_own') then
    create policy weekly_focus_insert_own on public.weekly_focus
      for insert to authenticated
      with check (user_id = auth.uid() and public.is_item_member(item_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'weekly_focus' and policyname = 'weekly_focus_delete_own') then
    create policy weekly_focus_delete_own on public.weekly_focus
      for delete to authenticated using (user_id = auth.uid());
  end if;
end $$;

grant select, insert, delete on public.weekly_focus to authenticated;

-- Weekly summary email (Friday morning, Israel time). Off unless the user turns it on.
alter table public.profiles add column if not exists weekly_email boolean not null default false;
grant update (weekly_email) on public.profiles to authenticated;

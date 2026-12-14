-- Stage 8f: Web Push notifications to the installed app (phone or computer).
-- A subscription per device, saved only when the user turns notifications on.
-- Safe to run more than once: only adds, never drops or deletes.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_select_own') then
    create policy push_select_own on public.push_subscriptions
      for select to authenticated using (user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_insert_own') then
    create policy push_insert_own on public.push_subscriptions
      for insert to authenticated with check (user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_delete_own') then
    create policy push_delete_own on public.push_subscriptions
      for delete to authenticated using (user_id = auth.uid());
  end if;
end $$;

grant select, insert, delete on public.push_subscriptions to authenticated;

-- What to send (both on by default; nothing is sent until a device is subscribed).
alter table public.profiles add column if not exists push_morning boolean not null default true;
alter table public.profiles add column if not exists push_overdue boolean not null default true;
grant update (push_morning, push_overdue) on public.profiles to authenticated;

-- Stage 4: feedback and bug reports from inside the app. A person writes one; only they can read
-- their own (the owner reads all of them in the Supabase dashboard, with the service key).
-- At most 20 a day per person (a limit against abuse). Adds a table only. Safe to run again.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('bug', 'idea', 'question')),
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  page text check (page is null or char_length(page) <= 200),
  user_agent text check (user_agent is null or char_length(user_agent) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_created on public.feedback (user_id, created_at desc);

alter table public.feedback enable row level security;

drop policy if exists feedback_select on public.feedback;
create policy feedback_select on public.feedback for select to authenticated
  using (user_id = auth.uid());

drop policy if exists feedback_insert on public.feedback;
create policy feedback_insert on public.feedback for insert to authenticated
  with check (
    user_id = auth.uid()
    and (select count(*) from public.feedback f
         where f.user_id = auth.uid() and f.created_at > now() - interval '1 day') < 20
  );

grant select, insert on public.feedback to authenticated;
grant select, insert, update, delete on public.feedback to service_role;

-- 15ג: email to task (infrastructure, off until INBOUND_EMAIL_ENABLED). Each user can have a personal
-- address (tasks+<token>@<domain>) and an item new tasks go to. The mail provider calls our webhook;
-- the server (secret key) calls create_task_from_email. Each message is handled once.
-- Re-runnable; no drop, no data removed.

create table if not exists public.email_inboxes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(10), 'hex')
    check (token ~ '^[0-9a-f]{20}$'),
  item_id uuid references public.items (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.email_inboxes enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'email_inboxes' and policyname = 'email_inboxes_read_own') then
    create policy email_inboxes_read_own on public.email_inboxes for select to authenticated
      using (user_id = auth.uid());
  end if;
end $$;
grant select on public.email_inboxes to authenticated;
grant select, insert, update, delete on public.email_inboxes to service_role;

-- Messages already turned into tasks (the provider may retry a delivery).
create table if not exists public.inbound_emails (
  message_id text primary key check (char_length(message_id) between 1 and 300),
  user_id uuid references public.profiles (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  received_at timestamptz not null default now()
);
alter table public.inbound_emails enable row level security;
grant select, insert, update, delete on public.inbound_emails to service_role;

-- My address: created on first use; renew = a new token (the old address stops at once).
create or replace function public.renew_email_inbox()
returns text language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  t text := encode(extensions.gen_random_bytes(10), 'hex');
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  insert into public.email_inboxes (user_id, token) values (me, t)
    on conflict (user_id) do update set token = excluded.token;
  return t;
end;
$$;

-- Where new tasks go: an item I can edit (owner or editor), or null.
create or replace function public.set_email_inbox_item(p_item uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_item is not null and coalesce(public.item_role(p_item)::text, '') not in ('owner', 'editor') then
    raise exception 'not an editor' using errcode = '42501';
  end if;
  update public.email_inboxes set item_id = p_item where user_id = me;
  if not found then
    raise exception 'no inbox' using errcode = 'P0002';
  end if;
end;
$$;

-- Called by the webhook (secret key only). Returns: created / duplicate / unknown / no_item / not_editor.
-- Acts as the inbox's owner (auth.uid() inside), so history shows who added the task.
create or replace function public.create_task_from_email(
  p_token text,
  p_message_id text,
  p_title text,
  p_scheduled_on date default null,
  p_scheduled_at time default null,
  p_urgency text default null
)
returns text language plpgsql security definer set search_path = public as $$
declare
  box public.email_inboxes;
  new_task uuid;
begin
  select * into box from public.email_inboxes where token = lower(p_token);
  if not found then
    return 'unknown';
  end if;
  if box.item_id is null then
    return 'no_item';
  end if;
  perform set_config('request.jwt.claim.sub', box.user_id::text, true);
  if coalesce(public.item_role(box.item_id)::text, '') not in ('owner', 'editor') then
    return 'not_editor';
  end if;
  insert into public.inbound_emails (message_id, user_id) values (p_message_id, box.user_id)
    on conflict (message_id) do nothing;
  if not found then
    return 'duplicate';
  end if;
  insert into public.tasks (item_id, title, created_by, scheduled_on, scheduled_at, urgency)
    values (
      box.item_id,
      left(btrim(p_title), 200),
      box.user_id,
      p_scheduled_on,
      p_scheduled_at,
      case when p_urgency in ('urgent', 'medium', 'general') then p_urgency end
    )
    returning id into new_task;
  update public.inbound_emails set task_id = new_task where message_id = p_message_id;
  return 'created';
end;
$$;

revoke all on function public.renew_email_inbox() from public, anon;
revoke all on function public.set_email_inbox_item(uuid) from public, anon;
revoke all on function public.create_task_from_email(text, text, text, date, time, text) from public, anon, authenticated;
grant execute on function public.renew_email_inbox() to authenticated;
grant execute on function public.set_email_inbox_item(uuid) to authenticated;
grant execute on function public.create_task_from_email(text, text, text, date, time, text) to service_role;

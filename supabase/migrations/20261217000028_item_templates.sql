-- 12ה: personal templates. A template is a starting point for a new item: tags and tasks
-- (title, urgency, duration, kind, checklist). Built-in templates live in the code.
-- Re-runnable; no drop, no data removed.

create table if not exists public.item_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) < 30000),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.item_templates enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'item_templates' and policyname = 'item_templates_own') then
    create policy item_templates_own on public.item_templates for all to authenticated
      using (user_id = auth.uid()) with check (user_id = auth.uid());
  end if;
end $$;
grant select, insert, update, delete on public.item_templates to authenticated;

-- At most 30 per person.
create or replace function public.item_templates_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.item_templates where user_id = new.user_id) >= 30 then
    raise exception 'too many templates' using errcode = '23514';
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'item_templates_limit') then
    create trigger item_templates_limit before insert on public.item_templates
      for each row execute function public.item_templates_limit();
  end if;
end $$;

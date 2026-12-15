-- 12ג: tags on items, and saved filters for the items list.
-- Tags live on the item (whoever may edit the item may tag it). A saved filter is personal.
-- Re-runnable; no drop, no data removed.

create or replace function public.tags_valid(p_tags text[])
returns boolean language sql immutable as $$
  select coalesce(cardinality(p_tags), 0) <= 10
     and coalesce(bool_and(t is not null and char_length(t) between 1 and 30 and t !~ '[,#]' and t = btrim(t)), true)
    from unnest(p_tags) as t
$$;

alter table public.items add column if not exists tags text[] not null default '{}';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'items_tags_valid') then
    alter table public.items add constraint items_tags_valid check (public.tags_valid(tags));
  end if;
end $$;

create index if not exists items_tags_idx on public.items using gin (tags);

create table if not exists public.saved_filters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  -- the list it belongs to, and its URL query ("type=idea&tag=…")
  path text not null default '/items' check (path in ('/items')),
  query text not null check (char_length(query) <= 500),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.saved_filters enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'saved_filters' and policyname = 'saved_filters_own') then
    create policy saved_filters_own on public.saved_filters for all to authenticated
      using (user_id = auth.uid()) with check (user_id = auth.uid());
  end if;
end $$;
grant select, insert, update, delete on public.saved_filters to authenticated;

-- At most 20 per person.
create or replace function public.saved_filters_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.saved_filters where user_id = new.user_id) >= 20 then
    raise exception 'too many saved filters' using errcode = '23514';
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'saved_filters_limit') then
    create trigger saved_filters_limit before insert on public.saved_filters
      for each row execute function public.saved_filters_limit();
  end if;
end $$;

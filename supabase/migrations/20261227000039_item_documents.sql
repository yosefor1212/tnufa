-- Stage 3 part 4: a documents folder for an item: links to documents (Drive, Dropbox, a contract...)
-- with a short note, and who may see each: everyone in the item, or only owner and editors.
-- Adds a table only. Nothing is dropped or changed. Safe to run again.
-- (Uploading files themselves needs a storage bucket: not part of this migration.)

create table if not exists public.item_documents (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  url text not null check (url ~* '^https?://' and char_length(url) <= 2000),
  note text check (note is null or char_length(note) <= 300),
  visibility text not null default 'all' check (visibility in ('all', 'editors')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists item_documents_item on public.item_documents (item_id, created_at desc);

create or replace function public.item_documents_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.item_id <> old.item_id then
    raise exception 'document cannot move between items' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists item_documents_before_write on public.item_documents;
create trigger item_documents_before_write before insert or update on public.item_documents
  for each row execute function public.item_documents_before_write();

alter table public.item_documents enable row level security;

-- A document for "everyone" is seen by every member; "editors only" by owner and editors.
drop policy if exists item_documents_select on public.item_documents;
create policy item_documents_select on public.item_documents for select to authenticated
  using (
    public.can_edit_item(item_id)
    or (visibility = 'all' and public.is_item_member(item_id))
  );

drop policy if exists item_documents_insert on public.item_documents;
create policy item_documents_insert on public.item_documents for insert to authenticated
  with check (public.can_edit_item(item_id));

drop policy if exists item_documents_update on public.item_documents;
create policy item_documents_update on public.item_documents for update to authenticated
  using (public.can_edit_item(item_id)) with check (public.can_edit_item(item_id));

drop policy if exists item_documents_delete on public.item_documents;
create policy item_documents_delete on public.item_documents for delete to authenticated
  using (public.can_edit_item(item_id));

grant select, insert, update, delete on public.item_documents to authenticated;
grant select, insert, update, delete on public.item_documents to service_role;

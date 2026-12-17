-- Stage 3 completion: real files in the documents folder. A document is now EITHER a link (url)
-- OR an uploaded file (storage_path in the private bucket "item-documents", created by the app;
-- nobody but the server reaches the bucket, downloads go through short-lived signed addresses).
-- Adds columns and relaxes one check. Nothing is dropped or deleted. Safe to run again.

alter table public.item_documents add column if not exists storage_path text;
alter table public.item_documents add column if not exists file_name text;
alter table public.item_documents add column if not exists size_bytes bigint;
alter table public.item_documents add column if not exists mime_type text;

alter table public.item_documents alter column url drop not null;
alter table public.item_documents drop constraint if exists item_documents_url_check;
alter table public.item_documents drop constraint if exists item_documents_url_or_file;
alter table public.item_documents drop constraint if exists item_documents_file_limits;

-- A link is http(s) up to 2000 characters; a file has a path, a name and a size up to 10 MB.
alter table public.item_documents
  add constraint item_documents_url_or_file check (
    (url is not null and storage_path is null
      and url ~* '^https?://' and char_length(url) <= 2000)
    or
    (url is null and storage_path is not null and file_name is not null and size_bytes is not null)
  ),
  add constraint item_documents_file_limits check (
    size_bytes is null or (size_bytes > 0 and size_bytes <= 10485760)
  );

-- At most 50 files per item (a simple cap; the plans' storage limits come later).
create or replace function public.item_documents_file_cap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.storage_path is not null
     and (select count(*) from public.item_documents
          where item_id = new.item_id and storage_path is not null) >= 50 then
    raise exception 'too many files in this item' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists item_documents_file_cap on public.item_documents;
create trigger item_documents_file_cap before insert on public.item_documents
  for each row execute function public.item_documents_file_cap();

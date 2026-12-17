-- Stage 3 completion: a storage quota for uploaded files, by the plan of the item's OWNER (the
-- owner pays for the space, whoever uploads). Free: 50 MB. A paid plan or the free month: 2 GB.
-- The numbers are decided here (replace storage_limit_bytes() to change them) and are shown in
-- the app as "used X of Y". Adds functions and replaces one trigger function. Safe to run again.

create or replace function public.storage_limit_bytes(p_user uuid)
returns bigint
language sql stable security definer set search_path = public as $$
  select case
    when p.plan <> 'free' or coalesce(p.trial_ends_at > now(), false) then 2147483648::bigint
    else 52428800::bigint
  end
  from public.profiles p
  where p.id = p_user
$$;

create or replace function public.storage_used_bytes(p_user uuid)
returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(d.size_bytes), 0)::bigint
  from public.item_documents d
  join public.items i on i.id = d.item_id
  where i.owner_id = p_user and d.storage_path is not null
$$;

-- What a participant of an item sees: the owner's space, used and total.
create or replace function public.item_storage(p_item uuid)
returns table (used bigint, "limit" bigint)
language sql stable security definer set search_path = public as $$
  select public.storage_used_bytes(i.owner_id),
         coalesce(public.storage_limit_bytes(i.owner_id), 52428800::bigint)
  from public.items i
  where i.id = p_item and public.is_item_member(i.id)
$$;

revoke all on function public.storage_limit_bytes(uuid) from public, anon, authenticated;
revoke all on function public.storage_used_bytes(uuid) from public, anon, authenticated;
revoke all on function public.item_storage(uuid) from public, anon;
grant execute on function public.storage_limit_bytes(uuid) to service_role;
grant execute on function public.storage_used_bytes(uuid) to service_role;
grant execute on function public.item_storage(uuid) to authenticated;

-- The 50-files cap (0043) plus the space quota, in one trigger function.
create or replace function public.item_documents_file_cap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner uuid;
begin
  if new.storage_path is null then
    return new;
  end if;
  if (select count(*) from public.item_documents
      where item_id = new.item_id and storage_path is not null) >= 50 then
    raise exception 'too many files in this item' using errcode = '23514';
  end if;
  select owner_id into owner from public.items where id = new.item_id;
  if public.storage_used_bytes(owner) + new.size_bytes
       > coalesce(public.storage_limit_bytes(owner), 52428800) then
    raise exception 'storage_quota' using errcode = '23514';
  end if;
  return new;
end;
$$;

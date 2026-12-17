-- Stage 3 part 2: basic financial tracking for an item (income and expenses, in agorot).
-- Adds a table only. Nothing is dropped or changed. Safe to run again.
-- Money is private to the people who can edit the item (owner and editors); viewers see nothing.

create table if not exists public.item_finance_entries (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  amount_agorot bigint not null check (amount_agorot > 0 and amount_agorot <= 100000000000),
  occurred_on date not null,
  category text check (category is null or char_length(btrim(category)) between 1 and 40),
  note text check (note is null or char_length(note) <= 200),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists item_finance_entries_item
  on public.item_finance_entries (item_id, occurred_on desc, created_at desc);

create or replace function public.item_finance_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.item_id <> old.item_id then
    raise exception 'entry cannot move between items' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists item_finance_before_write on public.item_finance_entries;
create trigger item_finance_before_write before insert or update on public.item_finance_entries
  for each row execute function public.item_finance_before_write();

alter table public.item_finance_entries enable row level security;

drop policy if exists item_finance_select on public.item_finance_entries;
create policy item_finance_select on public.item_finance_entries for select to authenticated
  using (public.can_edit_item(item_id));

drop policy if exists item_finance_insert on public.item_finance_entries;
create policy item_finance_insert on public.item_finance_entries for insert to authenticated
  with check (public.can_edit_item(item_id));

drop policy if exists item_finance_update on public.item_finance_entries;
create policy item_finance_update on public.item_finance_entries for update to authenticated
  using (public.can_edit_item(item_id)) with check (public.can_edit_item(item_id));

drop policy if exists item_finance_delete on public.item_finance_entries;
create policy item_finance_delete on public.item_finance_entries for delete to authenticated
  using (public.can_edit_item(item_id));

grant select, insert, update, delete on public.item_finance_entries to authenticated;
grant select, insert, update, delete on public.item_finance_entries to service_role;

-- Stage 4 gap: an area of responsibility for each participant of a shared item ("שיווק", "כספים").
-- A short free text the item owner sets; everyone in the item sees it. Adds one column and widens
-- the column-level update grant (the policy still lets only the owner change other participants).
-- Safe to run again.

alter table public.item_members add column if not exists responsibility text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'item_members_responsibility_len'
  ) then
    alter table public.item_members
      add constraint item_members_responsibility_len
      check (responsibility is null or char_length(responsibility) <= 60);
  end if;
end $$;

grant update (role, responsibility) on public.item_members to authenticated;

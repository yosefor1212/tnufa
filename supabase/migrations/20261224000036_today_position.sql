-- Stage 2 part 4: my own order of the today list. A nullable position on my selections
-- (smaller = higher). Nothing is dropped or rewritten. Safe to run again.

alter table public.today_selections add column if not exists position integer;

-- The owner may change only removed_at so far (0003/0005); now also position.
grant update (position) on public.today_selections to authenticated;

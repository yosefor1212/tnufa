-- 18 (stage 1 part 2): tell "postponed" from "not done" in a recurring series.
-- A counter on the occurrence: how many times it was moved to another day. Re-runnable, nothing dropped.
alter table public.tasks add column if not exists postponed_count integer not null default 0;

-- Stage 8b: a scorecard per item, 7 questions scored 1–5 (all optional until filled in).
-- "cost" is reversed by its wording: cheap to reach the market = 5.
-- Safe to run more than once: only adds, never drops or deletes.

alter type public.item_event_kind add value if not exists 'score';

alter table public.items add column if not exists score_need smallint;
alter table public.items add column if not exists score_payer smallint;
alter table public.items add column if not exists score_cost smallint;
alter table public.items add column if not exists score_profit smallint;
alter table public.items add column if not exists score_edge smallint;
alter table public.items add column if not exists score_scale smallint;
alter table public.items add column if not exists score_independence smallint;
alter table public.items add column if not exists scored_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'items_scores_range') then
    alter table public.items add constraint items_scores_range check (
      coalesce(score_need, 1) between 1 and 5
      and coalesce(score_payer, 1) between 1 and 5
      and coalesce(score_cost, 1) between 1 and 5
      and coalesce(score_profit, 1) between 1 and 5
      and coalesce(score_edge, 1) between 1 and 5
      and coalesce(score_scale, 1) between 1 and 5
      and coalesce(score_independence, 1) between 1 and 5
    );
  end if;
end $$;

-- Total out of 35 when all 7 are answered, otherwise null.
create or replace function public.item_score_total(i public.items)
returns integer
language sql immutable as $$
  select case
    when i.score_need is null or i.score_payer is null or i.score_cost is null
      or i.score_profit is null or i.score_edge is null or i.score_scale is null
      or i.score_independence is null then null
    else i.score_need + i.score_payer + i.score_cost + i.score_profit
      + i.score_edge + i.score_scale + i.score_independence
  end
$$;
grant execute on function public.item_score_total(public.items) to authenticated;

-- Log a scorecard change once per update ('score', to_value = the new total or empty), and stamp scored_at.
create or replace function public.items_score_before_update()
returns trigger
language plpgsql as $$
begin
  if (new.score_need, new.score_payer, new.score_cost, new.score_profit, new.score_edge,
      new.score_scale, new.score_independence)
     is distinct from
     (old.score_need, old.score_payer, old.score_cost, old.score_profit, old.score_edge,
      old.score_scale, old.score_independence) then
    new.scored_at := now();
  end if;
  return new;
end;
$$;

create or replace function public.items_score_after_update()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.scored_at is distinct from old.scored_at then
    insert into public.item_events (item_id, kind, to_value, user_id)
    values (new.id, 'score', public.item_score_total(new)::text, auth.uid());
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'items_score_before_update') then
    create trigger items_score_before_update before update on public.items
      for each row execute function public.items_score_before_update();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'items_score_after_update') then
    create trigger items_score_after_update after update on public.items
      for each row execute function public.items_score_after_update();
  end if;
end $$;

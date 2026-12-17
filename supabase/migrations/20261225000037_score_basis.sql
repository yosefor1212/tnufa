-- Stage 3: extended feasibility check. For each of the seven answers the user can mark whether it
-- rests on a verified fact or on an assumption, and add a short explanation. Stored as one jsonb:
-- {"need": {"basis": "verified" | "assumption", "note": "..."}, ...}. Nothing is dropped or rewritten.
-- Safe to run again.

alter table public.items add column if not exists score_basis jsonb not null default '{}'::jsonb;

alter table public.items drop constraint if exists items_score_basis_is_object;
alter table public.items
  add constraint items_score_basis_is_object check (jsonb_typeof(score_basis) = 'object');

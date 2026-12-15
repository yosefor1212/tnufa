-- The scheduled jobs (/api/cron/daily, /api/cron/reminders) use the project's secret key, which
-- acts as `service_role`. New Supabase projects grant it nothing on tables automatically, so every
-- query failed with "permission denied" (HTTP 500). service_role bypasses RLS and is used only on
-- the server, never with a user's input. Safe to re-run.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
-- Tables added by later migrations get the same access.
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;

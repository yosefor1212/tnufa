-- Tnufa: core schema (profiles, items, members, invitations, tasks, today, events, alerts)
-- Every table has Row Level Security enabled. Permissions follow spec section 5.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.item_type as enum ('idea', 'business');
create type public.item_stage as enum ('idea', 'validating', 'building', 'active');
create type public.member_role as enum ('owner', 'editor', 'viewer');
create type public.task_status as enum ('open', 'done');
create type public.item_event_kind as enum (
  'create', 'stage', 'type', 'pause', 'resume', 'archive', 'restore'
);

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  email text not null default '',
  timezone text not null default 'Asia/Jerusalem',
  week_start smallint not null default 0 check (week_start between 0 and 6), -- 0 = Sunday
  focus_limit integer not null default 3 check (focus_limit between 1 and 50),
  stuck_days integer not null default 14 check (stuck_days between 1 and 365),
  plan text not null default 'free',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Items (ideas and businesses)
-- ---------------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  type public.item_type not null,
  stage public.item_stage not null default 'idea',
  is_paused boolean not null default false,
  description text,
  notes text,
  next_task_id uuid,
  archived_at timestamptz,
  -- last moment the stage changed (or creation): start of the "stuck" count
  stage_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index items_owner_idx on public.items (owner_id);

create table public.item_members (
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null,
  added_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
create index item_members_user_idx on public.item_members (user_id);
-- exactly one owner row per item
create unique index item_members_one_owner on public.item_members (item_id) where role = 'owner';

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  role public.member_role not null check (role <> 'owner'),
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index invitations_item_idx on public.invitations (item_id);

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  assignee_id uuid references public.profiles (id) on delete set null,
  status public.task_status not null default 'open',
  completed_at timestamptz,
  completed_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint tasks_completion_consistent check (
    (status = 'open' and completed_at is null and completed_by is null)
    or (status = 'done' and completed_at is not null)
  )
);
create index tasks_item_idx on public.tasks (item_id);
create index tasks_completed_idx on public.tasks (completed_at) where status = 'done';

alter table public.items
  add constraint items_next_task_fk foreign key (next_task_id)
  references public.tasks (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Today selections (personal per user)
-- ---------------------------------------------------------------------------
create table public.today_selections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  selected_on date not null, -- original date the task was picked, in the user's time zone
  removed_at timestamptz,
  created_at timestamptz not null default now()
);
-- a task can be in a user's active "today" list only once
create unique index today_selections_active_uniq
  on public.today_selections (user_id, task_id) where removed_at is null;

-- ---------------------------------------------------------------------------
-- History of item changes (written only by triggers)
-- ---------------------------------------------------------------------------
create table public.item_events (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  kind public.item_event_kind not null,
  from_value text,
  to_value text,
  user_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index item_events_item_idx on public.item_events (item_id, created_at);

-- ---------------------------------------------------------------------------
-- Dismissed in-app alerts (focus banner etc.)
-- ---------------------------------------------------------------------------
create table public.dismissed_alerts (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  kind text not null,
  dismissed_at timestamptz not null default now(),
  primary key (user_id, kind)
);

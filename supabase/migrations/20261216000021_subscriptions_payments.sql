-- שלב 10ה: תשתית תשלומים (כבויה, BILLING_ENABLED). מנויים, תשלומים, ואירועי webhook (למניעת כפילות).
-- נכתבות רק בשרת עם המפתח הסודי (ה־webhook של חברת הסליקה). המשתמש רואה רק את שלו.
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id text not null references public.plans (id),
  period text not null check (period in ('monthly', 'yearly')),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'past_due', 'canceled', 'expired')),
  provider text not null check (provider in ('payplus', 'max')),
  -- the subscription's id at the provider
  provider_ref text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists subscriptions_provider_ref_idx
  on public.subscriptions (provider, provider_ref) where provider_ref is not null;
create index if not exists subscriptions_user_idx on public.subscriptions (user_id, created_at desc);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  amount_agorot integer not null check (amount_agorot >= 0),
  currency text not null default 'ILS' check (currency = 'ILS'),
  status text not null check (status in ('succeeded', 'failed', 'refunded')),
  provider text not null check (provider in ('payplus', 'max')),
  provider_ref text not null,
  -- the invoice / receipt (10ה: issued by an InvoiceIssuer)
  invoice_number text,
  invoice_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists payments_provider_ref_idx on public.payments (provider, provider_ref);
create index if not exists payments_user_idx on public.payments (user_id, created_at desc);

-- every webhook call once: a repeated event is ignored
create table if not exists public.billing_events (
  provider text not null,
  event_id text not null,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.billing_events enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'subscriptions' and policyname = 'subscriptions_read_own') then
    create policy subscriptions_read_own on public.subscriptions for select to authenticated
      using (user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where tablename = 'payments' and policyname = 'payments_read_own') then
    create policy payments_read_own on public.payments for select to authenticated
      using (user_id = auth.uid());
  end if;
end $$;

grant select on public.subscriptions, public.payments to authenticated;
-- the webhook (secret key) writes; 0016's default privileges cover new tables, this makes it explicit
grant select, insert, update on public.subscriptions, public.payments, public.billing_events to service_role;

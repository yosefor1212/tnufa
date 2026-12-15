-- שלב 10א: תוכניות בטבלה (אפשר לערוך מחירים ומגבלות ב־SQL, בלי לשנות קוד).
-- מחירים באגורות, כולל מע"מ. null במגבלה = בלי הגבלה. בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.
-- התשלומים כבויים (BILLING_ENABLED באפליקציה): עד שמפעילים, אין מגבלות בפועל.

create table if not exists public.plans (
  id text primary key check (id ~ '^[a-z_]{2,20}$'),
  name text not null check (char_length(name) between 1 and 40),
  monthly_price_agorot integer check (monthly_price_agorot >= 0),
  yearly_price_agorot integer check (yearly_price_agorot >= 0),
  -- כמה פריטים פעילים (לא בחניה, לא בארכיון). null = בלי הגבלה
  max_active_items integer check (max_active_items >= 0),
  -- כמה אנשים בחשבון (משפחתי: עד 5)
  max_members integer not null default 1 check (max_members between 1 and 50),
  sort smallint not null default 0,
  -- מוצגת בעמוד "תוכניות ומחירים"
  is_public boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'plans' and policyname = 'plans_read') then
    create policy plans_read on public.plans for select to anon, authenticated using (true);
  end if;
end $$;
grant select on public.plans to anon, authenticated;

do $$
declare
  first_run boolean := not exists (select 1 from public.plans);
begin
  insert into public.plans (id, name, monthly_price_agorot, yearly_price_agorot, max_active_items, max_members, sort, is_public)
  values
    ('free', 'חינם', 0, 0, 2, 1, 1, true),
    ('pro', 'פרו', 1490, 11900, null, 1, 2, true),
    ('family', 'משפחתי', 2490, 19900, null, 5, 3, true),
    ('founder', 'מייסד/ת', null, null, null, 5, 9, false)
  on conflict (id) do nothing;

  -- כל מי שכבר רשום מקבל/ת מעמד מייסד (רק בהרצה הראשונה, כדי שהרצה חוזרת לא תשדרג נרשמים חדשים)
  if first_run then
    update public.profiles set plan = 'founder' where plan = 'free';
  end if;
end $$;

-- התוכנית בפרופיל חייבת להיות תוכנית קיימת
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_plan_fkey') then
    alter table public.profiles add constraint profiles_plan_fkey
      foreign key (plan) references public.plans (id) on update cascade;
  end if;
end $$;

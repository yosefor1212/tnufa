-- שלב 10ב: הסכמה לעדכונים ופרסומות (מייל, וואטסאפ, SMS) בהרשמה, וחודש פרו חינם אחרי אימות המייל.
-- ההסכמה נשמרת עם תאריך, ערוצים, הנוסח המלא והגרסה. הסרה לכל ערוץ בנפרד (בהגדרות או בקישור במייל);
-- הסרה לא מבטלת חודש חינם שכבר ניתן. בסוף החודש: חזרה לחינם בלי חיוב (מחושב בקוד, lib/permissions/plan.ts).
-- בלי drop ובלי מחיקת נתונים. אפשר להריץ שוב.

alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists marketing_email boolean not null default false;
alter table public.profiles add column if not exists marketing_whatsapp boolean not null default false;
alter table public.profiles add column if not exists marketing_sms boolean not null default false;
-- סוף חודש הפרו החינמי, ומתי נשלחה התזכורת 3 ימים לפני
alter table public.profiles add column if not exists trial_ends_at timestamptz;
alter table public.profiles add column if not exists trial_reminded_at timestamptz;
-- לקישור "הסרה" במייל, בלי כניסה לחשבון
alter table public.profiles add column if not exists unsubscribe_token uuid not null default gen_random_uuid();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_phone_valid') then
    alter table public.profiles add constraint profiles_phone_valid
      check (phone is null or phone ~ '^\+?[0-9]{9,15}$');
  end if;
end $$;
create unique index if not exists profiles_unsubscribe_token_idx on public.profiles (unsubscribe_token);
create index if not exists profiles_trial_ends_idx on public.profiles (trial_ends_at) where trial_ends_at is not null;

-- המשתמש משנה בעצמו רק את הטלפון והערוצים. החודש החינמי והתזכורת נקבעים בשרת.
grant update (phone, marketing_email, marketing_whatsapp, marketing_sms) on public.profiles to authenticated;

-- יומן ההסכמות: כל מתן או הסרה, עם הנוסח והגרסה. נכתב רק ע"י טריגרים; המשתמש רואה את שלו.
create table if not exists public.marketing_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null check (action in ('grant', 'withdraw')),
  channels text[] not null check (channels <@ array['email', 'whatsapp', 'sms']::text[] and cardinality(channels) > 0),
  wording text not null check (char_length(wording) between 1 and 1000),
  version text not null check (char_length(version) between 1 and 40),
  source text not null check (source in ('signup', 'settings', 'unsubscribe_link')),
  created_at timestamptz not null default now()
);
create index if not exists marketing_consents_user_idx on public.marketing_consents (user_id, created_at);
alter table public.marketing_consents enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'marketing_consents' and policyname = 'consents_read_own') then
    create policy consents_read_own on public.marketing_consents for select to authenticated
      using (user_id = auth.uid());
  end if;
end $$;
grant select on public.marketing_consents to authenticated;

-- חודש פרו חינם: למי שהסכים/ה בהרשמה ואימת/ה את המייל, פעם אחת בלבד.
create or replace function public.grant_signup_trial(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles p
  set trial_ends_at = now() + interval '30 days'
  where p.id = p_user
    and p.trial_ends_at is null
    and exists (
      select 1 from public.marketing_consents c
      where c.user_id = p_user and c.action = 'grant' and c.source = 'signup'
    );
end;
$$;
revoke all on function public.grant_signup_trial(uuid) from public;

-- הרשמה: יוצר פרופיל (כמו קודם), ואם סומנה ההסכמה: שומר אותה, את הטלפון ואת הערוצים.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_phone text := nullif(regexp_replace(coalesce(meta ->> 'phone', ''), '[\s\-()]', '', 'g'), '');
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(meta ->> 'display_name', ''),
      nullif(meta ->> 'full_name', ''),
      nullif(meta ->> 'name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    )
  );
  if meta ->> 'marketing_opt_in' = 'true' and nullif(meta ->> 'consent_wording', '') is not null then
    -- ההסכמה נרשמת כאן עם הנוסח המלא, לא כשינוי הגדרות
    perform set_config('tnufa.consent_source', 'signup', true);
    update public.profiles
    set marketing_email = true,
        marketing_whatsapp = true,
        marketing_sms = true,
        phone = case when v_phone ~ '^\+?[0-9]{9,15}$' then v_phone else null end
    where id = new.id;
    insert into public.marketing_consents (user_id, action, channels, wording, version, source)
    values (
      new.id, 'grant', array['email', 'whatsapp', 'sms'],
      left(meta ->> 'consent_wording', 1000),
      left(coalesce(nullif(meta ->> 'consent_version', ''), 'unknown'), 40),
      'signup'
    );
    perform set_config('tnufa.consent_source', '', true);
    -- Google: המייל כבר מאומת בהרשמה
    if new.email_confirmed_at is not null then
      perform public.grant_signup_trial(new.id);
    end if;
  end if;
  return new;
end;
$$;

-- אימות המייל אחרי הרשמה רגילה: מעניק את החודש החינמי
create or replace function public.handle_user_confirmed()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    perform public.grant_signup_trial(new.id);
  end if;
  return new;
end;
$$;
do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'on_auth_user_confirmed') then
    create trigger on_auth_user_confirmed
      after update of email_confirmed_at on auth.users
      for each row execute function public.handle_user_confirmed();
  end if;
end $$;

-- שינוי ערוץ בהגדרות נרשם ביומן (הסרה = withdraw, הפעלה מחדש = grant עם נוסח ההגדרות)
create or replace function public.log_marketing_change()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  added text[] := array[]::text[];
  removed text[] := array[]::text[];
  src text := coalesce(nullif(current_setting('tnufa.consent_source', true), ''), 'settings');
begin
  if src = 'signup' then
    return new;
  end if;
  if new.marketing_email and not old.marketing_email then added := added || 'email'::text; end if;
  if new.marketing_whatsapp and not old.marketing_whatsapp then added := added || 'whatsapp'::text; end if;
  if new.marketing_sms and not old.marketing_sms then added := added || 'sms'::text; end if;
  if old.marketing_email and not new.marketing_email then removed := removed || 'email'::text; end if;
  if old.marketing_whatsapp and not new.marketing_whatsapp then removed := removed || 'whatsapp'::text; end if;
  if old.marketing_sms and not new.marketing_sms then removed := removed || 'sms'::text; end if;
  if cardinality(added) > 0 then
    insert into public.marketing_consents (user_id, action, channels, wording, version, source)
    values (new.id, 'grant', added,
      'אני מסכים/ה לקבל מתנופה עדכונים ופרסומות בערוצים שסימנתי. אפשר להסיר בכל רגע.',
      'settings-v1', 'settings');
  end if;
  if cardinality(removed) > 0 then
    insert into public.marketing_consents (user_id, action, channels, wording, version, source)
    values (new.id, 'withdraw', removed, 'הסרה מעדכונים ופרסומות', 'withdraw-v1',
      case when src = 'unsubscribe_link' then 'unsubscribe_link' else 'settings' end);
  end if;
  return new;
end;
$$;
do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'profiles_marketing_log') then
    create trigger profiles_marketing_log
      after update of marketing_email, marketing_whatsapp, marketing_sms on public.profiles
      for each row execute function public.log_marketing_change();
  end if;
end $$;

-- הסרה מקישור במייל (בלי כניסה): לפי הטוקן האישי וערוץ אחד
create or replace function public.unsubscribe_marketing(p_token uuid, p_channel text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  found_id uuid;
begin
  if p_channel not in ('email', 'whatsapp', 'sms') then
    return false;
  end if;
  perform set_config('tnufa.consent_source', 'unsubscribe_link', true);
  update public.profiles
  set marketing_email = case when p_channel = 'email' then false else marketing_email end,
      marketing_whatsapp = case when p_channel = 'whatsapp' then false else marketing_whatsapp end,
      marketing_sms = case when p_channel = 'sms' then false else marketing_sms end
  where unsubscribe_token = p_token
  returning id into found_id;
  return found_id is not null;
end;
$$;
revoke all on function public.unsubscribe_marketing(uuid, text) from public;
grant execute on function public.unsubscribe_marketing(uuid, text) to anon, authenticated;

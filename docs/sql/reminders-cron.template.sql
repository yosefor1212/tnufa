-- תזכורות למשימות (שלב 9ב): Supabase קורא ל־/api/cron/reminders כל 5 דקות.
-- ב־Vercel Hobby אפשר Cron פעם ביום בלבד, לכן התזמון ב־Supabase (pg_cron + pg_net).
-- הגרסה עם הסוד האמיתי נמצאת ב־secrets/supabase-reminders-cron.sql (לא ב־git).
-- את <CRON_SECRET> מחליפים בערך של CRON_SECRET מ־Vercel. אפשר להריץ שוב: מעדכן את הסוד ואת התזמון.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

do $$
declare
  v_id uuid;
begin
  select id into v_id from vault.secrets where name = 'tnufa_cron_secret';
  if v_id is null then
    perform vault.create_secret('<CRON_SECRET>', 'tnufa_cron_secret', 'תנופה: הסוד של ה־cron');
  else
    perform vault.update_secret(v_id, '<CRON_SECRET>');
  end if;
end $$;

select cron.schedule(
  'tnufa-reminders',
  '*/5 * * * *',
  $job$
  select net.http_get(
    url := 'https://tnufa-two.vercel.app/api/cron/reminders',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'tnufa_cron_secret')
    ),
    timeout_milliseconds := 30000
  );
  $job$
);

-- בדיקה: select * from cron.job_run_details order by start_time desc limit 5;

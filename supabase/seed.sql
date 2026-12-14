-- Development sample data (local Supabase only: `npx supabase db reset`).
-- Creates a demo user: demo@tnufa.local / demo12345
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'demo@tnufa.local',
  extensions.crypt('demo12345', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"display_name":"משתמש לדוגמה"}', now(), now(),
  '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
values (
  gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"demo@tnufa.local"}', 'email', now(), now(), now()
) on conflict do nothing;

insert into public.items (id, owner_id, name, type, stage, description, notes) values
  ('22222222-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'בול בקטע', 'business', 'active',
   'עסק פעיל לדוגמה', 'אתר: https://example.com'),
  ('22222222-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'אפליקציית מתכונים', 'idea', 'validating',
   'רעיון בבדיקה', null),
  ('22222222-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'סדנאות קרמיקה', 'idea', 'idea',
   null, null)
on conflict (id) do nothing;

insert into public.tasks (item_id, title, created_by) values
  ('22222222-0000-0000-0000-000000000001', 'לעדכן מחירון', '11111111-1111-1111-1111-111111111111'),
  ('22222222-0000-0000-0000-000000000001', 'לשלוח הצעת מחיר ללקוח', '11111111-1111-1111-1111-111111111111'),
  ('22222222-0000-0000-0000-000000000002', 'לדבר עם 5 לקוחות פוטנציאליים', '11111111-1111-1111-1111-111111111111');

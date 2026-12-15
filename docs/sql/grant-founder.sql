-- מתן מעמד "מייסד/ת" (הכל פתוח, בלי תשלום) למשתמש לפי אימייל.
-- להחליף את האימייל ולהריץ ב־Supabase → SQL Editor. מחזיר את השורה שעודכנה (אם אין שורה: אין משתמש כזה).
update public.profiles
set plan = 'founder'
where lower(email) = lower('someone@example.com')
returning id, email, plan;

-- להחזיר לתוכנית חינם:
-- update public.profiles set plan = 'free' where lower(email) = lower('someone@example.com') returning id, email, plan;

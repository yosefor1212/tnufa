# תנופה

הרעיונות והעסקים שלי. אפליקציית ווב בעברית לניהול רעיונות, מיזמים ועסקים.
מבנה הקוד וכללי העבודה: `CLAUDE.md`. האפיון: `docs/spec.md`.

## הרצה מקומית

דרישות: Node.js 22 ומעלה.

```bash
npm install
cp .env.example .env.local   # ולמלא את הערכים מ־Supabase
npm run dev
```

האפליקציה תעלה בכתובת http://localhost:3000.

## משתני סביבה

| משתנה                                  | מה זה                                     | איפה מוצאים                       |
| -------------------------------------- | ----------------------------------------- | --------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | כתובת הפרויקט ב־Supabase                  | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | המפתח הציבורי (publishable / anon)        | אותו מקום                         |
| `NEXT_PUBLIC_SITE_URL`                 | הכתובת הציבורית של האתר, לקישורים במיילים | ב־Vercel לא חובה, מזוהה אוטומטית  |

שני המפתחות של Supabase ציבוריים מטבעם. ההגנה על הנתונים היא ב־RLS בבסיס הנתונים.
**אין להכניס לאפליקציה את מפתח ה־service_role.**

## הקמה ראשונה (פעם אחת)

### 1. Supabase

1. נרשמים ב־https://supabase.com (מסלול חינמי) ויוצרים פרויקט חדש. אזור מומלץ: Frankfurt (eu-central-1).
2. מעתיקים את `Project URL` ואת ה־`publishable key` מ־Project Settings → API.
3. מריצים את ה־migrations (מתוך תיקיית הפרויקט):
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```
   לחלופין: SQL Editor בלוח הבקרה, ולהדביק את הקבצים שב־`supabase/migrations/` לפי הסדר.
4. Authentication → URL Configuration:
   - Site URL: הכתובת של האתר ב־Vercel (למשל `https://tnufa.vercel.app`)
   - Redirect URLs: `https://tnufa.vercel.app/auth/callback` וגם `http://localhost:3000/auth/callback`
5. Authentication → Sign In / Providers → Email: להשאיר את "Confirm email" פעיל. אורך סיסמה מינימלי: 8.

### 2. התחברות עם Google

1. ב־Google Cloud Console: APIs & Services → Credentials → Create OAuth client ID → Web application.
2. ב־Authorized redirect URIs מוסיפים את הכתובת ש־Supabase מציג במסך ספק Google
   (בצורה `https://<project-ref>.supabase.co/auth/v1/callback`).
3. מעתיקים את Client ID ו־Client Secret ל־Supabase → Authentication → Providers → Google ומפעילים.
4. ב־OAuth consent screen מעבירים את האפליקציה ל־**In production**. במצב Testing רק משתמשי בדיקה
   שהוגדרו שם יכולים להיכנס.
5. ב־Supabase → Authentication → URL Configuration: Site URL היא כתובת האתר, וב־Redirect URLs
   מופיעה `https://<האתר>/auth/callback` (ולפיתוח גם `http://localhost:3000/auth/callback`).

מצב נוכחי: פעיל, בפרויקט Google Cloud `tnufa-517722`, במצב In production.

### 3. Vercel

1. נרשמים ב־https://vercel.com עם חשבון GitHub, ובוחרים Add New → Project → את ה־repository של תנופה.
2. ב־Environment Variables מוסיפים את `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   ו־`NEXT_PUBLIC_SITE_URL` (הכתובת הקבועה של האתר, לקישורים במיילים).
3. Deploy. כל push ל־`main` מעלה גרסה חדשה לאוויר.

### 4. מיילים

בלי הגדרה, Supabase שולח מיילי הרשמה רק במכסה קטנה (כמה בשעה), ורק לכתובות של חברי הצוות בפרויקט.
לפני פתיחה לציבור צריך לחבר שירות מייל (SMTP). אותו חשבון SMTP משמש לשני דברים:

1. **מיילי הרשמה ואיפוס סיסמה:** ב־Supabase → Authentication → Emails → SMTP Settings. תבניות מייל בעברית
   מוכנות להדבקה ב־`docs/email-templates/`.
2. **מיילי הזמנה לפריט:** ב־Vercel → Settings → Environment Variables מוסיפים `SMTP_HOST`, `SMTP_PORT`,
   `SMTP_USER`, `SMTP_PASS` ו־`EMAIL_FROM` (ראו `.env.example`). בלי המשתנים האלה ההזמנה עדיין עובדת:
   הבעלים מקבל קישור להעתקה ושולח אותו בעצמו.

מצב נוכחי: SMTP דרך **Brevo** (`smtp-relay.brevo.com`, פורט 587, STARTTLS), שם השולח "תנופה".
כתובת השולח חייבת להיות מאומתת ב־Brevo (Senders). את משתמש ה־SMTP והמפתח לוקחים מ־Brevo →
SMTP & API, ומדביקים רק ב־Supabase וב־Vercel, אף פעם לא בקוד. `EMAIL_FROM` בצורה `תנופה <address>`.

## בדיקות

```bash
npm run check                         # typecheck, ESLint, Prettier, בדיקות יחידה
npm run test:db                       # בדיקות הרשאות (RLS) מול Postgres מקומי
npm run build && npm run test:e2e     # Playwright, מחשב ואייפון
```

`test:db` צריך Postgres 15 ומעלה שאפשר למחוק בו בסיסי נתונים, בכתובת `TEST_DATABASE_URL`
(ברירת מחדל `postgres://postgres@localhost:54329/postgres`). הבדיקות יוצרות בסיס נתונים חדש בכל הרצה.

זרימות מלאות מול Supabase אמיתי רצות רק עם חשבון בדיקה מאושר: `E2E_EMAIL` ו־`E2E_PASSWORD`
(ולעבודה משותפת גם `E2E_EMAIL2`). מול האתר החי: `E2E_BASE_URL=https://...`.
איזו בדיקה מכסה כל בדיקת קבלה מהאפיון: `docs/acceptance.md`.

## התקנה בטלפון

תנופה היא PWA: באייפון, ב־Safari, שיתוף ← "הוספה למסך הבית". באנדרואיד, ב־Chrome, תפריט ←
"התקנת אפליקציה". ההוראות מופיעות גם בדף ההגדרות.

## שינוי בבסיס הנתונים

רק דרך migration חדש:

```bash
npx supabase migration new <short_name>
```

אחר כך מעדכנים את `src/types/database.ts`, מוסיפים בדיקה ב־`tests/db/`, ומריצים `npx supabase db push`.

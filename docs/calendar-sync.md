# סנכרון דו־כיווני עם Google Calendar (שלב 11ד): תשתית, כבוי

מה כבר קיים בקוד:

- `src/lib/calendar-sync/`: מתג (`calendarSyncEnabled`), המרה משימה ↔ אירוע (`google-map.ts`, נבדק),
  לקוח ל־Google Calendar API (`google.ts`: הרשאה, טוקנים, יצירה/עדכון/מחיקה של אירוע, שינויים לפי syncToken),
  הצפנת refresh token ב־AES-256-GCM (`crypto.ts`).
- migration 0025: `calendar_connections` (חיבור לכל משתמש, טוקן מוצפן, syncToken) ו־`task_calendar_links`
  (איזו משימה היא איזה אירוע). רק השרת ניגש אליהן; המשתמש רואה סטטוס דרך `my_calendar_connection()`.
- `/api/calendar-sync/google/start` ו־`/callback`: מחזירים 503 כל עוד הסנכרון כבוי.

מה צריך כדי להפעיל (החלטה של יוסף, לא דחוף):

1. ב־Google Cloud (אותו פרויקט tnufa-517722): להפעיל את Google Calendar API, וליצור **OAuth client נפרד**
   מזה של ההתחברות, עם redirect ל־`https://tnufa-two.vercel.app/api/calendar-sync/google/callback`.
2. הרשאת `calendar.events` היא "רגישה": Google דורשת אימות של האפליקציה (מדיניות פרטיות, סרטון הדגמה, כמה שבועות).
   עד האימות זה עובד רק ל־100 משתמשי בדיקה שמוגדרים ידנית.
3. ב־Vercel: `GOOGLE_CALENDAR_SYNC_ENABLED=true`, `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`,
   `CALENDAR_TOKEN_KEY` (מחרוזת אקראית ארוכה). את הסודות מדביקים ישירות ב־Vercel.
4. להשלים בקוד: state חתום ב־start, שמירת החיבור ב־callback, ריצה במשימה המתוזמנת (דחיפת משימות ששונו,
   משיכת שינויים לפי syncToken), וכפתור "חיבור Google Calendar" בהגדרות.

כללי הסנכרון (כבר בקוד ההמרה): עוברים רק יום, שעה, משך ושם. אירוע שנמחק ב־Google רק מנקה את התכנון של
המשימה, לא מוחק אותה. כניסה עם Google נשארת בלי הרשאת יומן.

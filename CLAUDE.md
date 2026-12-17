# תנופה: הנחיות לעבודה על הקוד

@AGENTS.md

## מה זה

תנופה ("הרעיונות והעסקים שלי") היא אפליקציית ווב לניהול רעיונות, מיזמים ועסקים: באיזה שלב כל אחד,
במה עובדים היום ומה הספקתי. רב־משתמשים מהיום הראשון, כל הממשק בעברית ומימין לשמאל.
האפיון המלא: `docs/spec.md`. יומן החלטות: `docs/decisions.md`. בדיקות קבלה: `docs/acceptance.md`.

## טכנולוגיה

Next.js 16 (App Router, Cache Components פעיל), TypeScript strict, Supabase (Postgres, Auth, RLS),
Tailwind CSS 4, Vitest, Playwright. אחסון ב־Vercel.

> ב־Next.js 16 הקובץ `middleware.ts` נקרא `src/proxy.ts`. נתונים אישיים (cookies, Supabase) חייבים לשבת
> בתוך `<Suspense>` או בעמוד שיש לו `loading.tsx`, אחרת ה־build נכשל. גם `usePathname` בתפריטים יושב
> בתוך Suspense (ראה `AppShell`: `SideNav` / `SideNavView`).

## היסטוריה ("מי עשה מה")

כל פעולה על פריט נרשמת ב־`item_events` ע"י טריגרים בבסיס הנתונים: יצירה, שלב, סוג, השהיה/החזרה,
ארכיון/שחזור, שינוי שם, עדכון פרטים, בחירת צעד הבא, ופעולות משימות (הוספה, השלמה, ביטול השלמה,
שינוי שם, אחראי, מחיקה). הטקסט בעברית נבנה ב־`features/items/history.ts`. סוג פעולה חדש = ערך חדש
ב־enum `item_event_kind` ב־migration, ב־`ItemEventKind`, ובמשפט ב־`he.history`.

## מבנה תיקיות

```
src/app/            נתיבים בלבד, דקים. עמוד רק מרכיב רכיבים מתוך features/
  (auth)/           login, signup, forgot-password, reset-password
  (app)/            today, items, items/[id], reports, settings (מאחורי התחברות, עם AppShell)
  auth/callback/    סיום קישורי מייל ו־Google
  legal/            פרטיות, תנאי שימוש והצהרת נגישות (קישור אליהם בתחתית כל עמוד: SiteFooter)
src/features/<x>/   תחום: components/, actions.ts (server actions), queries.ts, types.ts, index.ts
  tasks/            משימות בדף פריט + פעולות "היום" (addToToday, removeFromToday). בלי queries:
                    הנתונים מגיעים מ־getItemDetail, כך שרכיבי לקוח יכולים לייבא את ה־index
                    סדרה (שלב 1 חלק 2): paused / until / each בחוק, series.ts (טהור: seriesAllows, seriesStats), roll-actions.ts (מופעים חסרים ב"היום"), SeriesStatsLine
                    משימות חוזרות (11א): recurring.ts יוצר את המופע הבא בסימון "בוצע". החוק והתבנית ב־tasks.recurrence,
                    החישוב (טהור) ב־lib/planning/recurrence.ts, קריאת הטופס ב־recurrence-form.ts
                    תת־משימות (12ב): tasks.checklist (jsonb), שינוי רק דרך edit_task_checklist (אטומי, RLS של המשימה).
                    TaskChecklist בשורה, מונה ב־TaskMeta (היום). המופע הבא של משימה חוזרת מקבל את הרשימה בלי סימונים
                    אבני דרך (טהור): lib/planning/milestones.ts.
                    מצבים ותלויות (שלב 2 חלק 1, migration 0034): state-actions.ts (setTaskState, setTaskDependencies), TaskStatePanel בגיליון העריכה,
                    לוגיקה טהורה ב־lib/planning/states.ts (taskStateOf, openBlockers). בוטלה = status cancelled, מוצגת בנפרד. טקסטים ב־he-stage2.ts
                    עריכה (17ב): לחיצה על השורה (TaskRowButton) פותחת TaskEditDialog, בדף הפריט ובהיום. "דחייה למחר": postpone.ts
  today/            getTodayData, לוגיקה טהורה ב־logic.ts (נבדקת ב־tests/unit/today.test.ts)
                    "סדר לי את היום": /today/plan (DayPlanner, plan-queries.ts, plan-actions.ts), הכללים ב־lib/planning/day.ts
  members/          משתתפים והזמנות: MembersSection, דף /invite/[token], מייל הזמנה (email.ts). תחום אחריות למשתתף (migration 0045, setResponsibility). סינון משימות לפי אחראי: tasks/assignee-filter.ts (?assignee=)
  quick-add/        כפתור "הוספה מהירה" (צף בנייד, בתפריט במחשב): רעיון או משימה. טקסט חופשי (12א): "מחר ב־17:00 ... דחוף"
                    נקרא ב־lib/planning/parse-text.ts (טהור, בלי AI), תצוגה מקדימה ב־FreeTextPreview, השרת ממלא רק שדות ריקים
                    שיתוף מאפליקציות (15ב): share_target ב־manifest → /share (ShareView, parseShared ב־share.ts, saveShared).
                    נשמר כרעיון (הפרטים בהערות) או כמשימה בפריט. ההפניה ללוגין שומרת גם את ה־query (session.ts)
                    ברירות מחדל (17ב, defaults.ts): לשונית לפי המסך, פריט: הפתוח / האחרון במכשיר / "כללי"
                    קלט קולי (15א): VoiceButton (Web Speech API, he-IL), מוסתר בדפדפן בלי זיהוי דיבור. הטקסט נכנס לאותו שדה
  export/           בניית CSV/JSON. הנתיבים עצמם ב־src/app/export/ (today, report, data/[file])
  pwa/              רישום service worker וכרטיס "התקנה במסך הבית". הקבצים עצמם: public/sw.js, public/offline.html
  items/            דף פריט בלשוניות (17ב, Tabs ב־components/ui): משימות / פרטים ומטרה / שיתוף / היסטוריה.
                    בבדיקות e2e: openTab(page, "פרטים ומטרה") לפני שדות הפריט; openSection(page) פותח את ההיסטוריה
                    פריט אישי "כללי" (17ב, migration 0031): items.is_general, ensure_general_item(). לא בלוח ולא בדירוג
  items/importance.ts, order-actions.ts, ItemOrderList  סדר חשיבות ידני (שלב 1, /items/order), "בפוקוס עכשיו" (FocusControl), "לא רלוונטי" (ארכיון עם not_relevant_at). טקסטים ב־he-stage1.ts
  projects/         פרויקטים בתוך פריט (שלב 1, migration 0032): ProjectsPanel, ProjectSelect, groupTasksByProject. "כללי" קבוע. הרשאות לפי פרויקט (migration 0042): saveProjectAccess, can_see_project ב־RLS של משימות, רק הבעלים מגביל
  import/           ייבוא משימות (שלב 1 חלק 3, /import; שלב 3: text.ts + ImportText, הדבקה או הכתבה): parse.ts טהור (CSV/JSON/Excel לטבלה, טיוטות, classify לכפילויות והיסטוריה), actions.ts (importTasks, getTaskTitles), ImportView. טקסטים ב־he-import.ts
  today/ (שלב 2 חלק 4, migration 0036): סדר ידני (reorderToday, today_selections.position, ?order=manual), compareOpenEntries (ידני, דחיפות, שעה, חשיבות הפריט), DaySummaryCard + daySummary (day-view.ts)
  planner/          תכנון שבועי וחודשי (שלב 2 חלק 5, /planner, בלי migration): logic.ts טהור (buildPlanPeriod), queries.ts, PlannerView, PlaceTask (שיבוץ משימה בלי יום דרך moveTask של היומן)
  reports/ (שלב 3): ?member= הדוח האישי של משתתף בפריט משותף (memberId ב־ReportParams, focusedMember ב־ReportData)
  reports/compare.ts  השוואה לתקופה הקודמת (change, comparePeriods) בכל דוח: PeriodComparisonCard
  landing/          דף הבית הציבורי `/` (שלב 4): LandingView, LandingDemo (הדגמה "מרעיון לתוכנית": 4 שאלות אמיתיות דרך `lib/planning/scorecard.ts`, בלי שמירה), טקסטים ב־he-landing.ts, צילומים ב־public/landing
  feedback/         משוב ודיווח תקלות (שלב 4, migration 0041) בהגדרות: actions.ts, kinds.ts (קבועים בנפרד, כי "use server" מייצא רק פונקציות async), FeedbackForm; notify.ts: פוש לבעלים על משוב חדש (FEEDBACK_NOTIFY_EMAIL, אחרי התשובה עם after())
  assistant/        שלב 3 חלק 6 (migration 0040, /assistant): עוזר AI שמציע בלבד ויוצר רק באישור (actions.ts: askAssistant, approveProposals; גם שינוי/מחיקה של משימה קיימת, רק באישור ומחיקה באישור נפרד). הליבה ב־lib/ai: proposals.ts (קריאת תשובה, טהור), anthropic.ts (קריאה למודל, ANTHROPIC_API_KEY), quota.ts (מכסה)
  ceo/              מסך מנכ״ל (שלב 2 חלק 3, /ceo, בלי migration): logic.ts טהור (buildCeo: מספרים ורשימות), queries.ts, CeoView. כל מספר לחיץ: ?show=overdue|waiting|blocked|open|stuck פותח את הרשימה מתחת, פריטים/דוחות מובילים למסכים שלהם
  documents/        שלב 3 חלק 4 (migration 0039): תיקיית מסמכים לפריט, קישורים עם "מי רואה" (DocumentsSection בלשונית "פרטים ומטרה"), logic.ts (parseDocumentUrl, checkFile). העלאת קבצים (migration 0043): actions.ts (prepareUpload, registerUpload), download.ts + /export/document/[id], bucket פרטי item-documents (SUPABASE_SECRET_KEY)
  finance/          שלב 3 חלק 2 (migration 0038): הכנסות והוצאות לפריט (FinanceSection בלשונית "פרטים ומטרה", רק לעורכים), logic.ts טהור (parseAmount באגורות, summarize, byMonth). טקסטים ב־he-stage3.ts
  goals/            שלב 2 חלק 2 (migration 0035): מטרות נוספות לפריט (item_goals, ExtraGoals) ואבני דרך קבועות (item_milestones, Milestones, milestones.ts טהור). נטענים ב־getItemDetail, בלשונית "פרטים ומטרה". טקסטים ב־he-stage2.ts
  items/goals.ts    מטרה לפריט: goalStatus (אחוז, הושגה, באיחור). תאריכי יעד: isOverdue ב־lib/dates
  items/parking.ts  חניה: מתי אפשר להפעיל פריט חדש (parkingStatus), מה נחשב פעיל (isActiveItem)
  items/tags.ts     תגיות לפריט (12ג, items.tags) וסינון ?tag=. מסננים שמורים: saved_filters (אישי, עד 20),
                    saved-filters.ts / saved-filter-actions.ts, SavedFilters. filtersToQuery = אותם שמות כמו parseItemFilters
  items/board.ts    לוח שלבים (13ב): /items/board, עמודה לכל שלב (StageBoard, BoardCard). גרירה במצביע + כפתורי
                    "השלב הקודם/הבא" בכל כרטיס (החלופה הנגישה). השינוי דרך setItemStage, כמו בדף הפריט
  items/score-basis.ts  שלב 3 (migration 0037): "נתון מאומת"/"השערה" + הסבר לכל תשובה (parseBasis, basisSummary), טקסטים ב־he-stage3.ts
  items/scorecard.ts  בדיקת כדאיות (17ז): 7 שאלות, 4 תשובות (1/2/4/5), ציון מתוך 100, המלצה וצעד הבא. אשף: FeasibilityWizard,
                    תוצאה: FeasibilityResult. מסך "איזה רעיון הכי שווה" /ranking (RankingView), ?check=1 בדף פריט פותח את האשף
  review/           סיכום שבועי (/review): logic.ts טהור, load.ts (עובד גם עם לקוח השרת של ה־cron), פוקוס שבועי, מייל
  onboarding/       מסך פתיחה (פופאפ), סיור מודרך (data-tour על התפריטים), דף /help. ?welcome=1 / ?tour=1 פותחים
                    סיור לכל מסך (17ז): "איך זה עובד?" בכותרת, הצעה פעם אחת בביקור הראשון (localStorage), ScreenTourOffer
  cron/             המשימה היומית (/api/cron/daily, vercel.json): מייל שבועי ביום שישי. מוגן ב־CRON_SECRET
  push/             התראות Web Push: הפעלה בהגדרות (PushSettings), הודעות בוקר ואיחור (messages.ts, daily.ts)
  reminders/        תזכורות למשימות: /api/cron/reminders כל 5 דקות מ־pg_cron של Supabase (docs/sql/reminders-cron.template.sql)
  export/ics.ts     "הוספה ליומן": קובץ .ics למשימה עם התראה (/export/task/[id]). taskEventLines/calendarIcs משותפים
  calendar/         קישור יומן אישי (11ג): /api/calendar/<token>.ics (בלי התחברות, הטוקן הוא הסוד, נקרא עם המפתח הסודי).
                    הסינונים בכתובת (filters.ts), RRULE למשימות חוזרות, הגדרות: CalendarFeedSection
  accessibility/    כפתור ותפריט הנגישות (9ו): classes על <html>, EARLY_SCRIPT ב־head, שמירה במכשיר ובפרופיל
                    מצב כהה (12ד): theme (לפי המכשיר/בהיר/כהה) באותן העדפות, class theme-dark. הצבעים הכהים = דריסת
                    משתני הצבע ב־globals.css (גם white/red/amber...). כרטיסי "גיבור" ירוקים: class tnufa-hero
  settings/         הגדרות בקבוצות (17ז, SettingsGroups.tsx, ?section=). כל קבוצה טופס משלה; parseProfileForm שומר רק מה שנשלח
  billing/          תוכניות (getMyBilling), הסכמה לדיוור והסרה (/unsubscribe), חודש חינם. מתג BILLING_ENABLED ב־lib/billing
                    נוסח ההסכמה ב־he-billing.ts; שינוי נוסח = CONSENT_VERSION חדש ב־lib/billing/consent.ts
                    /pricing (ציבורי), /subscription, webhook.ts (אירועי סליקה, פג תוקף מנוי)
  templates/        תבניות (12ה): מוכנות ב־he-templates.ts, אישיות ב־item_templates (עד 30). payload.ts טהור (parsePayload
                    מסנן הכול), apply.ts מוסיף משימות לפריט חדש (createItem, שדה template), SaveAsTemplate, MyTemplates בהגדרות
  schedule/         יומן (13א): /calendar?view=day|week&date=&mode=list. גרירה במצביע (CalendarGrid) + חלופה נגישה:
                    כפתור "העברה" (MoveDialog, תאריך ושעה) ותצוגת רשימה. moveTask ב־actions.ts, החישובים ב־lib/planning/calendar.ts
  focus/            טיימר פוקוס (14א): /focus, 25/50 דקות. הטיימר הרץ שמור במכשיר (store.ts, localStorage) ושומר את עצמו
                    בסוף. focus_sessions (אישי, item_id אופציונלי). השרת לא מקבל יותר דקות ממה שעבר באמת (validSession).
                    סיכומים: getMyFocusTotals בדוחות, focus ב־loadReview (הסיכום השבועי)
  habits/           הרגלים (14ב): /habits. הרגל = משימה חוזרת עם habit: true בחוק (tasks.recurrence), בלי migration.
                    רצף, שיא ומפת שנה מחושבים ב־lib/planning/habits.ts (טהור) מהמופעים שהושלמו באותה סדרה (series_id)
                    17ז: perDay (כמה פעמים ביום) ו־perWeek (יעד שבועי, רצף בשבועות) בחוק. HabitFrequency, Stepper, +1 (HabitPlusOne),
                    TodayHabits במסך היום. שעות: TimeChips (components/ui), גם במשימה חוזרת רגילה
  referral/         "שיתוף תנופה" (17ז): ShareAppHost (חלון אחד, OPEN_SHARE_APP_EVENT), getShareLink. הקוד ב־lib/referral.ts
                    (hash, נשמר ב־metadata בהרשמה). תמונת השיתוף: src/app/opengraph-image.tsx (גופנים ב־assets/fonts,
                    עברית הפוכה ידנית כי Satori מסדר משמאל לימין)
  reports/          getReport, הגדרות בכתובת (params.ts), ספירות (logic.ts). תקופות ב־lib/dates/periods.ts
src/components/ui/  רכיבים כלליים (Button, TextField, Card, EmptyState, CheckButton, Dialog...)
                    Explain ("?" ליד מושג, הטקסטים ב־he.explain), TimeChips, ScreenTourButton
src/components/layout/  SideNav (מחשב, צד ימין), BottomNav + MoreSheet ("עוד") + MobileTopBar (נייד), AppShell
src/lib/supabase/   server.ts, client.ts, session.ts (רענון סשן והפניה ללוגין), admin.ts (מפתח סודי, רק ל־cron)
src/lib/legacy-redirects.ts, tour-placement.ts  כתובות ישנות שמופנות למסך הנכון (בדיקת קישורים: tests/unit/links.test.ts, tests/e2e/links.spec.ts), והצבת בועת הסיור ליד האלמנט (טהור)
src/lib/dates/      כל חישובי התאריכים ואזורי הזמן (שעות ביום: time.ts). רק כאן
src/lib/planning/   תכנון משימה: דחיפות, יום ושעה, משך, מיון ברירת מחדל, קריאת השדות מטופס. טהור
src/lib/permissions/ roles.ts (טבלת הרשאות), plan.ts (בדיקת תוכנית). רק כאן
src/lib/billing/    flag.ts (BILLING_ENABLED), consent.ts, price.ts, provider.ts (PaymentProvider), providers/ (PayPlus, Max: ריקים),
                    signature.ts (HMAC), invoices.ts (InvoiceIssuer). webhook: /api/billing/webhook/[provider], 503 כשכבוי
src/lib/calendar-sync/  סנכרון Google Calendar (11ד, כבוי): מתג, המרה משימה↔אירוע, לקוח API, הצפנת טוקן. docs/calendar-sync.md
src/lib/inbound-email/  משימות מהמייל (15ג, כבוי): flag.ts (INBOUND_EMAIL_*), parse.ts (טהור). webhook: /api/inbound/email,
                    חתום ב־HMAC. היצירה עצמה: create_task_from_email (migration 0030, רק service_role). docs/email-to-task.md
src/lib/csv/        toCsv (BOM, הגנה מנוסחאות) ו־csvHeaders (שם קובץ בעברית)
src/lib/push/       שליחת Web Push (web-push). המפתח הציבורי בקוד, הפרטי ב־VAPID_PRIVATE_KEY
src/lib/email/      שליחת מיילים ב־SMTP (לא חובה: בלי הגדרות מוצג קישור להעתקה)
src/lib/accessibility-config.ts  רכז הנגישות (שם וטלפון) להצהרת הנגישות ולתפריט
src/app/(app)/design-preview/  לוח עיצוב לאישור (שלב 18, הצעה בלבד, לא מוחל על האפליקציה; CSS ו־he-design-board.ts משלו). נמחק אחרי ההחלטה
docs/roadmap.md  תוכנית שלבים 0–4 (הכלל: לבדוק מה קיים ולהרחיב, לא לבנות מחדש ולא למחוק יכולות). docs/pending-migrations.md: מה יוסף צריך להריץ
src/app/not-found.tsx  דף 404 בעברית
src/lib/i18n/he.ts  כל הטקסטים שהמשתמש רואה. רק כאן (המסמכים המשפטיים ב־he-legal.ts, שלב 9 ב־he-planning.ts)
src/types/database.ts  טיפוסי בסיס הנתונים. לעדכן עם כל migration
supabase/migrations/  כל שינוי בבסיס הנתונים, כקובץ ממוספר חדש
tests/unit/  tests/db/ (RLS מול Postgres; security-audit בודק כל טבלה, backup-restore בודק שחזור; docs/backup-restore.md)  tests/e2e/ (Playwright)
```

## כללים

- עמוד לא מכיל לוגיקה. לוגיקה, שאילתות ופעולות בתוך התיקייה של התחום.
- תחום חושף רק את `index.ts`. אסור לייבא `@/features/x/...` פנימי (ESLint חוסם). בדיקות מותרות.
- אין כפילויות: תאריכים רק ב־`lib/dates`, הרשאות רק ב־`lib/permissions`, טקסטים רק ב־`lib/i18n/he.ts`.
- קובץ מעל כ־250 שורות מפצלים.
- TypeScript strict, בלי `any`. שמות קוד באנגלית, טקסט למשתמש בעברית.
- **אבטחה בבסיס הנתונים:** RLS על כל טבלה, וטריגרים לכללים שאי אפשר לבטא ב־RLS (רק בעלים מעביר לארכיון,
  זמן השלמה נקבע בשרת, היסטוריה נכתבת רק ע"י טריגרים). הממשק רק מסתיר, לא מגן.
- **הרשאות טבלה מפורשות:** בפרויקטי Supabase חדשים אין הרשאות אוטומטיות ל־`authenticated`. כל טבלה
  חדשה צריכה `grant` מפורש ב־migration (ראה `0005_table_grants`), בנוסף ל־RLS. ה־stub בבדיקות מתנהג אותו דבר.
  גם `service_role` (המפתח הסודי של ה־cron) לא מקבל הרשאות לבד: `0016_service_role_grants` נותן גם לטבלאות עתידיות.
- שינוי בבסיס הנתונים: רק migration חדש ב־`supabase/migrations/`, ואז לעדכן את `src/types/database.ts`
  ולהוסיף בדיקה ב־`tests/db/`.
- commit קטן ומוסבר בסוף כל שלב. hook של husky מריץ lint-staged (ESLint + Prettier) לפני כל commit.
- רכיב לקוח (`"use client"`) לא מייבא index של תחום שיש בו `queries.ts` (`server-only`). לכן ל־`tasks` אין
  queries, ו־`today` מייבא ממנו פעולות.
- **נגישות (ת"י 5568 / WCAG 2.1 AA):** כל מסך חדש נכנס לבדיקת axe ב־`tests/e2e/a11y.spec.ts`. כפתור ראשי
  בירוק `brand-700` (לא 600: ניגודיות). תווית לקורא מסך (`aria-label`) מתחילה בטקסט שעל הכפתור ("עריכה: ...").
  אזור מגע לפחות 44px (`min-h-11`/`size-11`). לא להסתמך על צבע בלבד.
- **מצב כהה (12ד):** צבע חדש מ־Tailwind (למשל `bg-rose-50`) צריך גם ערך כהה ב־`html.theme-dark` ב־globals.css.
  כל מסך חדש נכנס גם ל־`tests/e2e/dark-mode.spec.ts`.
- **עיצוב (9ה):** צבעים רק מה־tokens ב־`globals.css` (`brand-*`, `lime`, `idea-*`, `report-*`, `ink`, `muted`, `surface`).
  כרטיסים `rounded-3xl`. אנימציות רק עם `motion-reduce:hidden` / `.tnufa-*` שנכבות ב"הפחתת תנועה".
- תאריכים בתוך טקסט עברי (למשל טווח "13.12–19.12.2026") עוטפים ב־`<bdi dir="ltr">`, אחרת הסדר מתהפך.
- בדיקות e2e רצות במקביל על אותו חשבון בדיקה. לבדוק רק את מה שהבדיקה עצמה יצרה, לא ספירות כלליות.
- בדיקות e2e: עזרים משותפים ב־`tests/e2e/helpers.ts`. לאתר אלמנטים לפי role ושם נגיש.
  `login()` מדלג על מסך הפתיחה אם הוא מופיע (חשבון חדש). בכניסה בדרך אחרת קוראים ל־`dismissWelcome()`.
  היסטוריה ו"שינויים בתקופה" מקופלים (`Disclosure`): `openSection(page)` לפני בדיקת השורות.
- **טפסים:** כל טופס עם server action עובר דרך `useFormAction` (לא `action={...}` ישירות, זה מוחק קלט).
  שגיאות לפי שדה (`fieldErrors`, `error` ב־TextField/NumberField), סיכום ב־`FormErrors`, מספרים ב־`NumberField`.
  טופס חדש נכנס ל־`tests/e2e/form-errors.spec.ts`.
- **נייד קודם (17ו):** אין כפתור אייקון־בלבד בנייד (מילה קצרה ליד/מתחת לאייקון). אזור מגע 44px, שדות 16px לפחות.
  חלון = `Dialog` (גיליון תחתון בנייד). מסך חדש נכנס ל־`tests/e2e/mobile.spec.ts` (360/375/390 ולרוחב). הודעה קצרה
  עם "בטל": `showToast` מ־components/ui. ניווט בנייד: `BOTTOM_ITEMS` + `MORE_ITEMS` ב־nav-items.ts (גיליון "עוד").
- **סיור לכל מסך (17ז):** כל שינוי במסך מעדכן את הסיור שלו ואת "איך משתמשים". הצעדים ב־`SCREEN_ANCHORS`
  (`lib/screen-tours.ts`), הטקסטים ב־`he-tours.ts`, וכל צעד מצביע על אלמנט עם `data-tour`. "איך משתמשים" ב־`he.help.screens`
  (שורה קצרה ואייקון). מסך חדש מקבל סיור ונכנס ל־`tests/e2e/screen-tours.spec.ts`, שבודק שכל צעד מוצא את האלמנט שלו.
  כפתור "איך זה עובד?" (`ScreenTourButton`) כבר נמצא ב־`PageHeader`.
- כשהמבנה משתנה, לעדכן את הקובץ הזה.

## כללי עבודה קבועים (מיוסף)

1. **בדיקות:** בסוף כל שינוי רק הבדיקות שקשורות לשינוי. בדיקה מלאה של כל המערכת (כל ה־e2e, קישורים שבורים,
   נייד, נגישות) פעם אחת בסוף כל יום עבודה, לא אחרי כל שלב.
2. **פקודות:** כל פקודה עם `timeout` של 5 דקות לכל היותר. המתנה לפריסה או לאתר החי: בדיקה קצרה כל דקה, לא פקודה
   אחת ארוכה. אם משהו עובר 5 דקות, לעצור ולנסות אחרת.
3. **יוסף בודק פעם ביום או כשהוא מבקש.** לא מחכים לו: migration שצריך להריץ נרשם ב־`docs/pending-migrations.md`
   (מספר, מה הוא עושה, מה עובד בלעדיו) והעבודה ממשיכה. הקוד חייב לעבוד לפני שה־migration רץ.
4. **דיווח:** הערות ועדכונים מרוכזים בהודעה אחת קצרה בסוף כל שלב.

5. **בלי "להמשיך?":** לא עוצרים לשאול בין חלקים או שלבים. ממשיכים אוטומטית לפי `docs/roadmap.md`. עוצרים רק על החלטה שיוסף צריך לקבל, או על migration שממתין להרצה (ואז ממשיכים במה שלא תלוי בו).
6. **פנייה ביחיד:** טקסטים חדשים בממשק פונים בלשון יחיד ("סדר", "הכנס", "בחר"), לא ברבים.

## פקודות

```bash
npm run dev          # שרת פיתוח (צריך .env.local, ראה .env.example)
npm run check        # typecheck + lint + prettier + בדיקות יחידה
npm test             # בדיקות יחידה
npm run test:db      # בדיקות RLS. מרים Postgres מקומי לבד (scripts/ensure-test-db.sh)
E2E_EMAIL=... E2E_PASSWORD=... npm run test:e2e   # גם זרימה מלאה מול Supabase אמיתי (חשבון בדיקה מאושר)
E2E_EMAIL2=... E2E_PASSWORD2=...                  # חשבון שני, לבדיקת עבודה משותפת
npm run build && npm run test:e2e   # בדיקות Playwright (מחשב + אייפון)
bash scripts/local-stack/e2e.sh     # כל ה־e2e מול סביבה מקומית מלאה (Postgres+PostgREST+Auth) עם כל ה־migrations
SKIP_BUILD=1 bash scripts/local-stack/e2e.sh goals-flow   # בלי build מחדש, בדיקה אחת
```

כשיש migration שעוד לא הורץ ב־Supabase: הקוד חייב לעבוד גם בלעדיו (עמודה חסרה → `withColumnFallback` /
`isMissingColumn` ב־`lib/supabase/missing-column.ts`), ובודקים את זה מקומית עם
`MIGRATIONS_UNTIL=<מספר ה־migration האחרון שרץ> bash scripts/local-stack/e2e.sh`. אחר כך דוחפים ל־main.

בדיקות `test:db` משתמשות ב־`tests/db/supabase-stub.sql` (תחליף מינימלי ל־auth של Supabase) ויוצרות
בסיס נתונים חדש בכל הרצה.

## מצב שלבי הבנייה

- [x] שלב 1: הקמה, הרשמה וכניסה, פרופיל והגדרות, מחיקת חשבון, מבנה נתונים מלא ו־RLS
- [x] שלב 2: רעיונות ועסקים (רשימה, חיפוש וסינון, ארכיון, דף פריט, סוג, שלב, השהיה, היסטוריה מלאה "מי עשה מה")
- [x] שלב 3: משימות (הוספה, עריכה, השלמה, מחיקה, צעד הבא) ומסך "היום" (בחירה, השלמה, ביטול, הוצאה, מעבר ליום הבא)
- [x] שלב 4: דוחות (הדוח שלי / דוח פריט, יום-שבוע-חודש-שנה, אזור זמן, פירוט לפי פריט ומשתתף, שינויים)
- [x] שלב 5: עבודה משותפת (הזמנות בקישור/מייל, הרשאות, הסרה ועזיבה, אחראי למשימה, עדכון חי)
- [x] שלב 6: פוקוס ותקוע (סימון והתראות), הוספה מהירה, ייצוא CSV/JSON והדפסה
- [x] שלב 7: PWA (manifest, התקנה במסך הבית, דף אופליין), ליטוש לנייד, בדיקות קבלה (`docs/acceptance.md`)
- [x] שלב 8: מטרות ותאריכי יעד, כרטיס ציון ודירוג, חניה, סיכום שבועי ומייל, הדרכה וטיפים, התראות Push,
      נגישות ומסמכים משפטיים
- [x] שלב 9 (משוב ממשתמשת): 9א דחיפות/יום ושעה/משך, 9ב תזכורות ו־.ics, 9ג סדר לי את היום,
      9ד היסטוריה מקופלת, 9ה עיצוב מחדש, 9ו כפתור נגישות
- [x] שלב 10: תוכניות (חינם, פרו, משפחתי, מייסד), הסכמה לדיוור וחודש חינם, מגבלות בשרת, מחירים ומנוי,
      תשתית תשלומים (PayPlus/Max, כבויה)
- [x] שלב 11: משימות חוזרות, סוג משימה, קישור יומן אישי (ICS), תשתית סנכרון Google Calendar (כבויה)
- [x] שלב 13: יומן יום/שבוע עם גרירה (13א), לוח שלבים (13ב)
- [ ] שלב 16: אפליקציות בחנויות. תכנון בלבד: `docs/store-apps.md` (Capacitor, ווידג'ט "היום", מה יוסף צריך)
- [x] שלב 15: קלט קולי (15א), שיתוף לתוך האפליקציה (15ב), תשתית משימות מהמייל, כבויה (15ג)
- [x] שלב 14: טיימר פוקוס עם זמן לפי פריט (14א), הרגלים עם רצף ומפת שנה (14ב)
- [x] שלב 12: הוספה מהירה בטקסט חופשי, תת־משימות, תגיות ומסננים שמורים, מצב כהה, תבניות

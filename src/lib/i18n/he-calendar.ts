/** Stage 11c texts: the personal calendar feed. */
export const heCalendar = {
  section: "יומן",
  intro:
    "קישור אישי שמציג את המשימות שלך (עם יום) ביומן של Google או של Apple, ומתעדכן לבד. מי שיש לו את הקישור רואה את המשימות, אז לא לשתף אותו.",
  calendarName: "תנופה",
  create: "יצירת קישור ליומן",
  renew: "חידוש הקישור",
  renewHint: "הקישור הקודם יפסיק לעבוד מיד. צריך להוסיף את החדש ליומן מחדש.",
  revoke: "ביטול הקישור",
  created: "הקישור מוכן.",
  renewed: "נוצר קישור חדש. הקודם כבר לא עובד.",
  revoked: "הקישור בוטל.",
  notReady: "קישור ליומן יהיה זמין בקרוב.",
  linkLabel: "הקישור שלך ליומן",
  copy: "העתקת הקישור",
  copied: "הקישור הועתק.",
  filtersLegend: "מה יופיע ביומן",
  filtersHint: "כל שינוי כאן משנה את הקישור. אפשר להוסיף כמה קישורים עם סינונים שונים.",
  kindsLegend: "סוג",
  urgencyLegend: "דחיפות",
  timedOnly: "רק משימות עם שעה",
  scopeLegend: "אישי או משותף",
  scope: { all: "הכול", personal: "רק פריטים אישיים", shared: "רק פריטים משותפים" } as Record<
    string,
    string
  >,
  itemsLegend: "עסקים ותחומים (ריק = כולם)",
  googleTitle: "Google Calendar",
  googleSteps: [
    "במחשב: פותחים את Google Calendar.",
    'בצד, ליד "יומנים אחרים", לוחצים על + ובוחרים "מכתובת URL".',
    'מדביקים את הקישור ולוחצים "הוספת יומן". Google מרענן בערך פעם בכמה שעות.',
  ],
  googleOpen: "פתיחה ב־Google Calendar",
  appleTitle: "יומן של Apple (iPhone, Mac)",
  appleSteps: [
    "באייפון: הגדרות ← יומן ← חשבונות ← הוספת חשבון ← אחר ← הוספת יומן מנוי.",
    "מדביקים את הקישור ושומרים. במק: יומן ← קובץ ← מנוי יומן חדש.",
  ],
  appleOpen: "פתיחה ביומן של Apple",
};

/** Importing tasks from a file (stage 1 part 3). Addressed to one person, singular. */
export const heImport = {
  title: "ייבוא משימות",
  subtitle:
    "העלה קובץ Excel, CSV או JSON, או הדבק טקסט, בדוק מה ייכנס, ורק אז אשר. שום דבר לא נשמר לפני האישור.",
  back: "חזרה לפריטים",
  link: "ייבוא",
  itemLabel: "לאיזה פריט להוסיף את המשימות",
  noItems: "אין עדיין פריט שאפשר לייבא אליו. צור קודם רעיון או עסק.",
  fileLabel: "קובץ לייבוא (Excel, CSV או JSON)",
  fileHint:
    "השורה הראשונה היא שמות העמודות. עמודה חובה: ״משימה״. אפשר גם ״תאריך״, ״דחיפות״ ו״בוצע״. עד 500 שורות.",
  text: {
    label: "או הדבק טקסט (רשימה, שיחה עם ChatGPT, או הקלטה)",
    hint: "שורה לכל משימה. אם יש רשימה עם מקפים או מספרים, רק היא תיקרא. בתצוגה המקדימה תוכל לערוך הכול לפני האישור.",
    placeholder: "- לשלוח הצעת מחיר\n- להתקשר ללקוח\n- [x] לרשום דומיין",
    read: "קריאת הטקסט",
    empty: "לא מצאתי בטקסט משימות. כתוב שורה לכל משימה.",
    status: "הטקסט הוקלט. אפשר לערוך אותו לפני הקריאה.",
  },
  skipHistory: "אל תייבא משימות שסומנו בקובץ כבוצעו",
  skipHistoryHint:
    "משימה שכבר בוצעה היא היסטוריה: היא לא נכנסת כמשימה פתוחה ולא נספרת כביצוע בדוחות. אם תבטל, היא תיובא כמשימה פתוחה.",
  reading: "קורא את הקובץ…",
  errors: {
    type: "אפשר לייבא רק קובץ Excel (xlsx), CSV או JSON.",
    unreadable: "לא הצלחתי לקרוא את הקובץ. בדוק שהוא תקין ונסה שוב.",
    noTitle: "לא מצאתי עמודה בשם ״משימה״ (או ״שם״, ״כותרת״). הוסף אותה בשורה הראשונה.",
    empty: "אין בקובץ שורות לייבוא.",
    tooMany: (n: number) => `בקובץ יש יותר מ־${n} שורות. יובאו ${n} הראשונות.`,
    save: "הייבוא נכשל. נסה שוב.",
    noItem: "בחר פריט.",
    noPermission: "אין לך הרשאה להוסיף משימות לפריט הזה.",
  },
  previewTitle: "מה ייכנס",
  summary: (p: { fresh: number; duplicate: number; historical: number; skipped: number }) =>
    `${p.fresh} חדשות · ${p.duplicate} כפולות · ${p.historical} היסטוריה · ${p.skipped} מדולגות`,
  row: {
    include: (title: string) => `ייבוא: ${title || "שורה ריקה"}`,
    title: "שם המשימה",
    due: "תאריך",
    line: (n: number) => `שורה ${n}`,
  },
  state: {
    new: "חדשה",
    duplicate: "כפולה: כבר קיימת",
    historical: "היסטוריה: לא תיובא",
    empty: "ריקה",
    invalid: "תאריך לא תקין",
    excluded: "לא נבחרה",
  },
  urgency: { urgent: "דחוף", medium: "בינוני", general: "כללי" } as Record<string, string>,
  submit: (n: number) => (n === 1 ? "ייבוא משימה אחת" : `ייבוא ${n} משימות`),
  nothing: "אין מה לייבא",
  working: "מייבא…",
  done: (created: number, skipped: number) =>
    `${created === 1 ? "יובאה משימה אחת" : `יובאו ${created} משימות`}${skipped ? `, ${skipped} דולגו (כפולות)` : ""}.`,
  openItem: "לפתיחת הפריט",
};

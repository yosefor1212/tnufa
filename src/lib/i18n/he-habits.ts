/** 14ב: habits (recurring tasks marked as a habit): streak and a yearly map. */
export const heHabits = {
  title: "הרגלים",
  nav: "הרגלים",
  subtitle: "משימות חוזרות שסימנתם כהרגל: כמה פעמים ברצף עמדתם בהן, ומפה של השנה האחרונה.",
  link: "הרגלים",
  /** The checkbox in the "repeat" fields. */
  flag: "הרגל: לעקוב אחרי רצף",
  flagHint: "יופיע במסך הרגלים עם רצף ומפת שנה.",
  badge: "הרגל",
  empty: "עוד אין הרגלים.",
  emptyBody:
    'הרגל הוא משימה חוזרת עם סימון "הרגל". פתחו משימה בפריט, בחרו "חזרה" וסמנו "הרגל: לעקוב אחרי רצף".',
  streak: (n: number) => (n === 1 ? "פעם אחת ברצף" : `${n} פעמים ברצף`),
  streakLabel: "רצף נוכחי",
  best: "שיא",
  yearCount: "בשנה האחרונה",
  times: (n: number) => (n === 1 ? "פעם אחת" : `${n} פעמים`),
  rate: (done: number, due: number) => `${done} מתוך ${due} מועדים`,
  dueToday: "מחכה להיום",
  doneToday: "בוצע היום",
  mapLabel: (title: string, done: number, days: number) =>
    `מפת השנה של "${title}": בוצע ב־${done} ${done === 1 ? "יום" : "ימים"} מתוך ${days} הימים האחרונים`,
  mapScroll: (title: string) => `מפת השנה של "${title}" (אפשר לגלול)`,
  less: "פחות",
  more: "יותר",
  openItem: (name: string) => `לפריט "${name}"`,
} as const;

/** 14א: the focus timer. */
export const heFocus = {
  title: "פוקוס",
  subtitle: "טיימר של 25 או 50 דקות. הזמן נשמר לפריט שבחרתם ומופיע בדוחות ובסיכום השבועי.",
  link: "פוקוס",
  itemLink: "פוקוס על הפריט",
  item: "על מה עובדים?",
  noItem: "בלי פריט",
  start: (min: number) => `${min} דקות`,
  startLabel: (min: number) => `${min} דקות: התחלת פוקוס`,
  remaining: "הזמן שנשאר",
  on: (name: string) => `עובדים על: ${name}`,
  finishNow: "סיום ושמירה",
  cancel: "ביטול בלי שמירה",
  started: (min: number) => `התחלנו ${min} דקות פוקוס.`,
  saved: (min: number, name: string | null) =>
    `נשמרו ${minutes(min)} פוקוס${name ? ` על "${name}"` : ""}. כל הכבוד!`,
  tooShort: "פחות מדקה: לא נשמר.",
  cancelled: "הטיימר בוטל.",
  notReady: "שמירת זמן הפוקוס תעבוד אחרי עדכון של המערכת. בינתיים הטיימר עובד, אבל הזמן לא נשמר.",
  today: (min: number) => `היום: ${minutes(min)} פוקוס`,
  week: "השבוע לפי פריט",
  weekEmpty: "עוד לא נשמר זמן פוקוס השבוע.",
  /** Reports and review. */
  section: "זמן פוקוס",
  sectionHint: "הזמן שלי בטיימר הפוקוס, לפי פריט.",
  total: (min: number) => `סך הכול ${minutes(min)}`,
  line: (name: string, min: number) => `${name}: ${minutes(min)}`,
  noItemName: "בלי פריט",
  duration: (min: number) => minutes(min),
} as const;

/** "25 דקות", "שעה", "שעה ו־10 דקות", "3 שעות ו־5 דקות". */
export function minutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  const mm = m === 1 ? "דקה אחת" : `${m} דקות`;
  if (!h) return mm;
  const hh = h === 1 ? "שעה" : h === 2 ? "שעתיים" : `${h} שעות`;
  return m ? `${hh} ו־${mm}` : hh;
}

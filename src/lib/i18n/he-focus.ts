import { minutesText } from "./plural";
/** 14א: the focus timer ("טיימר ריכוז" since 17ז). */
export const heFocus = {
  title: "טיימר ריכוז",
  subtitle: "בוחרים כמה זמן לעבוד בלי הפרעות. הזמן נשמר לפריט שבחרת ומופיע בדוחות ובסיכום השבועי.",
  link: "טיימר ריכוז",
  itemLink: "טיימר ריכוז לפריט",
  item: "על מה עובדים?",
  noItem: "בלי פריט",
  lengthLegend: "כמה זמן?",
  start: (min: number) => minutesText(min),
  last: "הבחירה האחרונה",
  other: "זמן אחר",
  otherLabel: "דקות (5 עד 180)",
  otherStart: "התחלה",
  /** 17ט: the one start button, with the chosen length. */
  startWith: (min: number) => `התחלה · ${minutesText(min)}`,
  otherInvalid: "אפשר לבחור בין 5 ל־180 דקות.",
  extend: "+5 דקות",
  extendLabel: "הוספת 5 דקות לטיימר",
  extended: (min: number) => `הוספנו 5 דקות. עכשיו ${minutesText(min)} בסך הכול.`,
  breakStart: "הפסקה של 5 דקות",
  breakTitle: "הפסקה",
  breakStarted: "הפסקה של 5 דקות. קמים, שותים מים, נושמים.",
  breakOver: "ההפסקה נגמרה. ממשיכים?",
  another: "עוד סבב",
  breakSkip: "בלי הפסקה",
  remaining: "הזמן שנשאר",
  on: (name: string) => `עובדים על: ${name}`,
  finishNow: "סיום ושמירה",
  cancel: "ביטול בלי שמירה",
  started: (min: number) => `התחלנו ${minutesText(min)} של ריכוז.`,
  saved: (min: number, name: string | null) =>
    `נשמרו ${minutes(min)} של ריכוז${name ? ` על "${name}"` : ""}. כל הכבוד!`,
  tooShort: "פחות מדקה: לא נשמר.",
  cancelled: "הטיימר בוטל.",
  notReady: "שמירת זמן הריכוז תעבוד אחרי עדכון של המערכת. בינתיים הטיימר עובד, אבל הזמן לא נשמר.",
  today: (min: number) => `היום: ${minutes(min)} של ריכוז`,
  week: "השבוע לפי פריט",
  weekEmpty: "עוד לא נשמר זמן ריכוז השבוע.",
  /** Reports and review. */
  section: "זמן ריכוז",
  sectionHint: "הזמן שלי בטיימר הריכוז, לפי פריט.",
  total: (min: number) => `סך הכול ${minutes(min)}`,
  line: (name: string, min: number) => `${name}: ${minutes(min)}`,
  noItemName: "בלי פריט",
  /** Reports: the estimated time of what was completed, per item. */
  plannedLine: (min: number) => `זמן מתוכנן שהושלם: ${minutes(min)}`,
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

/**
 * 17י: Hebrew number words, one place. "יום אחד / יומיים / 3 ימים", never "1 ימים".
 * Used by the text builders in he*.ts; tests/unit/plural.test.ts keeps them honest.
 */

/** 1 → "יום אחד", 2 → "יומיים", 7 → "7 ימים". */
export const daysText = (n: number): string =>
  n === 1 ? "יום אחד" : n === 2 ? "יומיים" : `${n} ימים`;

/** 1 → "דקה אחת", 5 → "5 דקות". */
export const minutesText = (n: number): string => (n === 1 ? "דקה אחת" : `${n} דקות`);

/** 1 → "פעם אחת", 2 → "פעמיים", 3 → "3 פעמים". */
export const timesText = (n: number): string =>
  n === 1 ? "פעם אחת" : n === 2 ? "פעמיים" : `${n} פעמים`;

/** 1 → "פריט אחד", 4 → "4 פריטים". */
export const itemsText = (n: number): string => (n === 1 ? "פריט אחד" : `${n} פריטים`);

/** 1 → "פריט פעיל אחד", 4 → "4 פריטים פעילים". */
export const activeItemsText = (n: number): string =>
  n === 1 ? "פריט פעיל אחד" : `${n} פריטים פעילים`;

/** 1 → "מיזם אחד", 3 → "3 מיזמים". */
export const venturesText = (n: number): string => (n === 1 ? "מיזם אחד" : `${n} מיזמים`);

/** 1 → "שדה אחד", 3 → "3 שדות". */
export const fieldsText = (n: number): string => (n === 1 ? "שדה אחד" : `${n} שדות`);

/** 1 → "צעד אחד", 3 → "3 צעדים". */
export const stepsText = (n: number): string => (n === 1 ? "צעד אחד" : `${n} צעדים`);

/**
 * A length of time in words, short: 1 → "דקה", 45 → "45 דק'", 60 → "שעה", 90 → "שעה וחצי",
 * 120 → "שעתיים", 150 → "שעתיים וחצי", 135 → "שעתיים ו־15 דק'", 180 → "3 שעות".
 */
export function durationText(total: number): string {
  if (total < 60) return total === 1 ? "דקה" : `${total} דק'`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hours = h === 1 ? "שעה" : h === 2 ? "שעתיים" : `${h} שעות`;
  if (m === 0) return hours;
  if (m === 30) return h === 1 ? "שעה וחצי" : h === 2 ? "שעתיים וחצי" : `${h} שעות וחצי`;
  return `${hours} ו־${m} דק'`;
}

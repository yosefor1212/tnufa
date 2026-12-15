/** Prices are stored in agorot, VAT included. */

/** 1490 → "14.90", 11900 → "119". */
export function formatShekels(agorot: number): string {
  return agorot % 100 === 0 ? String(agorot / 100) : (agorot / 100).toFixed(2);
}

/** A yearly price spread over 12 months, in agorot (rounded down to whole agorot). */
export function monthlyOfYearly(yearlyAgorot: number): number {
  return Math.floor(yearlyAgorot / 12);
}

/** How much a year costs less than 12 monthly payments, in whole percent (0 when it doesn't). */
export function yearlySavingPercent(monthlyAgorot: number, yearlyAgorot: number): number {
  const full = monthlyAgorot * 12;
  if (full <= 0 || yearlyAgorot >= full) return 0;
  return Math.round(((full - yearlyAgorot) / full) * 100);
}

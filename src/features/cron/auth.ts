import { timingSafeEqual } from "node:crypto";

/** Vercel Cron sends "Authorization: Bearer <CRON_SECRET>". Anything else is refused. */
export function isCronAuthorized(header: string | null, secret = process.env.CRON_SECRET): boolean {
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

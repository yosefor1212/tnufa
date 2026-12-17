import { PERIODS, isLocalDate, type LocalDate, type Period } from "@/lib/dates";
import type { ReportParams } from "./types";

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** Reads report settings from the URL; anything invalid falls back to "my report, this week". */
export function parseReportParams(search: Search, today: LocalDate): ReportParams {
  const mode = one(search.mode) === "item" ? "item" : "mine";
  const period = (PERIODS as readonly string[]).includes(one(search.period))
    ? (one(search.period) as Period)
    : "week";
  const date = isLocalDate(one(search.date)) ? one(search.date) : today;
  const item = one(search.item);
  const uuid = /^[0-9a-f-]{36}$/i;
  const member = one(search.member);
  const itemId = uuid.test(item) ? item : null;
  return {
    mode,
    period,
    date,
    itemId,
    memberId: mode === "item" && itemId && uuid.test(member) ? member : null,
  };
}

/** URL for the reports page with some settings changed. Defaults are left out to keep links short. */
export function reportHref(params: ReportParams, change: Partial<ReportParams> = {}): string {
  const p = { ...params, ...change };
  const q = new URLSearchParams();
  if (p.mode !== "mine") q.set("mode", p.mode);
  if (p.period !== "week") q.set("period", p.period);
  q.set("date", p.date);
  if (p.itemId) q.set("item", p.itemId);
  if (p.memberId) q.set("member", p.memberId);
  return `/reports?${q.toString()}`;
}

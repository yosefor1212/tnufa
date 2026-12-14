import { formatDate, formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { toCsv } from "@/lib/csv";
import type { ReportData } from "@/features/reports";
import type { TodayData } from "@/features/today";
import { actorName, type HistoryContext } from "@/features/items";

const c = he.export.cols;

/** Today list: open first, then completed today. */
export function todayCsv(data: TodayData): string {
  const rows = [...data.open, ...data.done].map((e) => [
    e.task.title,
    e.itemName,
    e.task.status === "done" ? he.export.statusDone : he.export.statusOpen,
    formatDate(e.selectedOn),
    e.task.completed_at ? formatDateTime(e.task.completed_at, data.timeZone) : "",
    e.assigneeName ?? "",
  ]);
  return toCsv([c.task, c.item, c.status, c.selectedOn, c.completedAt, c.assignee], rows);
}

/** Completed tasks of a report. */
export function reportCsv(data: ReportData): string {
  const names = new Map(data.items.map((i) => [i.id, i.name]));
  const ctx: HistoryContext = {
    names: data.names,
    taskTitles: {},
    currentUserId: data.currentUserId,
  };
  const rows = data.tasks.map((t) => [
    t.title,
    formatDateTime(t.completedAt, data.timeZone),
    names.get(t.itemId) ?? "",
    actorName(t.completedBy, ctx),
  ]);
  return toCsv([c.task, c.completedAt, c.item, c.completedBy], rows);
}

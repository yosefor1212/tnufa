import type { CompletedTask, CountLine, ReportItem } from "./types";

function countBy(
  tasks: CompletedTask[],
  key: (t: CompletedTask) => string,
  label: (id: string) => string,
): CountLine[] {
  const counts = new Map<string, number>();
  for (const t of tasks) counts.set(key(t), (counts.get(key(t)) ?? 0) + 1);
  return [...counts]
    .map(([id, count]) => ({ id, label: label(id), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "he"));
}

/** "3 tasks completed this week in X" lines, most active item first. */
export function countByItem(tasks: CompletedTask[], items: ReportItem[]): CountLine[] {
  const names = new Map(items.map((i) => [i.id, i.name]));
  return countBy(
    tasks,
    (t) => t.itemId,
    (id) => names.get(id) ?? "",
  );
}

/** Per-participant counts. `nameOf` handles "you" and former members. */
export function countByMember(
  tasks: CompletedTask[],
  nameOf: (userId: string | null) => string,
): CountLine[] {
  return countBy(
    tasks,
    (t) => t.completedBy ?? "",
    (id) => nameOf(id || null),
  );
}

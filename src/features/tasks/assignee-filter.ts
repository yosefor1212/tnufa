/**
 * Filter an item's open tasks by who is responsible: "me", "none" (nobody) or a participant's id.
 * Anything else (including a stale id from the address) shows everything. Pure.
 */
export type AssigneeFilter = "me" | "none" | string;

export function parseAssigneeFilter(raw: string | string[] | undefined): AssigneeFilter | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  return value === "me" || value === "none" || /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}

export function filterByAssignee<T extends { assignee_id: string | null }>(
  tasks: T[],
  filter: AssigneeFilter | null,
  me: string,
  participantIds: string[],
): T[] {
  if (!filter) return tasks;
  if (filter === "none") return tasks.filter((t) => !t.assignee_id);
  const who = filter === "me" ? me : filter;
  if (filter !== "me" && !participantIds.includes(who)) return tasks;
  return tasks.filter((t) => t.assignee_id === who);
}

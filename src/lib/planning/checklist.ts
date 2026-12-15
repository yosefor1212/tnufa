/** A task's checklist (12ב): subtasks stored on the task, edited with edit_task_checklist. */
export type ChecklistEntry = { id: string; title: string; done: boolean };

export const MAX_CHECKLIST = 50;
export const MAX_CHECKLIST_TITLE = 200;

/** The stored value, or null when the column isn't there yet (before migration 0026). */
export function parseChecklist(raw: unknown): ChecklistEntry[] | null {
  if (raw === undefined) return null;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((e) =>
    e &&
    typeof e === "object" &&
    typeof (e as ChecklistEntry).id === "string" &&
    typeof (e as ChecklistEntry).title === "string"
      ? [
          {
            id: (e as ChecklistEntry).id,
            title: (e as ChecklistEntry).title,
            done: (e as ChecklistEntry).done === true,
          },
        ]
      : [],
  );
}

export function checklistProgress(entries: readonly ChecklistEntry[]): {
  done: number;
  total: number;
} {
  return { done: entries.filter((e) => e.done).length, total: entries.length };
}

/** The same list, unticked: what the next occurrence of a recurring task starts with. */
export function resetChecklist(entries: readonly ChecklistEntry[]): ChecklistEntry[] {
  return entries.map((e) => ({ ...e, done: false }));
}

export type ChecklistOp =
  | { op: "add"; title: string }
  | { op: "toggle"; id: string; done: boolean }
  | { op: "rename"; id: string; title: string }
  | { op: "remove"; id: string };

/** The same change on the client's copy, for the optimistic view (the server adds the real id). */
export function applyChecklistOp(entries: ChecklistEntry[], change: ChecklistOp): ChecklistEntry[] {
  switch (change.op) {
    case "add":
      return [...entries, { id: `new-${entries.length}`, title: change.title, done: false }];
    case "toggle":
      return entries.map((e) => (e.id === change.id ? { ...e, done: change.done } : e));
    case "rename":
      return entries.map((e) => (e.id === change.id ? { ...e, title: change.title } : e));
    case "remove":
      return entries.filter((e) => e.id !== change.id);
  }
}

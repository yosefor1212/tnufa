import type { TaskKind } from "@/types/database";

export const TASK_KINDS: readonly TaskKind[] = ["task", "meeting", "reminder"];

/** The form's "kind" field; anything unknown or missing is a plain task. */
export function parseTaskKind(raw: FormDataEntryValue | null | undefined): TaskKind {
  return TASK_KINDS.find((k) => k === raw) ?? "task";
}
